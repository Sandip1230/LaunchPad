import assert from 'node:assert/strict';
import test from 'node:test';
import { getUtmAttribution, parseUtmAttribution, storeUtmAttribution } from './attribution.js';

test('UTM capture keeps only supported, bounded campaign fields', () => {
  const parsed = parseUtmAttribution(
    '?utm_source=team-chat&utm_medium=invite&utm_campaign=launch&utm_id=ignore&other=ignore'
  );
  assert.deepEqual(parsed, {
    utm_source: 'team-chat',
    utm_medium: 'invite',
    utm_campaign: 'launch',
  });
});

test('UTM capture trims values and caps their length', () => {
  const source = `  ${'x'.repeat(200)}  `;
  const parsed = parseUtmAttribution(`?utm_content=${encodeURIComponent(source)}`);
  assert.equal(parsed.utm_content.length, 160);
  assert.equal(parsed.utm_content[0], 'x');
});

test('consented UTM capture keeps the first-touch campaign values', () => {
  const previousDocument = globalThis.document;
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.document = { cookie: 'launchpad_consent=all' };
  globalThis.localStorage = {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
  };

  try {
    storeUtmAttribution('?utm_source=first');
    storeUtmAttribution('?utm_source=second');
    assert.deepEqual(getUtmAttribution(), { utm_source: 'first' });
    const stored = JSON.parse(values.get('launchpad_utm'));
    assert.ok(Number.isFinite(stored.capturedAt));
  } finally {
    globalThis.document = previousDocument;
    globalThis.localStorage = previousStorage;
  }
});
