import type { Notizen } from './app';

export type EnrichedNotizen = Notizen & {
  kategorieName: string;
};
