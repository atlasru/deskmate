# DeskMate Platform API v1

This directory contains the extensible core introduced for the DeskMate 3.2 development cycle. It is intentionally separated from the existing mascot renderer so the current UI and AI providers can keep working while new capabilities are added incrementally.

## Included in this foundation

- a versioned action registry with permissions and risk levels;
- an application event bus;
- local SQLite persistence powered by `sql.js`;
- scoped memory records with search, expiration and export primitives;
- persistent manual automations with sequential actions, cancellation and run logs;
- a declarative Plugin API v1 that does not execute arbitrary third-party JavaScript;
- local character, theme and personality package discovery;
- an offline Russian/English command parser for memory, timers and automations;
- a restricted Electron IPC surface exposed as `window.deskMateAPI.platform`.

## Data directories

The platform stores its files below Electron's `app.getPath('userData')` directory:

```text
deskmate-platform.sqlite
plugins/
packages/
  characters/
  themes/
  personalities/
```

## Declarative plugin example

Create a directory under `plugins/` and add `manifest.json`:

```json
{
  "id": "com.example.focus",
  "name": "Focus tools",
  "version": "1.0.0",
  "api_version": 1,
  "permissions": ["notifications"],
  "commands": [
    {
      "id": "focus-25",
      "title": "Focus for 25 minutes",
      "steps": [
        {
          "actionId": "timer.start",
          "input": {
            "durationMs": 1500000,
            "label": "Focus session"
          }
        }
      ]
    }
  ]
}
```

It becomes the action `plugin.com.example.focus.focus-25` after reload.

## Security model

Plugin API v1 is declarative. A plugin can compose registered DeskMate actions, but cannot run its own JavaScript. Every action declares a risk level and optional permissions. Actions marked `confirm` or `dangerous` are rejected until the caller explicitly confirms them.

Arbitrary code plugins, ZIP installation, signatures and a public catalog are intentionally deferred until a separate sandbox is available.
