const test = require('node:test');
const assert = require('node:assert/strict');
const env = require('../src/config/env');

test('env configuration loads defaults', () => {
  assert.equal(typeof env.port, 'number');
  assert.ok(env.port > 0);
});
