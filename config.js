/**
 * DeskMate — единый конфигурационный файл.
 *
 * Здесь можно менять название приложения, имя маскота по умолчанию,
 * визуальные значения, AI-провайдеры, лимиты вложений и размеры панелей.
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
      appId: 'com.deskmate.app',
      siteUrl: 'https://atlasru.github.io/deskmate/',
      repositoryUrl: 'https://github.com/atlasru/deskmate'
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
      defaultProvider: 'openrouter',
      providers: {
        openrouter: {
          label: 'OpenRouter',
          description: 'Единый API для бесплатных и платных моделей DeepSeek, Qwen, Llama, Gemma и других.',
          baseUrl: 'https://openrouter.ai/api/v1',
          defaultModel: 'openrouter/free',
          requiresKey: true,
          keyPlaceholder: 'sk-or-v1-...',
          keyUrl: 'https://openrouter.ai/settings/keys'
        },
        gemini: {
          label: 'Google Gemini',
          description: 'Прямая интеграция с Google AI Studio. Может быть недоступна в отдельных регионах.',
          defaultModel: 'gemini-flash-latest',
          modelSuggestions: ['gemini-flash-latest', 'gemini-flash-lite-latest'],
          requiresKey: true,
          keyPlaceholder: 'AIza...',
          keyUrl: 'https://aistudio.google.com/app/apikey'
        },
        yandex: {
          label: 'Yandex AI Studio',
          description: 'Модели Alice AI LLM и YandexGPT через OpenAI-совместимый API.',
          baseUrl: 'https://ai.api.cloud.yandex.net/v1',
          defaultModel: 'aliceai-llm/latest',
          modelSuggestions: ['aliceai-llm/latest', 'aliceai-llm-flash/latest', 'yandexgpt/latest', 'yandexgpt-lite/latest', 'deepseek-v4-flash/latest'],
          requiresKey: true,
          keyPlaceholder: 'AQVN...',
          keyUrl: 'https://aistudio.yandex.ru/'
        },
        ollama: {
          label: 'Ollama — локально',
          description: 'Бесплатные локальные модели без отправки переписки в облако.',
          baseUrl: 'http://localhost:11434/v1',
          defaultModel: 'qwen3:8b',
          requiresKey: false,
          keyPlaceholder: 'Не требуется',
          keyUrl: 'https://ollama.com/download'
        },
        custom: {
          label: 'Свой OpenAI-совместимый API',
          description: 'LM Studio, LocalAI, LiteLLM, корпоративный gateway или другой совместимый сервер.',
          baseUrl: 'http://localhost:1234/v1',
          defaultModel: '',
          requiresKey: false,
          keyPlaceholder: 'Необязательно',
          keyUrl: ''
        }
      },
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
      version: 4,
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
