'use strict';

const { randomUUID } = require('crypto');

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function registerBuiltInActions({ actionRegistry, memoryStore, automationStore, automationEngine, adapters, eventBus }) {
  const timers = new Map();

  actionRegistry.register({
    id: 'memory.remember',
    title: 'Запомнить факт',
    description: 'Сохраняет факт, предпочтение, проект или заметку в локальной памяти.',
    source: 'core',
    permissions: ['memory.write'],
    validate: (input) => asObject(input),
    handler: (input) => memoryStore.create(input)
  });

  actionRegistry.register({
    id: 'memory.search',
    title: 'Поиск в памяти',
    description: 'Ищет записи в локальной памяти DeskMate.',
    source: 'core',
    permissions: ['memory.read'],
    validate: (input) => asObject(input),
    handler: (input) => memoryStore.search(input.query || '', input)
  });

  actionRegistry.register({
    id: 'memory.list',
    title: 'Список памяти',
    source: 'core',
    permissions: ['memory.read'],
    validate: (input) => asObject(input),
    handler: (input) => memoryStore.list(input)
  });

  actionRegistry.register({
    id: 'notification.show',
    title: 'Показать уведомление',
    source: 'core',
    permissions: ['notifications'],
    validate: (input) => {
      const value = asObject(input);
      return {
        title: String(value.title || 'DeskMate').slice(0, 120),
        body: String(value.body || value.message || '').slice(0, 1000)
      };
    },
    handler: (input) => adapters.notify(input)
  });

  actionRegistry.register({
    id: 'timer.start',
    title: 'Запустить таймер',
    source: 'core',
    permissions: ['notifications'],
    validate: (input) => {
      const value = asObject(input);
      const durationMs = Math.min(7 * 24 * 60 * 60 * 1000, Math.max(1000, Number(value.durationMs) || 0));
      if (!durationMs) throw new Error('Timer duration is required');
      return { durationMs, label: String(value.label || 'Таймер DeskMate').slice(0, 160) };
    },
    handler: async ({ durationMs, label }) => {
      const id = randomUUID();
      const dueAt = new Date(Date.now() + durationMs).toISOString();
      const timeout = setTimeout(() => {
        timers.delete(id);
        adapters.notify({ title: label, body: 'Время вышло.' });
        eventBus?.emit('timer.completed', { id, label, dueAt });
      }, durationMs);
      timeout.unref?.();
      timers.set(id, timeout);
      eventBus?.emit('timer.started', { id, label, dueAt, durationMs });
      return { id, label, dueAt, durationMs };
    }
  });

  actionRegistry.register({
    id: 'timer.cancel',
    title: 'Отменить таймер',
    source: 'core',
    validate: (input) => ({ id: String(asObject(input).id || '') }),
    handler: ({ id }) => {
      const timer = timers.get(id);
      if (!timer) return false;
      clearTimeout(timer);
      timers.delete(id);
      eventBus?.emit('timer.cancelled', { id });
      return true;
    }
  });

  actionRegistry.register({
    id: 'url.open',
    title: 'Открыть ссылку',
    source: 'core',
    risk: 'confirm',
    validate: (input) => {
      const url = new URL(String(asObject(input).url || ''));
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('Only safe HTTP(S) URLs are allowed');
      return { url: url.toString() };
    },
    handler: ({ url }) => adapters.openExternal(url)
  });

  actionRegistry.register({
    id: 'path.open',
    title: 'Открыть файл или папку',
    source: 'core',
    permissions: ['process.launch'],
    risk: 'confirm',
    validate: (input) => {
      const targetPath = String(asObject(input).path || '').trim();
      if (!targetPath || targetPath.length > 2048) throw new Error('A valid path is required');
      return { path: targetPath };
    },
    handler: ({ path }) => adapters.openPath(path)
  });

  actionRegistry.register({
    id: 'automation.run-by-name',
    title: 'Запустить автоматизацию',
    source: 'core',
    validate: (input) => {
      const name = String(asObject(input).name || '').trim();
      if (!name) throw new Error('Automation name is required');
      return { name };
    },
    handler: ({ name }, context) => automationEngine.runByName(name, context)
  });

  actionRegistry.register({
    id: 'theme.activate',
    title: 'Применить тему',
    source: 'core',
    validate: (input) => ({ id: String(asObject(input).id || '').trim() }),
    handler: ({ id }) => {
      if (!id) throw new Error('Theme id is required');
      eventBus?.emit('ui.theme-requested', { id });
      return { requested: true, id };
    }
  });

  actionRegistry.register({
    id: 'character.activate',
    title: 'Сменить персонажа',
    source: 'core',
    validate: (input) => ({ id: String(asObject(input).id || '').trim() }),
    handler: ({ id }) => {
      if (!id) throw new Error('Character id is required');
      eventBus?.emit('ui.character-requested', { id });
      return { requested: true, id };
    }
  });

  return { timers, automationStore };
}

module.exports = { registerBuiltInActions };
