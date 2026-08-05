'use strict';

const UNIT_TO_MS = {
  'сек': 1000,
  'секунда': 1000,
  'секунды': 1000,
  'секунд': 1000,
  'минута': 60_000,
  'минуты': 60_000,
  'минут': 60_000,
  'час': 3_600_000,
  'часа': 3_600_000,
  'часов': 3_600_000,
  'second': 1000,
  'seconds': 1000,
  'minute': 60_000,
  'minutes': 60_000,
  'hour': 3_600_000,
  'hours': 3_600_000
};

function noMatch(text) {
  return { matched: false, text, confidence: 0, actionId: null, input: null };
}

function parseOfflineCommand(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return noMatch(text);

  let match = text.match(/^(?:запомни|запиши в память)(?:,?\s+что)?\s+(.+)$/i);
  if (match) {
    return {
      matched: true,
      text,
      confidence: 0.98,
      actionId: 'memory.remember',
      input: { content: match[1].trim(), type: 'fact', scope: 'global', source: 'offline-command' }
    };
  }

  match = text.match(/^(?:remember|save to memory)(?:\s+that)?\s+(.+)$/i);
  if (match) {
    return {
      matched: true,
      text,
      confidence: 0.98,
      actionId: 'memory.remember',
      input: { content: match[1].trim(), type: 'fact', scope: 'global', source: 'offline-command' }
    };
  }

  match = text.match(/^(?:поставь|запусти|установи)?\s*(?:таймер)\s+(?:на\s+)?(\d{1,4})\s*(сек|секунд[аы]?|минут[аы]?|час(?:а|ов)?)$/i);
  if (!match) match = text.match(/^(?:set|start)?\s*(?:a\s+)?timer\s+(?:for\s+)?(\d{1,4})\s*(seconds?|minutes?|hours?)$/i);
  if (match) {
    const unit = match[2].toLowerCase();
    const durationMs = Number(match[1]) * (UNIT_TO_MS[unit] || 1000);
    if (durationMs > 0 && durationMs <= 7 * 24 * 60 * 60 * 1000) {
      return {
        matched: true,
        text,
        confidence: 0.99,
        actionId: 'timer.start',
        input: { durationMs, label: 'Таймер DeskMate' }
      };
    }
  }

  match = text.match(/^(?:запусти|выполни)\s+(?:сценарий|автоматизацию)\s+(.+)$/i);
  if (!match) match = text.match(/^(?:run|start)\s+(?:automation|scenario)\s+(.+)$/i);
  if (match) {
    return {
      matched: true,
      text,
      confidence: 0.96,
      actionId: 'automation.run-by-name',
      input: { name: match[1].trim() }
    };
  }

  match = text.match(/^(?:что ты помнишь(?:\s+о)?|найди в памяти)\s*(.*)$/i);
  if (!match) match = text.match(/^(?:search memory for|what do you remember about)\s+(.+)$/i);
  if (match) {
    return {
      matched: true,
      text,
      confidence: 0.9,
      actionId: 'memory.search',
      input: { query: (match[1] || '').trim(), limit: 20 }
    };
  }

  match = text.match(/^(?:открой|перейди на)\s+(https?:\/\/\S+)$/i);
  if (!match) match = text.match(/^open\s+(https?:\/\/\S+)$/i);
  if (match) {
    return {
      matched: true,
      text,
      confidence: 0.95,
      actionId: 'url.open',
      input: { url: match[1] }
    };
  }

  return noMatch(text);
}

module.exports = { parseOfflineCommand };
