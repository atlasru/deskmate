'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validatePluginManifest } = require('../plugins/manifest');
const { validatePackageManifest } = require('../packages/manifest');

test('accepts a declarative plugin', () => {
  const plugin = validatePluginManifest({
    id: 'com.example.focus',
    name: 'Focus',
    version: '1.0.0',
    api_version: 1,
    permissions: ['notifications'],
    commands: [{ id: 'start', title: 'Start', steps: [{ actionId: 'timer.start', input: { durationMs: 1000 } }] }]
  });
  assert.equal(plugin.commands.length, 1);
});

test('rejects unknown plugin permissions', () => {
  assert.throws(() => validatePluginManifest({
    id: 'com.example.bad',
    name: 'Bad',
    version: '1.0.0',
    permissions: ['everything']
  }), /Unknown permissions/);
});

test('accepts a safe theme token package', () => {
  const theme = validatePackageManifest({
    type: 'theme',
    id: 'com.example.beige',
    name: 'Beige',
    version: '1.0.0',
    tokens: { '--surface-color': '#f2e5cf' }
  });
  assert.equal(theme.tokens['--surface-color'], '#f2e5cf');
});

test('rejects path traversal in character assets', () => {
  assert.throws(() => validatePackageManifest({
    type: 'character',
    id: 'com.example.cat',
    name: 'Cat',
    version: '1.0.0',
    states: { idle: '../secret.png' }
  }), /Unsafe asset path/);
});
