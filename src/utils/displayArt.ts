import { createContext } from 'react';
import art from '../data/display-art.json';

// Only exact, verified URLs are aliases. Custom URLs, signed links and data
// URIs always retain the original source, regardless of the filename.
const entries = new Map<string, typeof art[number]>();
for (const entry of art) {
  entries.set(entry.original, entry);
  for (const url of entry.urls) entries.set(url, entry);
}
export const FullResolutionArt = createContext(false);

export function displayArt(source: string) {
  return entries.get(source);
}
