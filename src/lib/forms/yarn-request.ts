// Copyright (c) 2027, Thomas (https://github.com/jdvlpr)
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

// Yarn requests and colorway corrections, shared by /yarn-search-request and
// /api/forms. The iPhone app sends the same fields (TBCore YarnRequest.swift).

export const COLORWAY_PROBLEMS = [
  {
    value: 'color',
    label: 'The color looks wrong',
    ask: 'How is it different?',
    hint: 'A better color code helps too, for example #78194F.',
    required: true,
  },
  {
    value: 'name',
    label: 'The name is wrong',
    ask: 'What is the correct name?',
    hint: '',
    required: true,
  },
  {
    value: 'not-listed',
    label: 'It’s not on the webpage anymore',
    ask: 'Anything to add?',
    hint: '',
    required: false,
  },
  {
    value: 'link',
    label: 'The link is wrong',
    ask: 'What is the right link?',
    hint: '',
    required: true,
  },
  {
    value: 'other',
    label: 'Something else',
    ask: 'What’s wrong?',
    hint: '',
    required: true,
  },
] as const;

export type ColorwayProblem = (typeof COLORWAY_PROBLEMS)[number]['value'];

/** In a correction's subject */
const PROBLEM_WORDS: Record<ColorwayProblem, string> = {
  color: 'color',
  name: 'name',
  'not-listed': 'not on webpage',
  link: 'link',
  other: 'other',
};

export type YarnRequestKind = 'new' | 'correction';

export type YarnRequest = {
  kind: YarnRequestKind;
  brandName: string;
  yarnName: string;
  /** A correction's is "Plum (#78194f)"; a request's is optional */
  colorway: string;
  webAddress: string;
  /** What's wrong: a correction's only */
  problem: ColorwayProblem | null;
  /** What's wrong in the person's words, or a request's other comments */
  comments: string;
  email: string;
};

export const YARN_REQUEST_MAX = {
  name: 200,
  webAddress: 2000,
  comments: 2000,
  email: 254,
} as const;

const problemLabel = (problem: ColorwayProblem | null) =>
  COLORWAY_PROBLEMS.find((p) => p.value === problem)?.label;

/** One line, for a subject or a labeled value */
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

export function yarnRequestSubject(request: YarnRequest): string {
  const yarn = oneLine(`${request.brandName} - ${request.yarnName}`);
  return request.kind === 'correction'
    ? `Yarn Correction: ${PROBLEM_WORDS[request.problem ?? 'other']}, ${yarn}`
    : `Yarn Request: ${yarn}`;
}

/**
 * The email's text, one labeled line for each answer and the comments last.
 * The owner's request inbox reads these labels, and the app's Email Instead
 * writes the same ones.
 */
export function yarnRequestText(request: YarnRequest): string {
  const wrong = problemLabel(request.problem);
  return [
    `Brand Name: ${oneLine(request.brandName)}`,
    `Yarn Name: ${oneLine(request.yarnName)}`,
    ...(request.colorway ? [`Colorway: ${oneLine(request.colorway)}`] : []),
    `Web Address: ${oneLine(request.webAddress)}`,
    ...(wrong ? [`What’s Wrong: ${wrong}`] : []),
    ...(request.comments ? ['', request.comments.trim()] : []),
  ].join('\n');
}

/** An email with the same subject and text, for when the form can't send. */
export function mailtoHref(to: string, subject: string, text: string): string {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

/** /yarn-search-request as Suggest a Correction for one catalog colorway */
export function correctionHref(colorway: {
  brandId?: string;
  yarnId?: string;
  hex?: string;
  name?: string;
}): string {
  const params = new URLSearchParams({
    correct: `${colorway.brandId}-${colorway.yarnId}`,
    hex: (colorway.hex ?? '').replace('#', ''),
    ...(colorway.name && { name: colorway.name }),
  });
  return `/yarn-search-request?${params}`;
}
