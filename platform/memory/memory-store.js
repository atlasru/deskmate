'use strict';

const { randomUUID } = require('crypto');

const MEMORY_TYPES = new Set(['fact', 'preference', 'project', 'note', 'task', 'conversation']);
const MAX_CONTENT_LENGTH = 20_000;
const MAX_SCOPE_LENGTH = 180;

function asIso(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error('Invalid expiration date');
  return date.toISOString();
}

function normalizeItem(input = {}, existing = null) {
  const content = String(input.content ?? existing?.content ?? '').trim();
  if (!content) throw new Error('Memory content cannot be empty');
  if (content.length > MAX_CONTENT_LENGTH) throw new Error(`Memory content exceeds ${MAX_CONTENT_LENGTH} characters`);
  const typeCandidate = String(input.type ?? existing?.type ?? 'fact').trim().toLowerCase();
  const type = MEMORY_TYPES.has(typeCandidate) ? typeCandidate : 'fact';
  const scope = String(input.scope ?? existing?.scope ?? 'global').trim().slice(0, MAX_SCOPE_LENGTH) || 'global';
  const importanceRaw = Number(input.importance ?? existing?.importance ?? 0.5);
  const importance = Number.isFinite(importanceRaw) ? Math.min(1, Math.max(0, importanceRaw)) : 0.5;
  const source = String(input.source ?? existing?.source ?? 'user').trim().slice(0, 180) || 'user';
  const metadata = input.metadata ?? existing?.metadata ?? {};
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) throw new Error('Memory metadata must be an object');
  return {
    content,
    type,
    scope,
    importance,
    source,
    expiresAt: asIso(input.expiresAt ?? existing?.expiresAt ?? null),
    metadata
  };
}

function rowToItem(row) {
  if (!row) return null;
  let metadata = {};
  try { metadata = JSON.parse(row.metadata_json || '{}'); } catch {}
  return {
    id: row.id,
    type: row.type,
    scope: row.scope,
    content: row.content,
    source: row.source,
    importance: Number(row.importance),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    expiresAt: row.expires_at || null,
    metadata
  };
}

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, (char) => `\\${char}`);
}

class MemoryStore {
  constructor({ database, eventBus } = {}) {
    if (!database) throw new TypeError('MemoryStore requires a database');
    this.database = database;
    this.eventBus = eventBus || null;
  }

  async init() {
    await this.database.write((db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS memory_items (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          scope TEXT NOT NULL,
          content TEXT NOT NULL,
          source TEXT NOT NULL,
          importance REAL NOT NULL DEFAULT 0.5,
          metadata_json TEXT NOT NULL DEFAULT '{}',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          expires_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_memory_scope_type ON memory_items(scope, type);
        CREATE INDEX IF NOT EXISTS idx_memory_updated ON memory_items(updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_memory_expires ON memory_items(expires_at);
      `);
    });
    await this.pruneExpired();
    return this;
  }

  async create(input) {
    const item = normalizeItem(input);
    const id = randomUUID();
    const now = new Date().toISOString();
    await this.database.write((db) => {
      this.database.run(db, `
        INSERT INTO memory_items
          (id, type, scope, content, source, importance, metadata_json, created_at, updated_at, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [id, item.type, item.scope, item.content, item.source, item.importance, JSON.stringify(item.metadata), now, now, item.expiresAt]);
    });
    const created = { id, ...item, createdAt: now, updatedAt: now };
    this.eventBus?.emit('memory.created', created);
    return created;
  }

  async get(id) {
    return this.database.read((db) => rowToItem(this.database.queryOne(db, `
      SELECT * FROM memory_items
      WHERE id = ? AND (expires_at IS NULL OR expires_at > ?)
    `, [String(id), new Date().toISOString()])));
  }

  async list({ scope, type, limit = 100, offset = 0, includeExpired = false } = {}) {
    const clauses = [];
    const params = [];
    if (!includeExpired) {
      clauses.push('(expires_at IS NULL OR expires_at > ?)');
      params.push(new Date().toISOString());
    }
    if (scope) { clauses.push('scope = ?'); params.push(String(scope)); }
    if (type) { clauses.push('type = ?'); params.push(String(type)); }
    const safeLimit = Math.min(500, Math.max(1, Number(limit) || 100));
    const safeOffset = Math.max(0, Number(offset) || 0);
    params.push(safeLimit, safeOffset);
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return this.database.read((db) => this.database.queryAll(db, `
      SELECT * FROM memory_items ${where}
      ORDER BY importance DESC, updated_at DESC
      LIMIT ? OFFSET ?
    `, params).map(rowToItem));
  }

  async search(query, { scope, type, limit = 30 } = {}) {
    const needle = String(query || '').trim();
    if (!needle) return this.list({ scope, type, limit });
    const clauses = ['(expires_at IS NULL OR expires_at > ?)', "content LIKE ? ESCAPE '\\'"];
    const params = [new Date().toISOString(), `%${escapeLike(needle)}%`];
    if (scope) { clauses.push('scope = ?'); params.push(String(scope)); }
    if (type) { clauses.push('type = ?'); params.push(String(type)); }
    params.push(Math.min(100, Math.max(1, Number(limit) || 30)));
    return this.database.read((db) => this.database.queryAll(db, `
      SELECT * FROM memory_items
      WHERE ${clauses.join(' AND ')}
      ORDER BY importance DESC,
               CASE WHEN lower(content) = lower(?) THEN 0 ELSE 1 END,
               updated_at DESC
      LIMIT ?
    `, [...params.slice(0, -1), needle, params.at(-1)]).map(rowToItem));
  }

  async update(id, patch = {}) {
    const existing = await this.get(id);
    if (!existing) throw new Error('Memory item not found');
    const item = normalizeItem(patch, existing);
    const updatedAt = new Date().toISOString();
    await this.database.write((db) => {
      this.database.run(db, `
        UPDATE memory_items
        SET type = ?, scope = ?, content = ?, source = ?, importance = ?, metadata_json = ?, updated_at = ?, expires_at = ?
        WHERE id = ?
      `, [item.type, item.scope, item.content, item.source, item.importance, JSON.stringify(item.metadata), updatedAt, item.expiresAt, String(id)]);
    });
    const updated = { id: String(id), ...item, createdAt: existing.createdAt, updatedAt };
    this.eventBus?.emit('memory.updated', updated);
    return updated;
  }

  async remove(id) {
    const existing = await this.get(id);
    if (!existing) return false;
    await this.database.write((db) => this.database.run(db, 'DELETE FROM memory_items WHERE id = ?', [String(id)]));
    this.eventBus?.emit('memory.removed', existing);
    return true;
  }

  async clear({ scope, type } = {}) {
    const clauses = [];
    const params = [];
    if (scope) { clauses.push('scope = ?'); params.push(String(scope)); }
    if (type) { clauses.push('type = ?'); params.push(String(type)); }
    const sql = `DELETE FROM memory_items${clauses.length ? ` WHERE ${clauses.join(' AND ')}` : ''}`;
    const count = await this.database.write((db) => this.database.run(db, sql, params));
    this.eventBus?.emit('memory.cleared', { scope: scope || null, type: type || null, count });
    return count;
  }

  async pruneExpired() {
    const now = new Date().toISOString();
    return this.database.write((db) => this.database.run(db, 'DELETE FROM memory_items WHERE expires_at IS NOT NULL AND expires_at <= ?', [now]));
  }

  async exportAll() {
    return this.list({ limit: 500, includeExpired: false });
  }
}

module.exports = { MemoryStore, MEMORY_TYPES, normalizeItem };
