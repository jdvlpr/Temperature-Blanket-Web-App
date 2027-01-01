// Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)
//
// This file is part of Temperature-Blanket-Web-App.
//
// Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
// under the terms of the GNU General Public License as published by the Free Software Foundation,
// either version 3 of the License, or (at your option) any later version.
//
// Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
// without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
// See the GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
// If not, see <https://www.gnu.org/licenses/>.

// Every page of Guides & Help, in reading order: the index's cards, the
// contents, Previous/Next, each page's title and description, and the
// keyword search all come from here. Keywords are the words people use for
// their problem, not the site's names for things ("thermometer", not
// "weather source"); the full text is searched by Pagefind as well.

export type DocsKind = 'basics' | 'guide' | 'reference';

export type DocsPage = {
  kind: DocsKind;
  slug: string;
  title: string;
  /** One sentence: the card text and the page's meta description */
  summary: string;
  keywords: string[];
  /** A guide's video, once there is one: a YouTube ID, and where to start */
  video?: { id: string; start?: number };
  /** The picture shown when the page is shared (og:image) */
  image?: { src: string; width: number; height: number };
  /** A guide's part of a project: its group on the index */
  stage?: GuideStage;
};

export type GuideStage = 'plan' | 'yarn' | 'make' | 'share';

/** The guides' groups on the index, in project order (GUIDES is in this
 * order too, so Previous/Next follow the groups) */
export const GUIDE_STAGES: { stage: GuideStage; heading: string }[] = [
  { stage: 'plan', heading: 'Plan' },
  { stage: 'yarn', heading: 'Yarn' },
  { stage: 'make', heading: 'Make' },
  { stage: 'share', heading: 'Share & Save' },
];

/** The guide the index puts first, for anyone new */
export const START_HERE = 'plan-a-blanket';

export const DOCS_TITLE = 'Guides & Help';

/** Each kind's heading: the index's sections, the contents, the breadcrumb */
export const KIND_HEADINGS: Record<DocsKind, string> = {
  basics: 'Basics',
  guide: 'Guides',
  reference: 'Reference',
};

/** About temperature blankets themselves, not the site: once blog posts */
export const BASICS: DocsPage[] = [
  {
    kind: 'basics',
    slug: 'what-is-a-temperature-blanket',
    title: 'What Is a Temperature Blanket?',
    summary:
      'A crocheted or knitted project that records the weather, one row or square for each day.',
    keywords: [
      'what is',
      'meaning',
      'idea',
      'weather blanket',
      'crochet',
      'knit',
      'patterns',
      'inspiration',
      'ideas',
    ],
    image: {
      src: '/images/blog-images/what-is-a-temperature-blanket/temperature-blanket-featured-image.png',
      width: 986,
      height: 1200,
    },
  },
  {
    kind: 'basics',
    slug: 'yarn-weights',
    title: 'Yarn Weights',
    summary:
      'A chart of yarn weights, from lace to jumbo: the names used here, ply in the UK, New Zealand and Australia, wraps per inch, and the standard weight numbers.',
    keywords: [
      'yarn weight',
      'worsted',
      'aran',
      'dk',
      'chunky',
      'fingering',
      'hook size',
      'needle size',
      'wpi',
      'ply',
    ],
    image: {
      src: '/images/blog-images/yarn-weights/banner.png',
      width: 1366,
      height: 768,
    },
  },
];

export const GUIDES: DocsPage[] = [
  {
    kind: 'guide',
    slug: 'plan-a-blanket',
    stage: 'plan',
    title: 'Plan a Blanket, Start to Finish',
    summary:
      'Every step of a temperature blanket project, from choosing a place to printing the project.',
    keywords: [
      'start',
      'beginner',
      'first project',
      'how to',
      'tutorial',
      'overview',
      'new project',
      'getting started',
    ],
  },
  {
    kind: 'guide',
    slug: 'choose-ranges',
    stage: 'plan',
    title: 'Choose Ranges for Your Yarn',
    summary:
      'How ranges work, why the numbers repeat, and how to make them fit the colors you have.',
    keywords: [
      'ranges',
      'overlap',
      'repeat',
      'numbers',
      'degrees',
      'how many colors',
      'gauge',
      'decimals',
      'equal',
    ],
  },
  {
    kind: 'guide',
    slug: 'rain-snow-sunshine',
    stage: 'plan',
    title: 'Rain, Snow and Sunshine Projects',
    summary:
      'Projects for rain, snow or daylight instead of temperature, and how their ranges work.',
    keywords: [
      'rain',
      'snow',
      'sunshine',
      'daylight',
      'precipitation',
      'zero',
      'moon',
      'not temperature',
    ],
  },
  {
    kind: 'guide',
    slug: 'weather-doesnt-match',
    stage: 'plan',
    title: "Weather Doesn't Match My Thermometer",
    summary:
      'Why the weather can look wrong or change later, and how to use readings you trust.',
    keywords: [
      'thermometer',
      'wrong',
      'wrong temperature',
      'inaccurate',
      'incorrect',
      'different',
      'changed',
      'missing',
      'no weather',
      'my own data',
      'weather station',
    ],
  },
  {
    kind: 'guide',
    slug: 'match-your-yarn',
    stage: 'yarn',
    title: 'Match Your Own Yarn, or a Photo',
    summary:
      'Use yarn you already have or can buy, or take the colors from a picture.',
    keywords: [
      'stash',
      'my yarn',
      'brand',
      'colorway',
      'photo',
      'picture',
      'image',
      'colors',
      'palette',
      'buy',
    ],
  },
  {
    kind: 'guide',
    slug: 'my-stash',
    stage: 'yarn',
    title: 'Keep Track of Your Yarn in My Stash',
    summary:
      'Keep track of yarn colorways, then show only those, match a photo to them, or pick random colors from them.',
    keywords: [
      'stash',
      'my stash',
      'yarn i own',
      'yarn i have',
      'use up',
      'leftover',
      'inventory',
      'owned',
      'select',
      'add yarn',
      'only my stash',
      'no longer listed',
      'amount',
      'skeins',
    ],
  },
  {
    kind: 'guide',
    slug: 'yarn-needed',
    stage: 'yarn',
    title: 'Estimate the Yarn You Need',
    summary:
      'Weigh a test swatch to see about how much of each colorway your project needs, and compare it with My Stash.',
    keywords: [
      'how much yarn',
      'yarn needed',
      'yardage',
      'estimate yarn',
      'test swatch',
      'weigh',
      'grams',
      'skeins',
      'still need',
      'enough yarn',
      'buy',
    ],
  },
  {
    kind: 'guide',
    slug: 'print-and-track',
    stage: 'make',
    title: 'Print Your Project and Track Your Progress',
    summary:
      "Download your colors, ranges and every day's weather as a PDF or spreadsheet, and keep your place as you work.",
    keywords: [
      'print',
      'pdf',
      'pattern',
      'spreadsheet',
      'excel',
      'csv',
      'track',
      'checklist',
      'progress',
      'where am i',
      'rows made',
      'download',
      'image',
    ],
  },
  {
    kind: 'guide',
    slug: 'knit-along-all-year',
    stage: 'make',
    title: 'Crochet or Knit Along All Year',
    summary:
      'Making a blanket for this year, one row a day, and keeping the same project going as the weather comes in.',
    keywords: [
      'this year',
      'daily',
      'row a day',
      'ongoing',
      'in progress',
      'update',
      'new days',
      'crochet along',
      'knit along',
    ],
  },
  {
    kind: 'guide',
    slug: 'publish-and-share',
    stage: 'share',
    title: 'Publish and Share a Gallery Page',
    summary:
      'Share a project or palette with a link, or publish it to the gallery and keep it up to date.',
    keywords: [
      'share',
      'gallery',
      'publish',
      'link',
      'friends',
      'anonymous',
      'unpublish',
      'update',
      'stars',
    ],
  },
  {
    kind: 'guide',
    slug: 'ravelry-sync',
    stage: 'share',
    title: 'Keep Your Ravelry Project in Sync',
    summary: 'Posting a project to Ravelry, and how changes sync both ways.',
    keywords: [
      'ravelry',
      'notes',
      'photos',
      'progress',
      'yarn',
      'sync',
      'not updating',
      'post',
    ],
  },
  {
    kind: 'guide',
    slug: 'move-or-back-up',
    stage: 'share',
    title: 'Move or Back Up Your Projects',
    summary:
      'Keep your projects safe and open them on another phone, tablet or computer.',
    keywords: [
      'backup',
      'lost',
      'disappeared',
      'another device',
      'phone',
      'computer',
      'transfer',
      'restore',
      'deleted',
      'trash',
    ],
  },
];

export const REFERENCE: DocsPage[] = [
  {
    kind: 'reference',
    slug: 'location-and-dates',
    title: 'Location & Dates',
    summary: 'Choosing places and dates, and what to do when one is not found.',
    keywords: ['location', 'place', 'city', 'dates', 'year', 'not found'],
  },
  {
    kind: 'reference',
    slug: 'weather',
    title: 'Weather',
    summary:
      'Where the weather comes from, and how to view, group, edit and import it.',
    keywords: [
      'weather',
      'source',
      'open-meteo',
      'meteostat',
      'import',
      'csv',
      'edit',
      'weekly',
      'monthly',
      'error',
    ],
  },
  {
    kind: 'reference',
    slug: 'gauges-and-ranges',
    title: 'Gauges & Ranges',
    summary: 'Gauges, their ranges, and every option in the Ranges menu.',
    keywords: [
      'gauge',
      'ranges',
      'auto',
      'manual',
      'equal size',
      'equal days',
      'direction',
      'includes',
    ],
  },
  {
    kind: 'reference',
    slug: 'colors-and-yarn',
    title: 'Colors & Yarn',
    summary:
      'Getting colors, choosing yarn colorways, and sorting, pasting and exporting them.',
    keywords: [
      'colors',
      'yarn',
      'colorway',
      'palette',
      'paste',
      'export',
      'sort',
      'link unavailable',
      'unlisted',
      'multiple versions',
      'out of stock',
    ],
  },
  {
    kind: 'reference',
    slug: 'preview',
    title: 'Preview',
    summary: 'Preview patterns, their settings, your progress, and seasons.',
    keywords: [
      'preview',
      'pattern',
      'rows',
      'squares',
      'hexagons',
      'seasons',
      'progress',
      'made',
      'finished',
    ],
  },
  {
    kind: 'reference',
    slug: 'download',
    title: 'Download',
    summary: 'The PDF, the weather spreadsheet (CSV), and the preview image.',
    keywords: ['download', 'pdf', 'csv', 'png', 'print', 'image'],
  },
  {
    kind: 'reference',
    slug: 'palette-creator',
    title: 'Yarn Palette Creator',
    summary:
      'Making yarn palettes on their own, from colorways, gradients or a photo.',
    keywords: ['palette', 'creator', 'gradients', 'photo', 'colors', 'yarn'],
  },
  {
    kind: 'reference',
    slug: 'library-and-account',
    title: 'My Library & Account',
    summary:
      'Saving, opening and syncing projects and palettes, the Trash, Preferences and your account.',
    keywords: [
      'save',
      'open',
      'account',
      'sign in',
      'sync',
      'trash',
      'preferences',
      'theme',
      'units',
      'privacy',
      'delete account',
      'undo',
    ],
  },
  {
    kind: 'reference',
    slug: 'gallery-and-ravelry',
    title: 'Gallery & Ravelry',
    summary:
      'Gallery pages, stars, views, and connecting your Ravelry account.',
    keywords: ['gallery', 'publish', 'stars', 'views', 'ravelry', 'anonymous'],
  },
  {
    kind: 'reference',
    slug: 'explore',
    title: 'Explore',
    summary: 'The Yarn Colorway Finder and the Globe.',
    keywords: ['finder', 'globe', 'map', 'search'],
  },
  {
    kind: 'reference',
    slug: 'credits',
    title: 'Data Sources & Credits',
    summary: 'Where the weather, places and yarn colors come from.',
    keywords: ['credits', 'sources', 'data', 'thanks', 'license'],
  },
];

export const DOCS_PAGES = [...BASICS, ...GUIDES, ...REFERENCE];

export const docsHref = (page: Pick<DocsPage, 'kind' | 'slug'>) =>
  page.kind === 'reference'
    ? `/documentation/${page.slug}`
    : `/documentation/${page.kind === 'guide' ? 'guides' : 'basics'}/${page.slug}`;

/** A card picture's size: drawn by scripts/docs-card-art.ts (guides) or
 * made by scripts/docs-screenshots.ts (CARDS, reference pages), at the size
 * share pictures are best at */
export const DOCS_CARD_SIZE = { width: 1200, height: 630 };

/** A page's card picture, light and dark: its own `image` (Basics, the
 * same in both), else the shot of the site made for it */
export const docsCardImage = (page: Pick<DocsPage, 'slug' | 'image'>) =>
  page.image
    ? { light: page.image.src, dark: page.image.src, ...pick(page.image) }
    : {
        light: `/images/docs/cards/${page.slug}-light.jpg`,
        dark: `/images/docs/cards/${page.slug}-dark.jpg`,
        ...DOCS_CARD_SIZE,
      };

/** The picture shown when a page is shared (og:image): its card's, light */
export const docsShareImage = (page: Pick<DocsPage, 'slug' | 'image'>) => {
  const { light, width, height } = docsCardImage(page);
  return { src: light, width, height };
};

const pick = ({ width, height }: { width: number; height: number }) => ({
  width,
  height,
});

/** The page at a path, ignoring a trailing slash */
export const docsPageAt = (pathname: string) => {
  const path = pathname.replace(/\/$/, '');
  return DOCS_PAGES.find((page) => docsHref(page) === path);
};

/**
 * Links to the single-page documentation (/documentation#weather-sources)
 * are all over the web: each of its sections, and where it is now. The
 * sections keep their ids on the new pages.
 */
export const OLD_ANCHORS: Record<string, string> = {
  introduction: '/documentation',
  'about-the-project-planner': '/documentation/guides/plan-a-blanket',
  basics: '/documentation/library-and-account',
  'save-project': '/documentation/library-and-account#save-project',
  'open-project': '/documentation/library-and-account#open-project',
  'change-units': '/documentation/library-and-account#change-units',
  'change-theme': '/documentation/library-and-account#change-theme',
  navigation: '/documentation/library-and-account#navigation',
  undoredo: '/documentation/library-and-account#undoredo',
  location: '/documentation/location-and-dates',
  'choose-a-location': '/documentation/location-and-dates#choose-a-location',
  'select-dates': '/documentation/location-and-dates#select-dates',
  'multiple-locations': '/documentation/location-and-dates#multiple-locations',
  'location-errors': '/documentation/location-and-dates#location-errors',
  weather: '/documentation/weather',
  'weather-sources': '/documentation/weather#weather-sources',
  'get-weather-data': '/documentation/weather#get-weather-data',
  'grouping-weather-data': '/documentation/weather#grouping-weather-data',
  'view-weather-data': '/documentation/weather#view-weather-data',
  'edit-weather-data': '/documentation/weather#edit-weather-data',
  'import-weather-data': '/documentation/weather#import-weather-data',
  'import-weather-data-file-requirements':
    '/documentation/weather#import-weather-data-file-requirements',
  'weather-errors': '/documentation/weather#weather-errors',
  'mixed-snow-parameters': '/documentation/weather#mixed-snow-parameters',
  gauges: '/documentation/gauges-and-ranges',
  'add-a-gauge': '/documentation/gauges-and-ranges#add-a-gauge',
  'gauge-direction': '/documentation/gauges-and-ranges#gauge-direction',
  'range-calculation-methods':
    '/documentation/gauges-and-ranges#range-calculation-methods',
  'increment-modes': '/documentation/gauges-and-ranges#increment-modes',
  'adjust-ranges': '/documentation/gauges-and-ranges#adjust-ranges',
  colors: '/documentation/colors-and-yarn',
  'preset-colors': '/documentation/colors-and-yarn#preset-colors',
  'saved-palettes': '/documentation/colors-and-yarn#saved-palettes',
  'image-palette': '/documentation/colors-and-yarn#image-palette',
  importexport: '/documentation/colors-and-yarn#importexport',
  'sort-colors': '/documentation/colors-and-yarn#sort-colors',
  yarn: '/documentation/colors-and-yarn#yarn',
  'getting-yarn-colorway-data':
    '/documentation/colors-and-yarn#getting-yarn-colorway-data',
  'choose-yarn-colorways':
    '/documentation/colors-and-yarn#choose-yarn-colorways',
  'link-unavailable': '/documentation/colors-and-yarn#link-unavailable',
  unlisted: '/documentation/colors-and-yarn#unlisted',
  'multiple-versions': '/documentation/colors-and-yarn#multiple-versions',
  preview: '/documentation/preview',
  'create-a-preview': '/documentation/preview#create-a-preview',
  'assigning-seasons': '/documentation/preview#assigning-seasons',
  gallery: '/documentation/gallery-and-ravelry',
  'share-to-gallery': '/documentation/guides/publish-and-share',
  'star-gallery-pages': '/documentation/gallery-and-ravelry#star-gallery-pages',
  download: '/documentation/download',
  'download-gauges-and-weather-data-pdf':
    '/documentation/download#download-gauges-and-weather-data-pdf',
  'download-weather-data-csv':
    '/documentation/download#download-weather-data-csv',
  'download-preview-image-png':
    '/documentation/download#download-preview-image-png',
  credits: '/documentation/credits',
};
