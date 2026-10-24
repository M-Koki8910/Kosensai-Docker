// 地点マスター（data/stamp-location.json）の読み込みと検証。起動時に一度読む。
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { API_ROOT } from '../../config/config.js';
import { STAMP_ID_PATTERN } from './schema.js';

const locationSchema = z
  .object({
    id: z.string().regex(STAMP_ID_PATTERN),
    name: z.string().min(1).max(100),
    linkText: z.string().min(1).max(40),
    href: z
      .string()
      .url()
      .refine((value) => value.startsWith('https://'), 'href must be https'),
  })
  .strict();

const DEFAULT_PATH = path.join(API_ROOT, 'data', 'stamp-location.json');
let locations = null;

export function loadStampLocations(filePath = DEFAULT_PATH) {
  const parsed = z
    .array(locationSchema)
    .min(1)
    .parse(JSON.parse(fs.readFileSync(filePath, 'utf8')));

  if (new Set(parsed.map((location) => location.id)).size !== parsed.length) {
    throw new Error('stamp-location.json: duplicate id');
  }

  locations = Object.freeze(parsed.map((location) => Object.freeze({ ...location })));
  return locations;
}

export function getStampLocations() {
  return locations ?? loadStampLocations();
}

export function findStampLocation(id) {
  return getStampLocations().find((location) => location.id === id) ?? null;
}