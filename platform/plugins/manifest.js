'use strict';

const PLUGIN_ID_RE = /^[a-z0-9][a-z0-9._-]{2,95}$/;
const COMMAND_ID_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const ALLOWED_PERMISSIONS = new Set([
  'network',
  'notifications',
  'clipboard.read',
  'clipboard.write',
  'filesystem.read',
  'filesystem.write',
  'process.launch',
  'system.shutdown',
  'screen.capture',
  'memory.read',
  'memory.write'
]);

function validatePluginManifest(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Plugin manifest must be an object');
  const id = String(raw.id || '').trim().toLowerCase();
  if (!PLUGIN_ID_RE.test(id)) throw new Error('Invalid plugin id');
  const name = String(raw.name || '').trim().slice(0, 120);
  if (!name) throw new Error('Plugin name is required');
  const version = String(raw.version || '').trim();
  if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) throw new Error('Plugin version must use semantic versioning');
  const apiVersion = Number(raw.api_version ?? raw.apiVersion ?? 1);
  if (apiVersion !== 1) throw new Error(`Unsupported Plugin API version: ${apiVersion}`);

  const permissions = [...new Set(Array.isArray(raw.permissions) ? raw.permissions.map(String) : [])];
  const unknownPermissions = permissions.filter((permission) => !ALLOWED_PERMISSIONS.has(permission));
  if (unknownPermissions.length) throw new Error(`Unknown permissions: ${unknownPermissions.join(', ')}`);

  const commands = Array.isArray(raw.commands) ? raw.commands.map((command) => {
    if (!command || typeof command !== 'object') throw new Error('Plugin command must be an object');
    const commandId = String(command.id || '').trim().toLowerCase();
    if (!COMMAND_ID_RE.test(commandId)) throw new Error(`Invalid command id: ${command.id}`);
    const title = String(command.title || commandId).trim().slice(0, 120);
    const steps = Array.isArray(command.steps) ? command.steps : [];
    if (!steps.length) throw new Error(`Plugin command ${commandId} must contain declarative steps`);
    if (steps.length > 50) throw new Error(`Plugin command ${commandId} contains too many steps`);
    return {
      id: commandId,
      title,
      description: String(command.description || '').slice(0, 600),
      risk: ['safe', 'confirm', 'dangerous'].includes(command.risk) ? command.risk : 'safe',
      steps
    };
  }) : [];

  return {
    manifestVersion: 1,
    id,
    name,
    version,
    apiVersion,
    author: String(raw.author || '').slice(0, 120),
    description: String(raw.description || '').slice(0, 1000),
    permissions,
    commands
  };
}

module.exports = { validatePluginManifest, PLUGIN_ID_RE, COMMAND_ID_RE, ALLOWED_PERMISSIONS };
