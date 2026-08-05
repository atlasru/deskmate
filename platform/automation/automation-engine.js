'use strict';

const { normalizeStep, MAX_AUTOMATION_STEPS } = require('./automation-store');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class AutomationEngine {
  constructor({ store, actionRegistry, eventBus } = {}) {
    if (!store || !actionRegistry) throw new TypeError('AutomationEngine requires store and actionRegistry');
    this.store = store;
    this.actionRegistry = actionRegistry;
    this.eventBus = eventBus || null;
    this.activeRuns = new Map();
  }

  async run(automationId, context = {}) {
    const automation = await this.store.get(automationId);
    if (!automation) throw new Error('Automation not found');
    if (!automation.enabled && !context.allowDisabled) throw new Error('Automation is disabled');
    return this.#runDefinition(automation, context);
  }

  async runByName(name, context = {}) {
    const automation = await this.store.findByName(name);
    if (!automation) throw new Error(`Automation not found: ${name}`);
    return this.run(automation.id, context);
  }

  async runSteps(steps, context = {}) {
    const actions = (Array.isArray(steps) ? steps : []).map(normalizeStep);
    if (!actions.length) throw new Error('No automation steps supplied');
    if (actions.length > MAX_AUTOMATION_STEPS) throw new Error(`Too many steps; maximum is ${MAX_AUTOMATION_STEPS}`);
    return this.#runDefinition({ id: null, name: context.name || 'Ad-hoc automation', actions, enabled: true }, context);
  }

  async #runDefinition(automation, context) {
    const stack = Array.isArray(context.automationStack) ? context.automationStack : [];
    if (automation.id && stack.includes(automation.id)) throw new Error('Recursive automation call blocked');
    if (stack.length >= 8) throw new Error('Automation nesting limit exceeded');

    const run = await this.store.createRun(automation.id);
    const runContext = {
      ...context,
      automationStack: automation.id ? [...stack, automation.id] : stack,
      automationId: automation.id,
      runId: run.id
    };
    this.activeRuns.set(run.id, { automation, startedAt: run.startedAt, cancelled: false });
    this.eventBus?.emit('automation.started', { runId: run.id, automationId: automation.id, name: automation.name });

    const results = [];
    try {
      for (let index = 0; index < automation.actions.length; index += 1) {
        const state = this.activeRuns.get(run.id);
        if (!state || state.cancelled) {
          const error = new Error('Automation cancelled');
          error.code = 'AUTOMATION_CANCELLED';
          throw error;
        }
        const step = normalizeStep(automation.actions[index]);
        if (step.delayMs) await sleep(step.delayMs);
        this.eventBus?.emit('automation.step-started', { runId: run.id, index, step });
        try {
          const value = await this.actionRegistry.execute(step.actionId, step.input, runContext);
          results.push({ index, actionId: step.actionId, ok: true, value });
          this.eventBus?.emit('automation.step-completed', { runId: run.id, index, actionId: step.actionId, value });
        } catch (error) {
          const item = { index, actionId: step.actionId, ok: false, error: error?.message || String(error) };
          results.push(item);
          this.eventBus?.emit('automation.step-failed', { runId: run.id, ...item });
          if (!step.continueOnError) throw error;
        }
      }
      const finalRun = await this.store.finishRun(run.id, 'completed', results);
      this.eventBus?.emit('automation.completed', { runId: run.id, automationId: automation.id, results });
      return finalRun;
    } catch (error) {
      const status = error?.code === 'AUTOMATION_CANCELLED' ? 'cancelled' : 'failed';
      await this.store.finishRun(run.id, status, results, error?.message || String(error));
      this.eventBus?.emit('automation.failed', { runId: run.id, automationId: automation.id, status, error: error?.message || String(error) });
      throw error;
    } finally {
      this.activeRuns.delete(run.id);
    }
  }

  cancel(runId) {
    const run = this.activeRuns.get(String(runId));
    if (!run) return false;
    run.cancelled = true;
    return true;
  }
}

module.exports = { AutomationEngine };
