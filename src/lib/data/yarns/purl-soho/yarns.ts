import type { Brand } from '#lib/types/yarn-types.js';
import { yarn as goodWool } from './good-wool/yarn';
import { yarn as linenQuill } from './linen-quill/yarn';
import { yarn as nineNoteBundle } from './nine-note-bundle/yarn';

export const brand: Brand = {
  name: 'Purl Soho',
  id: 'purl_soho',
  yarns: [goodWool, linenQuill, nineNoteBundle],
};
