import assert from 'node:assert/strict';
import { expect, test } from '@playwright/test';
import metadata from '../src/data/projects.json' with { type: 'json' };
import { filterProjects } from '../src/routes/projects/projectSearch.ts';
import type { ProjectEntry } from '../src/routes/types.ts';

// A configured category keeps fixture searches consistent with the application
const category = metadata.categoriesByColumn.flat()[0];
assert.ok(category, 'Search fixtures require a configured project category');

// The category label must not accidentally satisfy a synthetic field query
const configuredLabels = category.title.toLowerCase();

// Return a fixture word whose partial form is absent from configured labels
function getFixtureWord(initial: string) {
  // Extend the word if a future category label happens to contain it
  let word = initial;
  while (configuredLabels.includes(word.slice(0, -1))) {
    word += 'z';
  }
  return word;
}

// Synthetic words keep title and description tests independent of labels
const titleWord = getFixtureWord('lanternfixture');
// The distinct description word used by field and multiword queries
const descriptionWord = getFixtureWord('copperfixture');
// An absent word for negative queries, independent of authored labels
const absentWord = getFixtureWord('zirconiumfixture');

// Return a small project fixture independent of editable portfolio text
function createProject(overrides: Partial<ProjectEntry> = {}): ProjectEntry {
  return {
    id: 'lantern',
    title: `${titleWord} Canvas`,
    description: `Sculpt <em>${descriptionWord}</em> shapes`,
    direct_url: 'https://example.com/lantern',
    category: category.id,
    ...overrides
  };
}

test.describe('Project search rules', () => {
  // Known text gives every search rule a precise result without a browser
  const first = createProject();
  // A different project detects queries that accidentally return everything
  const second = createProject({
    id: 'harbor',
    title: 'Harbor Ledger',
    description: 'Count silver coins'
  });
  // These fixtures are only read by tests; each test uses a fresh input array
  const cases = [
    { name: 'match a title', query: titleWord, expected: [first] },
    { name: 'ignore capitalization', query: titleWord.toUpperCase(), expected: [first] },
    { name: 'ignore surrounding whitespace', query: `  ${titleWord}  `, expected: [first] },
    { name: 'match description text', query: descriptionWord, expected: [first] },
    { name: 'match a partial word', query: titleWord.slice(0, -1), expected: [first] },
    {
      name: 'require every word across different fields',
      query: `${titleWord} ${descriptionWord}`,
      expected: [first]
    },
    {
      name: 'accept repeated spaces and tabs',
      query: `${titleWord}  \t ${descriptionWord}`,
      expected: [first]
    },
    {
      name: 'reject a query with an unmatched word',
      query: `${titleWord} ${absentWord}`,
      expected: []
    },
    { name: 'return no matches for absent text', query: absentWord, expected: [] },
    { name: 'restore all projects for an empty query', query: '', expected: [first, second] },
    { name: 'restore all projects for whitespace', query: '  \t ', expected: [first, second] },
    {
      name: 'match the configured category label',
      query: category.title,
      expected: [first, second]
    }
  ];
  for (const scenario of cases) {
    test(`should ${scenario.name}`, () => {
      expect(filterProjects([first, second], scenario.query)).toEqual(scenario.expected);
    });
  }

  test('should exclude HTML markup from description searches', () => {
    expect(filterProjects([first], '<em>')).toEqual([]);
  });
});
