'use strict';

const path = require('path');
const { EventBus } = require('./core/event-bus');
const { ActionRegistry } = require('./core/action-registry');
const { SqliteDatabase } = require('./core/sqlite-database');
const { MemoryStore } = require('./memory/memory-store');
const { AutomationStore } = require('./automation/automation-store');
const { AutomationEngine } = require('./automation/automation-engine');
const { PluginManager } = require('./plugins/plugin-manager');
const { PackageManager } = require('./packages/package-manager');
const { parseOfflineCommand } = require('./offline/command-parser');
const { registerBuiltInActions } = require('./builtins');

async function createDeskMatePlatform({ dataDir, adapters = {}, logger = console } = {}) {
  if (!dataDir) throw new TypeError('DeskMate platform requires dataDir');
  const safeAdapters = {
    notify: typeof adapters.notify === 'function' ? adapters.notify : async () => false,
    openExternal: typeof adapters.openExternal === 'function' ? adapters.openExternal : async () => false,
    openPath: typeof adapters.openPath === 'function' ? adapters.openPath : async () => false,
    broadcast: typeof adapters.broadcast === 'function' ? adapters.broadcast : () => {}
  };

  const eventBus = new EventBus({
    onError: (error, eventName) => logger.error?.(`[platform:${eventName}]`, error)
  });
  eventBus.on('*', (payload, eventName) => safeAdapters.broadcast(eventName, payload));

  const database = new SqliteDatabase(path.join(dataDir, 'deskmate-platform.sqlite'));
  const actionRegistry = new ActionRegistry({ eventBus });
  const memoryStore = new MemoryStore({ database, eventBus });
  const automationStore = new AutomationStore({ database, eventBus });
  const automationEngine = new AutomationEngine({ store: automationStore, actionRegistry, eventBus });
  const pluginManager = new PluginManager({
    rootDir: path.join(dataDir, 'plugins'),
    actionRegistry,
    automationEngine,
    eventBus
  });
  const packageManager = new PackageManager({ rootDir: path.join(dataDir, 'packages'), eventBus });

  await database.init();
  await memoryStore.init();
  await automationStore.init();
  registerBuiltInActions({
    actionRegistry,
    memoryStore,
    automationStore,
    automationEngine,
    adapters: safeAdapters,
    eventBus
  });
  await pluginManager.init();
  await packageManager.init();

  const platform = {
    apiVersion: 1,
    dataDir,
    eventBus,
    database,
    actionRegistry,
    memoryStore,
    automationStore,
    automationEngine,
    pluginManager,
    packageManager,
    async executeOfflineCommand(text, context = {}) {
      const parsed = parseOfflineCommand(text);
      if (!parsed.matched) return parsed;
      try {
        const result = await actionRegistry.execute(parsed.actionId, parsed.input, {
          trusted: true,
          permissions: ['memory.read', 'memory.write', 'notifications'],
          ...context
        });
        return { ...parsed, executed: true, result };
      } catch (error) {
        if (error?.code === 'ACTION_CONFIRMATION_REQUIRED') {
          return { ...parsed, executed: false, confirmationRequired: true, action: error.action };
        }
        throw error;
      }
    },
    getStatus() {
      return {
        ready: true,
        apiVersion: 1,
        database: 'sqlite',
        actions: actionRegistry.list().length,
        plugins: pluginManager.list().length,
        packages: packageManager.list().length
      };
    },
    async close() {
      eventBus.emit('platform.closing', {});
      await database.close();
      eventBus.clear();
    }
  };

  eventBus.emit('platform.ready', platform.getStatus());
  return platform;
}

module.exports = { createDeskMatePlatform };
