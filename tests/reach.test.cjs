const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { loadTs } = require('./load-ts.cjs');
const { translate, translations } = loadTs('src/lib/i18n/dictionaries.ts');
const { offlineSnapshot } = loadTs('src/lib/offlineShortlist.ts');

test('translations retain numbers and unknown proper names; every key has both languages', () => {
  for (const [source, values] of Object.entries(translations)) {
    assert.equal(values.length, 2);
    for (const value of values) {
      assert.ok(value.trim());
      assert.deepEqual(value.match(/\d+(?:[,.]\d+)*/g), source.match(/\d+(?:[,.]\d+)*/g), source);
    }
    assert.equal(translate(source, 'en'), source);
  }
  assert.equal(translate('Indian Institute of Science', 'hi'), 'Indian Institute of Science');
  assert.equal(translate('KCET', 'kn'), 'KCET');
  assert.equal(translate('Cost calculator', 'hi'), 'खर्च कैलकुलेटर');
});

test('offline snapshot excludes identity, fees and unsafe links and caps retained records', () => {
  const college = { name: 'Example test college', slug: 'test-college', city: 'Test city', fees: 123, email: 'private@example.test', userId: 'secret', token: 'secret' };
  const result = offlineSnapshot([college, { ...college, slug: 'javascript:alert(1)' }]);
  assert.deepEqual(result.colleges, [{ name: college.name, slug: college.slug, city: college.city }]);
  assert.equal(offlineSnapshot(Array(150).fill(college)).colleges.length, 100);
});

test('service worker never intercepts API, writes, cross-origin or RSC; navigation uses offline fallback', async () => {
  const handlers = {};
  const cached = { body: 'offline fallback' };
  const sandbox = { URL, self: { location: { origin: 'https://example.test' }, addEventListener: (name, handler) => { handlers[name] = handler; } }, caches: { open: async () => ({ match: async () => cached }) }, fetch: async () => { throw new Error('offline'); } };
  vm.runInNewContext(fs.readFileSync('public/sw.js', 'utf8'), sandbox);
  for (const request of [
    { url: 'https://example.test/api/auth/session', method: 'GET', mode: 'cors' },
    { url: 'https://example.test/api/reports', method: 'POST', mode: 'cors' },
    { url: 'https://external.test/', method: 'GET', mode: 'navigate' },
    { url: 'https://example.test/saved?_rsc=abc', method: 'GET', mode: 'cors' },
  ]) handlers.fetch({ request, respondWith: () => assert.fail('Private/data request intercepted') });
  let response;
  handlers.fetch({ request: { url: 'https://example.test/saved', method: 'GET', mode: 'navigate' }, respondWith: result => { response = result; } });
  assert.equal(await response, cached);
});
