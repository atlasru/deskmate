'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { ActionRegistry } = require('../core/action-registry');

test('registers and executes a safe action', async () => {
  const registry = new ActionRegistry();
  registry.register({ id: 'test.echo', title: 'Echo', handler: (input) => input });
  assert.deepEqual(await registry.execute('test.echo', { value: 42 }), { value: 42 });
  assert.equal(registry.list().length, 1);
});

test('blocks confirmation actions until approved', async () => {
  const registry = new ActionRegistry();
  registry.register({ id: 'test.open', title: 'Open', risk: 'confirm', handler: () => true });
  await assert.rejects(() => registry.execute('test.open'), { code: 'ACTION_CONFIRMATION_REQUIRED' });
  assert.equal(await registry.execute('test.open', {}, { confirmed: true }), true);
});

test('enforces action permissions for untrusted callers', async () => {
  const registry = new ActionRegistry();
  registry.register({ id: 'test.memory', title: 'Memory', permissions: ['memory.read'], handler: () => true });
  await assert.rejects(() => registry.execute('test.memory'), { code: 'ACTION_PERMISSION_DENIED' });
  assert.equal(await registry.execute('test.memory', {}, { permissions: ['memory.read'] }), true);
});
