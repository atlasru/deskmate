'use strict';

const { randomUUID } = require('crypto');

const MAX_AUTOMATION_STEPS = 50;

function parseJson(value, fallback) {
  try { return JSON.parse(value); } catch { return fallback; }
}

function normalizeStep(step = {}) {
  const actionId = String(step.actionId || step.action || '').trim().toLowerCase();
  if (!actionId) throw new Error('Automation step must contain actionId');
  const delayMs = Math.min(60 * 60 * 1000, Math.max(0, Number(step.delayMs) || 0));
  return {
    actionId,
    input: step.input && typeof step.input === 'object' ? step.input : {},
    delayMs,
    continueOnError: Boolean(step.continueOnError)
  };
}

function normalizeAutomation(input = {}, existing = null) {
  const name = String(input.name ?? existing?.name ?? '').trim().slice(0, 160);
  if (!name) throw new Error('Automation name cannot be empty');
  const actions = (input.actions ?? existing?.actions ?? []).map(normalizeStep);
  if (!actions.length) throw new Error('Automation must contain at least one action');
  if (actions.length > MAX_AUTOMATION_STEPS) throw new Error(`Automation cannot exceed ${MAX_AUTOMATION_STEPS} actions`);
  const trigger = input.trigger ?? existing?.trigger ?? { type: 'manual' };
  if (!trigger || typeof trigger !== 'object') throw new Error('Automation trigger must be an object');
  const conditions = Array.isArray(input.conditions ?? existing?.conditions) ? (input.conditions ?? existing.conditions) : [];
  return {
    name,
    enabled: input.enabled === undefined ? (existing?.enabled ?? true) : Boolean(input.enabled),
    trigger: { ...trigger, type: String(trigger.type || 'manual') },
    conditions,
    actions
  };
}

function rowToAutomation(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    enabled: Boolean(row.enabled),
    trigger: parseJson(row.trigger_json, { type: 'manual' }),
    conditions: parseJson(row.conditions_json, []),
    actions: parseJson(row.actions_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

class AutomationStore {
  constructor({ database, eventBus } = {}) {
    if (!database) throw new TypeError('AutomationStore requires a database');
    this.database = database;
    this.eventBus = eventBus || null;
  }

  async init() {
    await this.database.write((db) => db.exec(`
      CREATE TABLE IF NOT EXISTS automations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        trigger_json TEXT NOT NULL,
        conditions_json TEXT NOT NULL,
        actions_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_automations_name_nocase ON automations(name COLLATE NOCASE);
      CREATE TABLE IF NOT EXISTS automation_runs (
        id TEXT PRIMARY KEY,
        automation_id TEXT,
        status TEXT NOT NULL,
        started_at TEXT NOT NULL,
        finished_at TEXT,
        error TEXT,
        result_json TEXT,
        FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE SET NULL
      );
      CREATE INDEX IF NOT EXISTS idx_automation_runs_started ON automation_runs(started_at DESC);
    `));
    return this;
  }

  async create(input) {
    const item = normalizeAutomation(input);
    const id = randomUUID();
    const now = new Date().toISOString();
    await this.database.write((db) => this.database.run(db, `
      INSERT INTO automations (id, name, enabled, trigger_json, conditions_json, actions_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, item.name, item.enabled ? 1 : 0, JSON.stringify(item.trigger), JSON.stringify(item.conditions), JSON.stringify(item.actions), now, now]));
    const created = { id, ...item, createdAt: now, updatedAt: now };
    this.eventBus?.emit('automation.created', created);
    return created;
  }

  async get(id) {
    return this.database.read((db) => rowToAutomation(this.database.queryOne(db, 'SELECT * FROM automations WHERE id = ?', [String(id)])));
  }

  async findByName(name) {
    return this.database.read((db) => rowToAutomation(this.database.queryOne(db, 'SELECT * FROM automations WHERE name = ? COLLATE NOCASE', [String(name || '').trim()])));
  }

  async list({ enabled } = {}) {
    const sql = enabled === undefined
      ? 'SELECT * FROM automations ORDER BY name COLLATE NOCASE'
      : 'SELECT * FROM automations WHERE enabled = ? ORDER BY name COLLATE NOCASE';
    const params = enabled === undefined ? [] : [enabled ? 1 : 0];
    return this.database.read((db) => this.database.queryAll(db, sql, params).map(rowToAutomation));
  }

  async update(id, patch) {
    const existing = await this.get(id);
    if (!existing) throw new Error('Automation not found');
    const item = normalizeAutomation(patch, existing);
    const updatedAt = new Date().toISOString();
    await this.database.write((db) => this.database.run(db, `
      UPDATE automations
      SET name = ?, enabled = ?, trigger_json = ?, conditions_json = ?, actions_json = ?, updated_at = ?
      WHERE id = ?
    `, [item.name, item.enabled ? 1 : 0, JSON.stringify(item.trigger), JSON.stringify(item.conditions), JSON.stringify(item.actions), updatedAt, String(id)]));
    const updated = { id: String(id), ...item, createdAt: existing.createdAt, updatedAt };
    this.eventBus?.emit('automation.updated', updated);
    return updated;
  }

  async remove(id) {
    const existing = await this.get(id);
    if (!existing) return false;
    await this.database.write((db) => this.database.run(db, 'DELETE FROM automations WHERE id = ?', [String(id)]));
    this.eventBus?.emit('automation.removed', existing);
    return true;
  }

  async createRun(automationId) {
    const id = randomUUID();
    const startedAt = new Date().toISOString();
    await this.database.write((db) => this.database.run(db, `
      INSERT INTO automation_runs (id, automation_id, status, started_at)
      VALUES (?, ?, 'running', ?)
    `, [id, automationId || null, startedAt]));
    return { id, startedAt };
  }

  async finishRun(runId, status, result = null, error = null) {
    const finishedAt = new Date().toISOString();
    await this.database.write((db) => this.database.run(db, `
      UPDATE automation_runs
      SET status = ?, finished_at = ?, result_json = ?, error = ?
      WHERE id = ?
    `, [status, finishedAt, result === null ? null : JSON.stringify(result), error ? String(error).slice(0, 4000) : null, runId]));
    return { id: runId, status, finishedAt, result, error: error || null };
  }
}

module.exports = { AutomationStore, normalizeAutomation, normalizeStep, MAX_AUTOMATION_STEPS };
