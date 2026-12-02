// One-time helper that fills each catalog yarn's `skein` (grams and yards of one
// skein or ball as sold) from Ravelry, in two steps with a CSV to review between them.
//
//   RAVELRY_USERNAME=... RAVELRY_PASSWORD=... node scripts/fill-skein-sizes.mjs
//   node scripts/fill-skein-sizes.mjs --apply scripts/output/skein-sizes.csv           # dry run
//   node scripts/fill-skein-sizes.mjs --apply scripts/output/skein-sizes.csv --write   # edits yarn.ts files
//
// Step 1 (no --apply) searches Ravelry once per yarn, one request at a time, and writes
// scripts/output/skein-sizes.csv (gitignored): brandId, yarnId, file, ourName,
// ravelryCompany, ravelryName, grams, yards, confidence, permalink, apply. `apply` is
// "yes" only for an exact brand + yarn name match with both numbers (and, if Ravelry
// lists the name twice, only when the copies agree); fuzzy matches are left "no" to
// review by hand (change the cell to "yes" to take one). The keys are a Ravelry personal
// "read only" key pair (https://www.ravelry.com/pro/developer), sent as HTTP Basic auth.
//   Options: --brand <brandId> (repeatable), --limit <n>, --out <file>, --delay <ms>,
//   --list (only prints the yarns it parsed from the catalog, no requests)
//
// Step 2 (--apply) inserts `skein: { grams: N, yards: N },` into the yarn.ts of each
// row marked yes, after its weightId (or id) line, skipping yarns that already have a
// skein. It shows what it would change unless --write is given.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const root = resolve(import.meta.dirname, '..');
const yarnsDir = join(root, 'src/lib/data/yarns');
const defaultOut = join(root, 'scripts/output/skein-sizes.csv');

const { values } = parseArgs({
  options: {
    apply: { type: 'string' },
    write: { type: 'boolean', default: false },
    out: { type: 'string', default: defaultOut },
    brand: { type: 'string', multiple: true },
    limit: { type: 'string' },
    delay: { type: 'string', default: '250' },
    list: { type: 'boolean', default: false },
  },
});

const COLUMNS = [
  'brandId',
  'yarnId',
  'file',
  'ourName',
  'ravelryCompany',
  'ravelryName',
  'grams',
  'yards',
  'confidence',
  'permalink',
  'apply',
];

// ---------------------------------------------------------------- catalog

/** The string literal after `key:` (single or double quoted), or null. */
function stringField(source, key) {
  const match = source.match(
    new RegExp(`^\\s*${key}:\\s*(['"])((?:\\\\.|(?!\\1)[^\\\\\\n])*)\\1`, 'm'),
  );
  return match ? match[2].replace(/\\(.)/g, '$1') : null;
}

/** Every yarn the brands list in `brands.ts` (each brand's yarns.ts imports its
 * yarns' yarn.ts): { brandId, brandName, yarnId, ourName, file }. */
function readCatalog() {
  const brandDirs = readFileSync(join(yarnsDir, 'brands.ts'), 'utf8')
    .split('\n')
    .map((line) => line.match(/from '\.\/([^/']+)\/yarns'/)?.[1])
    .filter(Boolean);
  const yarns = [];
  for (const dir of brandDirs) {
    const brandSource = readFileSync(join(yarnsDir, dir, 'yarns.ts'), 'utf8');
    const brandName = stringField(brandSource, 'name');
    const brandId = stringField(brandSource, 'id');
    if (!brandName || !brandId) throw new Error(`No brand name/id in ${dir}`);
    const yarnDirs = [
      ...brandSource
        .replace(/^\s*\/\/.*$/gm, '') // commented-out imports
        .matchAll(/from '\.\/([^/']+)\/yarn'/g),
    ].map((match) => match[1]);
    for (const yarnDir of yarnDirs) {
      const path = join(yarnsDir, dir, yarnDir, 'yarn.ts');
      const source = readFileSync(path, 'utf8');
      const ourName = stringField(source, 'name');
      const yarnId = stringField(source, 'id');
      if (!ourName || !yarnId) throw new Error(`No yarn name/id in ${path}`);
      yarns.push({
        brandId,
        brandName,
        yarnId,
        ourName,
        file: relative(root, path),
      });
    }
  }
  return yarns;
}

// ---------------------------------------------------------------- matching

const GENERIC_BRAND_WORDS = new Set(['the', 'yarn', 'yarns', 'co', 'company']);

function normalize(text) {
  return String(text ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const brandKey = (text) =>
  normalize(text)
    .split(' ')
    .filter((word) => word && !GENERIC_BRAND_WORDS.has(word))
    .join(' ');

/** A yarn's name key, without the brand if Ravelry repeats it ("Red Heart Super Saver"). */
function yarnKey(name, brand) {
  let key = normalize(name);
  const prefix = normalize(brand);
  if (prefix && key.startsWith(`${prefix} `))
    key = key.slice(prefix.length + 1);
  return key.replace(/ and /g, ' ').replace(/\s+/g, ' ').trim();
}

function tokenSimilarity(a, b) {
  const x = new Set(a.split(' ').filter(Boolean));
  const y = new Set(b.split(' ').filter(Boolean));
  if (!x.size || !y.size) return 0;
  const shared = [...x].filter((word) => y.has(word)).length;
  return shared / Math.max(x.size, y.size);
}

/** Scores one Ravelry hit against our yarn: 'exact', 'fuzzy' or 'none'. */
function judge(yarn, hit) {
  const brandOurs = brandKey(yarn.brandName);
  const brandTheirs = brandKey(hit.yarn_company_name);
  const brandExact = brandOurs === brandTheirs;
  const brandClose =
    brandExact ||
    (brandOurs &&
      brandTheirs &&
      (brandOurs.includes(brandTheirs) || brandTheirs.includes(brandOurs)));
  const nameOurs = yarnKey(yarn.ourName, yarn.brandName);
  const nameTheirs = yarnKey(hit.name, hit.yarn_company_name);
  const nameExact = nameOurs === nameTheirs;
  const similarity = nameExact ? 1 : tokenSimilarity(nameOurs, nameTheirs);
  if (brandExact && nameExact) return { confidence: 'exact', score: 3 };
  if (brandClose && (nameExact || similarity >= 0.5))
    return { confidence: 'fuzzy', score: 1 + similarity };
  return { confidence: 'none', score: similarity / 2 };
}

/** The best of Ravelry's hits for a yarn, as a CSV row. */
function pickBest(yarn, hits) {
  const judged = hits
    .map((hit) => ({ hit, ...judge(yarn, hit) }))
    .sort((a, b) => b.score - a.score);
  const best = judged[0];
  if (!best) return { confidence: 'none' };
  let confidence = best.confidence;
  if (confidence === 'exact') {
    // Ravelry sometimes lists a yarn twice; trust it only if the copies agree
    const copies = judged.filter((item) => item.confidence === 'exact');
    const same = copies.every(
      (item) =>
        item.hit.grams === best.hit.grams &&
        item.hit.yardage === best.hit.yardage,
    );
    if (!same) confidence = 'fuzzy';
  }
  return {
    ravelryCompany: best.hit.yarn_company_name ?? '',
    ravelryName: best.hit.name ?? '',
    grams: best.hit.grams ?? '',
    yards: best.hit.yardage ?? '',
    confidence,
    permalink: best.hit.permalink
      ? `https://www.ravelry.com/yarns/library/${best.hit.permalink}`
      : '',
  };
}

// ---------------------------------------------------------------- CSV

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows) {
  return (
    [COLUMNS, ...rows.map((row) => COLUMNS.map((key) => row[key]))]
      .map((cells) => cells.map(csvCell).join(','))
      .join('\n') + '\n'
  );
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += char;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((cells) => cells.some(Boolean));
  return body.map((cells) =>
    Object.fromEntries(header.map((key, i) => [key.trim(), cells[i] ?? ''])),
  );
}

// ---------------------------------------------------------------- search

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function search(query, authorization) {
  const url = new URL('https://api.ravelry.com/yarns/search.json');
  url.searchParams.set('query', query);
  url.searchParams.set('page_size', '5');
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      headers: { Authorization: authorization, Accept: 'application/json' },
    });
    if (response.ok) return (await response.json()).yarns ?? [];
    const retryable = response.status === 429 || response.status >= 500;
    if (response.status === 401 || response.status === 403)
      throw new Error(
        `Ravelry said ${response.status}: check RAVELRY_USERNAME / RAVELRY_PASSWORD`,
      );
    if (!retryable || attempt >= 1)
      throw new Error(`Ravelry said ${response.status} for "${query}"`);
    const wait = Number(response.headers.get('retry-after')) || 5;
    await sleep(Math.min(wait, 60) * 1000);
  }
}

async function fetchMode() {
  const { RAVELRY_USERNAME, RAVELRY_PASSWORD } = process.env;
  if (!RAVELRY_USERNAME || !RAVELRY_PASSWORD) {
    console.error(
      'Set RAVELRY_USERNAME and RAVELRY_PASSWORD (a Ravelry personal "read only" key pair).',
    );
    process.exit(1);
  }
  const authorization = `Basic ${Buffer.from(`${RAVELRY_USERNAME}:${RAVELRY_PASSWORD}`).toString('base64')}`;
  const delay = Number(values.delay) || 250;
  let yarns = readCatalog();
  if (values.brand?.length)
    yarns = yarns.filter((yarn) => values.brand.includes(yarn.brandId));
  if (values.limit) yarns = yarns.slice(0, Number(values.limit));

  const rows = [];
  const counts = { exact: 0, fuzzy: 0, none: 0 };
  for (const [i, yarn] of yarns.entries()) {
    let found = { confidence: 'none' };
    try {
      const hits = await search(
        `${yarn.brandName} ${yarn.ourName}`,
        authorization,
      );
      found = pickBest(yarn, hits);
    } catch (error) {
      console.error(`${yarn.brandId}/${yarn.yarnId}: ${error.message}`);
      if (/check RAVELRY_/.test(error.message)) process.exit(1);
    }
    const apply =
      found.confidence === 'exact' &&
      Number(found.grams) > 0 &&
      Number(found.yards) > 0
        ? 'yes'
        : 'no';
    counts[found.confidence]++;
    rows.push({
      brandId: yarn.brandId,
      yarnId: yarn.yarnId,
      file: yarn.file,
      ourName: yarn.ourName,
      ...found,
      apply,
    });
    console.log(
      `[${i + 1}/${yarns.length}] ${yarn.brandName} ${yarn.ourName}: ${found.confidence}${apply === 'yes' ? ` (${found.grams} g, ${found.yards} yd)` : ''}`,
    );
    await sleep(delay);
  }
  mkdirSync(dirname(values.out), { recursive: true });
  writeFileSync(values.out, toCsv(rows));
  console.log(
    `\nWrote ${relative(root, resolve(values.out))}: ${counts.exact} exact, ${counts.fuzzy} fuzzy, ${counts.none} none, ${rows.filter((row) => row.apply === 'yes').length} marked yes.`,
  );
}

// ---------------------------------------------------------------- apply

/** `source` with a skein line after the weightId (or id) line, or null if it can't be placed. */
function withSkein(source, grams, yards) {
  const line = `  skein: { grams: ${grams}, yards: ${yards} },`;
  const lines = source.split('\n');
  const find = (key) =>
    lines.findIndex((text) => new RegExp(`^  ${key}:`).test(text));
  const at = find('weightId') >= 0 ? find('weightId') : find('id');
  // Only a one-line `key: value,` can take a line after it
  if (at < 0 || !lines[at].trimEnd().endsWith(',')) return null;
  lines.splice(at + 1, 0, line);
  return lines.join('\n');
}

function applyMode(csvPath) {
  const rows = parseCsv(readFileSync(csvPath, 'utf8')).filter(
    (row) => row.apply.trim().toLowerCase() === 'yes',
  );
  const counts = { changed: 0, skipped: 0, problems: 0 };
  for (const row of rows) {
    const path = resolve(root, row.file);
    const label = `${row.brandId}/${row.yarnId}`;
    if (
      !relative(yarnsDir, path).endsWith('yarn.ts') ||
      relative(yarnsDir, path).startsWith('..')
    ) {
      console.error(`${label}: ${row.file} is not a catalog yarn.ts`);
      counts.problems++;
      continue;
    }
    const grams = Number(row.grams);
    const yards = Number(row.yards);
    if (!(grams > 0) || !(yards > 0)) {
      console.error(
        `${label}: needs positive grams and yards (${row.grams}, ${row.yards})`,
      );
      counts.problems++;
      continue;
    }
    const source = readFileSync(path, 'utf8');
    if (stringField(source, 'id') !== row.yarnId) {
      console.error(`${label}: ${row.file} has a different id`);
      counts.problems++;
      continue;
    }
    if (/^\s*skein:/m.test(source)) {
      console.log(`${label}: already has a skein, skipped`);
      counts.skipped++;
      continue;
    }
    const next = withSkein(source, grams, yards);
    if (!next) {
      console.error(`${label}: couldn't find where to put it in ${row.file}`);
      counts.problems++;
      continue;
    }
    console.log(
      `${label}: skein { grams: ${grams}, yards: ${yards} } -> ${row.file}`,
    );
    if (values.write) writeFileSync(path, next);
    counts.changed++;
  }
  console.log(
    `\n${values.write ? 'Wrote' : 'Dry run, would write'} ${counts.changed} yarn.ts files; ${counts.skipped} skipped, ${counts.problems} problems.` +
      (values.write ? '' : ' Add --write to change them.'),
  );
  if (counts.problems) process.exitCode = 1;
}

if (values.list) {
  const yarns = readCatalog();
  for (const yarn of yarns)
    console.log(
      `${yarn.brandId}\t${yarn.yarnId}\t${yarn.brandName} | ${yarn.ourName}`,
    );
  console.log(`${yarns.length} yarns`);
} else if (values.apply) applyMode(resolve(values.apply));
else await fetchMode();
