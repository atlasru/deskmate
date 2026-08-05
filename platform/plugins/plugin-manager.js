'use strict';

const fs = require('fs/promises');
const path = require('path');
const { validatePluginManifest } = require('./manifest');

const MAX_MANIFEST_BYTES = 256 * 1024;

class PluginManager {
  constructor({ rootDir, actionRegistry, automationEngine, eventBus } = {}) {
    if (!rootDir || !actionRegistry || !automationEngine) throw new TypeError('PluginManager requires rootDir, actionRegistry and automationEngine');
    this.rootDir = rootDir;
    this.actionRegistry = actionRegistry;
    this.automationEngine = automationEngine;
    this.eventBus = eventBus || null;
    this.plugins = new Map();
  }

  async init() {
    await fs.mkdir(this.rootDir, { recursive: true });
    return this.reload();
  }

  async reload() {
    for (const plugin of this.plugins.values()) this.actionRegistry.unregisterSource(`plugin:${plugin.id}`);
    this.plugins.clear();

    const entries = await fs.readdir(this.rootDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const pluginDir = path.join(this.rootDir, entry.name);
      try {
        const manifest = await this.#readManifest(pluginDir);
        const plugin = { ...manifest, directory: pluginDir, enabled: true, error: null };
        this.#registerCommands(plugin);
        this.plugins.set(plugin.id, plugin);
        this.eventBus?.emit('plugin.loaded', this.#publicPlugin(plugin));
      } catch (error) {
        const id = `invalid:${entry.name}`;
        const plugin = { id, name: entry.name, version: '0.0.0', directory: pluginDir, enabled: false, commands: [], permissions: [], error: error?.message || String(error) };
        this.plugins.set(id, plugin);
        this.eventBus?.emit('plugin.failed', this.#publicPlugin(plugin));
      }
    }
    return this.list();
  }

  list() {
    return [...this.plugins.values()].map((plugin) => this.#publicPlugin(plugin));
  }

  async #readManifest(pluginDir) {
    const manifestPath = path.join(pluginDir, 'manifest.json');
    const stat = await fs.stat(manifestPath);
    if (!stat.isFile() || stat.size > MAX_MANIFEST_BYTES) throw new Error('Plugin manifest is missing or too large');
    const raw = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
    return validatePluginManifest(raw);
  }

  #registerCommands(plugin) {
    for (const command of plugin.commands) {
      const actionId = `plugin.${plugin.id}.${command.id}`;
      this.actionRegistry.register({
        id: actionId,
        title: command.title,
        description: command.description,
        source: `plugin:${plugin.id}`,
        permissions: plugin.permissions,
        risk: command.risk,
        handler: (_input, context) => this.automationEngine.runSteps(command.steps, {
          ...context,
          trusted: false,
          name: `${plugin.name}: ${command.title}`,
          pluginId: plugin.id,
          permissions: [...plugin.permissions]
        })
      });
    }
  }

  #publicPlugin(plugin) {
    return {
      id: plugin.id,
      name: plugin.name,
      version: plugin.version,
      author: plugin.author || '',
      description: plugin.description || '',
      permissions: [...(plugin.permissions || [])],
      commands: (plugin.commands || []).map(({ id, title, description, risk }) => ({ id, title, description, risk })),
      enabled: Boolean(plugin.enabled),
      error: plugin.error || null
    };
  }
}

module.exports = { PluginManager };
