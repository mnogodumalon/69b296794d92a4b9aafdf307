// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Kategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategorie_name?: string;
    kategorie_beschreibung?: string;
    farbe?: string;
  };
}

export interface Notizen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    notiz_titel?: string;
    notiz_inhalt?: string;
    kategorie?: string; // applookup -> URL zu 'Kategorien' Record
    erstellungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    tags?: string;
  };
}

export const APP_IDS = {
  KATEGORIEN: '69b2966a88d023576b834d98',
  NOTIZEN: '69b2966db0c1ed7e96e4b855',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kategorien': {
    'kategorie_name': 'string/text',
    'kategorie_beschreibung': 'string/textarea',
    'farbe': 'string/text',
  },
  'notizen': {
    'notiz_titel': 'string/text',
    'notiz_inhalt': 'string/textarea',
    'kategorie': 'applookup/select',
    'erstellungsdatum': 'date/date',
    'tags': 'string/text',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKategorien = StripLookup<Kategorien['fields']>;
export type CreateNotizen = StripLookup<Notizen['fields']>;