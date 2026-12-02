import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import contactConfig from '../../src/data/contact-links.json' with { type: 'json' };
import projectConfig from '../../src/data/projects.json' with { type: 'json' };
import { parseEntryDataFromString } from '../../src/lib/utilities.server.ts';
import type { Entry, ProjectEntry } from '../../src/routes/types.ts';
export { default as navigation } from '../../src/data/navigation.json' with { type: 'json' };
export { default as site } from '../../src/data/site.json' with { type: 'json' };

// Read every Markdown entry without importing the Vite-dependent entry loader
export function readSourceEntries<T extends Entry>(directory: string): T[] {
  return readdirSync(`src/${directory}`)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map(
      (name) =>
        ({
          id: name.slice(0, -3),
          ...parseEntryDataFromString(name, readFileSync(`src/${directory}/${name}`, 'utf8'))
        }) as T
    );
}

// Source entries and configured display constraints; tests never mutate these
// values
export const projects = readSourceEntries<ProjectEntry>('projects');
// The featured groups and project order configured for the homepage
export const projectGroups = projectConfig.groups;
// The category columns as authored in the archive configuration
export const columns = projectConfig.categoriesByColumn;
// All contact Markdown entries indexed before applying the configured display
// order
const contactEntries = readSourceEntries<Entry>('contact-links');
// Contact entries in their configured display order
export const contacts = contactConfig.contactLinks.map((id) => {
  // The Markdown entry required by this configured contact ID
  const contact = contactEntries.find((entry) => entry.id === id);
  assert.ok(contact, `Missing Markdown source for configured contact: ${id}`);
  return contact;
});
// Routes are application behavior rather than editable content
export const routes = ['/', '/about/', '/projects/', '/contact/', '/privacy-policy/'];
