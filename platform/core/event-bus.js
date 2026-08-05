'use strict';

class EventBus {
  constructor({ onError } = {}) {
    this.listeners = new Map();
    this.onError = typeof onError === 'function' ? onError : null;
  }

  on(eventName, handler) {
    if (typeof eventName !== 'string' || !eventName.trim()) throw new TypeError('eventName must be a non-empty string');
    if (typeof handler !== 'function') throw new TypeError('handler must be a function');
    const key = eventName.trim();
    const handlers = this.listeners.get(key) || new Set();
    handlers.add(handler);
    this.listeners.set(key, handlers);
    return () => this.off(key, handler);
  }

  once(eventName, handler) {
    let unsubscribe = null;
    unsubscribe = this.on(eventName, (...args) => {
      unsubscribe?.();
      return handler(...args);
    });
    return unsubscribe;
  }

  off(eventName, handler) {
    const handlers = this.listeners.get(eventName);
    if (!handlers) return false;
    const deleted = handlers.delete(handler);
    if (!handlers.size) this.listeners.delete(eventName);
    return deleted;
  }

  emit(eventName, payload) {
    const handlers = [
      ...(this.listeners.get(eventName) || []),
      ...(this.listeners.get('*') || [])
    ];
    const errors = [];
    for (const handler of handlers) {
      try {
        handler(payload, eventName);
      } catch (error) {
        errors.push(error);
        this.onError?.(error, eventName);
      }
    }
    return { delivered: handlers.length, errors };
  }

  async emitAsync(eventName, payload) {
    const handlers = [
      ...(this.listeners.get(eventName) || []),
      ...(this.listeners.get('*') || [])
    ];
    const errors = [];
    for (const handler of handlers) {
      try {
        await handler(payload, eventName);
      } catch (error) {
        errors.push(error);
        this.onError?.(error, eventName);
      }
    }
    return { delivered: handlers.length, errors };
  }

  clear(eventName) {
    if (typeof eventName === 'string') return this.listeners.delete(eventName);
    this.listeners.clear();
    return true;
  }
}

module.exports = { EventBus };
