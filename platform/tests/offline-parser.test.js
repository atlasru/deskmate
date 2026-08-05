'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseOfflineCommand } = require('../offline/command-parser');

test('parses Russian memory command', () => {
  const result = parseOfflineCommand('Запомни, что проект называется DeskMate');
  assert.equal(result.matched, true);
  assert.equal(result.actionId, 'memory.remember');
  assert.equal(result.input.content, 'проект называется DeskMate');
});

test('parses Russian timer command', () => {
  const result = parseOfflineCommand('Поставь таймер на 20 минут');
  assert.equal(result.actionId, 'timer.start');
  assert.equal(result.input.durationMs, 1_200_000);
});

test('parses automation command', () => {
  const result = parseOfflineCommand('Запусти сценарий Рабочий режим');
  assert.equal(result.actionId, 'automation.run-by-name');
  assert.equal(result.input.name, 'Рабочий режим');
});

test('does not guess unsupported commands', () => {
  const result = parseOfflineCommand('Сделай мне красиво');
  assert.equal(result.matched, false);
});
