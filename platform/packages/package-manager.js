'use strict';

const fs = require('fs/promises');
const path = require('path');
const { validatePackageManifest, PACKAGE_TYPES } = require('./manifest');

const MAX_MANIFEST_BYTES = 512 * 1024;
const TYPE_DIRECTORIES = Object.freeze({ character: 'characters', theme: 'themes', personality: 'personalities' });

class PackageManager {
  constructor({ rootDir, eventBus } = {}) {
    if (!rootDir) throw new TypeError('PackageManager requires rootDir');
    this.rootDir = rootDir;
    this.eventBus = eventBus || null;
    this.packages = new Map();
  }

  async init() {
    for (const type of PACKAGE_TYPES) await fs.mkdir(path.join(this.rootDir, TYPE_DIRECTORIES[type]), { recursive: true });
    return this.reload();
  }

  async reload() {
    this.packages.clear();
    for (const type of PACKAGE_TYPES) {
      const typeDir = path.join(this.rootDir, TYPE_DIRECTORIES[type]);
      const entries = await fs.readdir(typeDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const packageDir = path.join(typeDir, entry.name);
        try {
          const manifestPath = path.join(packageDir, 'manifest.json');
          const stat = await fs.stat(manifestPath);
          if (!stat.isFile() || stat.size > MAX_MANIFEST_BYTES) throw new Error('Manifest is missing or too large');
          const manifest = validatePackageManifest(JSON.parse(await fs.readFile(manifestPath, 'utf8')), type);
          this.packages.set(`${type}:${manifest.id}`, { ...manifest, directory: packageDir, error: null });
          this.eventBus?.emit('package.loaded', this.#publicPackage(this.packages.get(`${type}:${manifest.id}`)));
        } catch (error) {
          const key = `${type}:invalid:${entry.name}`;
          this.packages.set(key, { type, id: `invalid:${entry.name}`, name: entry.name, version: '0.0.0', error: error?.message || String(error) });
          this.eventBus?.emit('package.failed', this.#publicPackage(this.packages.get(key)));
        }
      }
    }
    return this.list();
  }

  list(type = null) {
    return [...this.packages.values()]
      .filter((item) => !type || item.type === type)
      .map((item) => this.#publicPackage(item));
  }

  get(type, id) {
    const item = this.packages.get(`${type}:${id}`);
    return item ? this.#publicPackage(item) : null;
  }

  #publicPackage(item) {
    const result = {
      type: item.type,
      id: item.id,
      name: item.name,
      version: item.version,
      author: item.author || '',
      description: item.description || '',
      preview: item.preview || null,
      error: item.error || null
    };
    if (item.type === 'character') result.states = item.states || {};
    if (item.type === 'theme') result.tokens = item.tokens || {};
    if (item.type === 'personality') {
      result.systemPrompt = item.systemPrompt || '';
      result.reactions = item.reactions || {};
    }
    return result;
  }
}

module.exports = { PackageManager };
