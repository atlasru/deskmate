'use strict';

const ACTION_ID_RE = /^[a-z0-9][a-z0-9._-]{2,127}$/;
const RISKS = new Set(['safe', 'confirm', 'dangerous']);

function clonePublicAction(action) {
  return {
    id: action.id,
    title: action.title,
    description: action.description,
    source: action.source,
    permissions: [...action.permissions],
    risk: action.risk,
    inputHint: action.inputHint || null
  };
}

class ActionRegistry {
  constructor({ eventBus } = {}) {
    this.actions = new Map();
    this.eventBus = eventBus || null;
  }

  register(definition) {
    if (!definition || typeof definition !== 'object') throw new TypeError('Action definition is required');
    const id = String(definition.id || '').trim().toLowerCase();
    if (!ACTION_ID_RE.test(id)) throw new Error(`Invalid action id: ${definition.id}`);
    if (this.actions.has(id)) throw new Error(`Action already registered: ${id}`);
    if (typeof definition.handler !== 'function') throw new TypeError(`Action ${id} must provide a handler`);

    const risk = RISKS.has(definition.risk) ? definition.risk : 'safe';
    const action = {
      id,
      title: String(definition.title || id).slice(0, 160),
      description: String(definition.description || '').slice(0, 1000),
      source: String(definition.source || 'core').slice(0, 160),
      permissions: new Set(Array.isArray(definition.permissions) ? definition.permissions.map(String) : []),
      risk,
      inputHint: definition.inputHint || null,
      validate: typeof definition.validate === 'function' ? definition.validate : null,
      handler: definition.handler
    };
    this.actions.set(id, action);
    this.eventBus?.emit('action.registered', clonePublicAction(action));
    return clonePublicAction(action);
  }

  unregister(actionId) {
    const id = String(actionId || '').trim().toLowerCase();
    const action = this.actions.get(id);
    if (!action) return false;
    this.actions.delete(id);
    this.eventBus?.emit('action.unregistered', clonePublicAction(action));
    return true;
  }

  unregisterSource(source) {
    const sourceName = String(source || '');
    let count = 0;
    for (const [id, action] of this.actions) {
      if (action.source === sourceName) {
        this.actions.delete(id);
        count += 1;
      }
    }
    if (count) this.eventBus?.emit('action.source-unregistered', { source: sourceName, count });
    return count;
  }

  has(actionId) {
    return this.actions.has(String(actionId || '').trim().toLowerCase());
  }

  get(actionId) {
    const action = this.actions.get(String(actionId || '').trim().toLowerCase());
    return action ? clonePublicAction(action) : null;
  }

  list({ source, risk } = {}) {
    return [...this.actions.values()]
      .filter((action) => !source || action.source === source)
      .filter((action) => !risk || action.risk === risk)
      .map(clonePublicAction)
      .sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  }

  async execute(actionId, input = {}, context = {}) {
    const id = String(actionId || '').trim().toLowerCase();
    const action = this.actions.get(id);
    if (!action) throw new Error(`Unknown action: ${id}`);

    const approvedActions = new Set(Array.isArray(context.approvedActions) ? context.approvedActions : []);
    const approvedRisks = new Set(Array.isArray(context.approvedRisks) ? context.approvedRisks : []);
    if (action.risk !== 'safe' && !context.confirmed && !approvedActions.has(id) && !approvedRisks.has(action.risk)) {
      const error = new Error(`Action requires confirmation: ${id}`);
      error.code = 'ACTION_CONFIRMATION_REQUIRED';
      error.action = clonePublicAction(action);
      throw error;
    }

    const grantedPermissions = new Set(Array.isArray(context.permissions) ? context.permissions : []);
    if (action.permissions.size && !context.trusted) {
      const missing = [...action.permissions].filter((permission) => !grantedPermissions.has(permission));
      if (missing.length) {
        const error = new Error(`Missing permissions for ${id}: ${missing.join(', ')}`);
        error.code = 'ACTION_PERMISSION_DENIED';
        error.permissions = missing;
        throw error;
      }
    }

    const normalizedInput = action.validate ? action.validate(input) : input;
    const startedAt = Date.now();
    this.eventBus?.emit('action.started', { id, input: normalizedInput, source: action.source, startedAt });
    try {
      const result = await action.handler(normalizedInput, context);
      this.eventBus?.emit('action.completed', {
        id,
        source: action.source,
        durationMs: Date.now() - startedAt,
        result
      });
      return result;
    } catch (error) {
      this.eventBus?.emit('action.failed', {
        id,
        source: action.source,
        durationMs: Date.now() - startedAt,
        error: error?.message || String(error)
      });
      throw error;
    }
  }
}

module.exports = { ActionRegistry, ACTION_ID_RE };
