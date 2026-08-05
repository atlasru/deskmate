'use strict';

const PACKAGE_TYPES = new Set(['character', 'theme', 'personality']);
const PACKAGE_ID_RE = /^[a-z0-9][a-z0-9._-]{2,95}$/;
const THEME_TOKEN_RE = /^--[a-z0-9-]{2,64}$/;

function validateAssetPath(value) {
  const assetPath = String(value || '').replace(/\\/g, '/');
  if (!assetPath || assetPath.startsWith('/') || assetPath.includes('../')) throw new Error(`Unsafe asset path: ${value}`);
  return assetPath;
}

function validatePackageManifest(raw, expectedType = null) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Package manifest must be an object');
  const type = String(raw.type || expectedType || '').trim().toLowerCase();
  if (!PACKAGE_TYPES.has(type)) throw new Error(`Unsupported package type: ${type}`);
  if (expectedType && type !== expectedType) throw new Error(`Expected ${expectedType} package`);
  const id = String(raw.id || '').trim().toLowerCase();
  if (!PACKAGE_ID_RE.test(id)) throw new Error('Invalid package id');
  const name = String(raw.name || '').trim().slice(0, 120);
  if (!name) throw new Error('Package name is required');
  const version = String(raw.version || '').trim();
  if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) throw new Error('Package version must use semantic versioning');

  const base = {
    manifestVersion: 1,
    type,
    id,
    name,
    version,
    author: String(raw.author || '').slice(0, 120),
    description: String(raw.description || '').slice(0, 1000),
    preview: raw.preview ? validateAssetPath(raw.preview) : null
  };

  if (type === 'character') {
    const states = {};
    for (const [state, asset] of Object.entries(raw.states || {})) {
      if (!/^[a-z][a-z0-9_-]{1,48}$/.test(state)) continue;
      states[state] = validateAssetPath(asset);
    }
    if (!states.idle) throw new Error('Character package must define states.idle');
    return { ...base, states, defaultScale: Math.min(3, Math.max(0.2, Number(raw.defaultScale) || 1)) };
  }

  if (type === 'theme') {
    const tokens = {};
    for (const [token, value] of Object.entries(raw.tokens || {})) {
      if (!THEME_TOKEN_RE.test(token)) throw new Error(`Invalid theme token: ${token}`);
      const safeValue = String(value).trim();
      if (!safeValue || safeValue.length > 160 || /[;{}<>]/.test(safeValue)) throw new Error(`Unsafe theme token value: ${token}`);
      tokens[token] = safeValue;
    }
    if (!Object.keys(tokens).length) throw new Error('Theme package must define tokens');
    return { ...base, tokens };
  }

  const systemPrompt = String(raw.systemPrompt || raw.system_prompt || '').trim();
  if (!systemPrompt || systemPrompt.length > 10_000) throw new Error('Personality package must contain a visible systemPrompt');
  const reactions = {};
  for (const [event, lines] of Object.entries(raw.reactions || {})) {
    if (!/^[a-z][a-z0-9._-]{1,64}$/.test(event)) continue;
    reactions[event] = (Array.isArray(lines) ? lines : []).map(String).map((line) => line.slice(0, 500)).slice(0, 30);
  }
  return { ...base, systemPrompt, reactions };
}

module.exports = { validatePackageManifest, PACKAGE_TYPES };
