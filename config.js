/**
 * DeskMate — единый конфигурационный файл.
 *
 * Здесь можно менять название приложения, имя маскота по умолчанию,
 * визуальные значения, модель Gemini, лимиты вложений и размеры панелей.
 * После изменений достаточно перезапустить приложение.
 */
(function exposeDeskMateConfig(root, factory) {
  const config = factory();

  if (typeof module === 'object' && module.exports) {
    module.exports = config;
  }

  if (root) {
    root.DESKMATE_CONFIG = config;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createDeskMateConfig() {
  const config = {
    app: {
      name: 'DeskMate',
      appId: 'com.deskmate.app'
    },

    mascot: {
      defaultName: 'DeskMate',
      // Значения из старых версий, которые автоматически заменятся на defaultName.
      legacyDefaultNames: ['Бздунчик'],
      migrateLegacyDefaultNames: true,
      defaultColor: '#3f9af2',
      defaultSize: 85,
      minSize: 60,
      maxSize: 150,
      defaultStyle: 'classic',
      styles: ['classic', 'pixel', 'neon', 'clay', 'mono']
    },

    assistant: {
      defaultModel: 'gemini-flash-latest',
      modelAliases: ['gemini-flash-lite-latest', 'gemini-flash-latest'],
      defaultTemperature: 0.7,
      defaultAnswerStyle: 'balanced',
      answerTokenLimits: {
        brief: 900,
        balanced: 2048,
        detailed: 4096
      },
      requestTimeoutMs: 90000,
      quickReply: {
        timeoutMs: 45000,
        maxOutputTokens: 180,
        maxBubbleCharacters: 520
      }
    },

    files: {
      maxAttachments: 5,
      maxFileBytes: 10 * 1024 * 1024,
      maxTotalBytes: 20 * 1024 * 1024,
      maxTextCharacters: 300000
    },

    panels: {
      chat: {
        width: 390,
        height: 560,
        minWidth: 330,
        minHeight: 400
      },
      settings: {
        width: 430,
        height: 620,
        minWidth: 360,
        minHeight: 480
      }
    },

    backup: {
      format: 'deskmate-backup',
      version: 3,
      filePrefix: 'deskmate-backup',
      maxBytes: 10 * 1024 * 1024,
      maxSavedSessions: 50
    }
  };

  function deepFreeze(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
    return value;
  }

  return deepFreeze(config);
});
