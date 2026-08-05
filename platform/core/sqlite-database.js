'use strict';

const fs = require('fs/promises');
const path = require('path');

class SqliteDatabase {
  constructor(filePath) {
    if (!filePath) throw new TypeError('SQLite file path is required');
    this.filePath = filePath;
    this.db = null;
    this.SQL = null;
    this.readyPromise = null;
    this.writeQueue = Promise.resolve();
    this.closed = false;
  }

  init() {
    if (!this.readyPromise) this.readyPromise = this.#open();
    return this.readyPromise;
  }

  async #open() {
    const initSqlJs = require('sql.js');
    this.SQL = await initSqlJs({
      locateFile: (file) => require.resolve(`sql.js/dist/${file}`)
    });
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    let bytes = null;
    try {
      bytes = await fs.readFile(this.filePath);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    this.db = bytes?.length ? new this.SQL.Database(bytes) : new this.SQL.Database();
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA user_version = 1;');
    if (!bytes?.length) await this.#persist();
    return this;
  }

  async read(callback) {
    await this.init();
    if (this.closed || !this.db) throw new Error('Database is closed');
    return callback(this.db);
  }

  async write(callback) {
    await this.init();
    const task = this.writeQueue.then(async () => {
      if (this.closed || !this.db) throw new Error('Database is closed');
      this.db.exec('BEGIN IMMEDIATE;');
      try {
        const result = await callback(this.db);
        this.db.exec('COMMIT;');
        await this.#persist();
        return result;
      } catch (error) {
        try { this.db.exec('ROLLBACK;'); } catch {}
        throw error;
      }
    });
    this.writeQueue = task.catch(() => {});
    return task;
  }

  queryAll(db, sql, params = []) {
    const statement = db.prepare(sql);
    try {
      statement.bind(params);
      const rows = [];
      while (statement.step()) rows.push(statement.getAsObject());
      return rows;
    } finally {
      statement.free();
    }
  }

  queryOne(db, sql, params = []) {
    return this.queryAll(db, sql, params)[0] || null;
  }

  run(db, sql, params = []) {
    db.run(sql, params);
    return db.getRowsModified();
  }

  async #persist() {
    const data = Buffer.from(this.db.export());
    const tempPath = `${this.filePath}.tmp`;
    await fs.writeFile(tempPath, data);
    try {
      await fs.rename(tempPath, this.filePath);
    } catch (error) {
      if (process.platform === 'win32') {
        await fs.rm(this.filePath, { force: true });
        await fs.rename(tempPath, this.filePath);
      } else {
        throw error;
      }
    }
  }

  async close() {
    if (this.closed) return;
    await this.init();
    await this.writeQueue;
    await this.#persist();
    this.db.close();
    this.db = null;
    this.closed = true;
  }
}

module.exports = { SqliteDatabase };
