(function exposeDeskMateProviders(root) {
  'use strict';

  const CONFIG = root.DESKMATE_CONFIG || {};
  const APP_NAME = CONFIG.app?.name || 'DeskMate';
  const SITE_URL = CONFIG.app?.siteUrl || 'https://atlasru.github.io/deskmate/';
  const PROVIDERS = CONFIG.assistant?.providers || {};

  class AIProviderError extends Error {
    constructor(message, options = {}) {
      super(message || 'Неизвестная ошибка AI-провайдера');
      this.name = 'AIProviderError';
      this.status = Number(options.status) || 0;
      this.code = options.code || '';
      this.provider = options.provider || '';
      this.retryAfter = options.retryAfter || '';
      this.details = options.details || null;
    }
  }

  function normalizeBaseUrl(raw, fallback = '') {
    const value = String(raw || fallback || '').trim().replace(/\/+$/, '');
    if (!value) return '';
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) return '';
      return url.toString().replace(/\/+$/, '');
    } catch (_) {
      return '';
    }
  }

  function endpoint(baseUrl, path) {
    return normalizeBaseUrl(baseUrl) + '/' + String(path || '').replace(/^\/+/, '');
  }

  function randomRequestId() {
    if (root.crypto?.randomUUID) return root.crypto.randomUUID();
    return `ai-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  async function transport(url, options = {}) {
    const requestId = randomRequestId();
    const signal = options.signal;
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

    const payload = {
      requestId,
      url,
      method: options.method || 'GET',
      headers: options.headers || {},
      body: typeof options.body === 'string' ? options.body : undefined,
      timeoutMs: options.timeoutMs || 90000
    };

    if (root.deskMateAPI?.aiRequest) {
      const abortHandler = () => root.deskMateAPI.cancelAIRequest?.(requestId);
      signal?.addEventListener('abort', abortHandler, { once: true });
      try {
        const response = await root.deskMateAPI.aiRequest(payload);
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        return response;
      } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError' || /aborted/i.test(error?.message || '')) {
          throw new DOMException('Aborted', 'AbortError');
        }
        throw error;
      } finally {
        signal?.removeEventListener('abort', abortHandler);
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), payload.timeoutMs);
    const abortHandler = () => controller.abort();
    signal?.addEventListener('abort', abortHandler, { once: true });
    try {
      const response = await fetch(url, {
        method: payload.method,
        headers: payload.headers,
        body: payload.body,
        signal: controller.signal
      });
      return {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        body: await response.text()
      };
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', abortHandler);
    }
  }

  function parseJsonResponse(response, providerId) {
    let data = null;
    try {
      data = response.body ? JSON.parse(response.body) : {};
    } catch (_) {
      data = null;
    }

    if (!response.ok) {
      const rawMessage = data?.error?.message || data?.message || response.statusText || `HTTP ${response.status}`;
      const retryAfter = response.headers?.['retry-after'] || response.headers?.['Retry-After'] || '';
      const code = data?.error?.code || data?.error?.metadata?.error_type || data?.code || '';
      throw new AIProviderError(String(rawMessage), {
        status: response.status,
        code,
        provider: providerId,
        retryAfter,
        details: data
      });
    }

    if (!data || typeof data !== 'object') {
      throw new AIProviderError('Провайдер вернул ответ в неизвестном формате', {
        status: response.status,
        provider: providerId,
        details: response.body
      });
    }
    return data;
  }

  function providerDefinition(providerId) {
    return PROVIDERS[providerId] || null;
  }

  function providerLabel(providerId) {
    return providerDefinition(providerId)?.label || providerId;
  }

  function requiresKey(providerId) {
    return providerDefinition(providerId)?.requiresKey !== false;
  }

  function resolveYandexModel(state) {
    const raw = String(state.model || '').trim();
    if (!raw) return '';
    if (/^(gpt|ds):\/\//i.test(raw)) return raw;
    const folderId = String(state.folderId || '').trim();
    return folderId ? `gpt://${folderId}/${raw.replace(/^\/+/, '')}` : raw;
  }

  function resolvedModel(providerId, state) {
    if (providerId === 'yandex') return resolveYandexModel(state);
    return String(state.model || '').trim();
  }

  function authHeaders(providerId, state) {
    const key = String(state.apiKey || '').trim();
    if (providerId === 'yandex') {
      return key ? { Authorization: `Api-Key ${key}` } : {};
    }
    if (providerId === 'ollama') return {};
    return key ? { Authorization: `Bearer ${key}` } : {};
  }

  function extractPartsText(parts) {
    return (Array.isArray(parts) ? parts : [])
      .map(part => typeof part?.text === 'string' ? part.text : '')
      .filter(Boolean)
      .join('\n');
  }

  function isPersonaPair(history) {
    return history.length >= 2 && history[0]?.role === 'user' && history[1]?.role === 'model';
  }

  function openAIContent(parts, providerId) {
    const content = [];
    for (const part of Array.isArray(parts) ? parts : []) {
      if (typeof part?.text === 'string' && part.text) {
        content.push({ type: 'text', text: part.text });
        continue;
      }
      const inline = part?.inline_data;
      if (!inline?.data || !inline?.mime_type) continue;
      const dataUrl = `data:${inline.mime_type};base64,${inline.data}`;
      if (inline.mime_type === 'application/pdf') {
        if (providerId === 'openrouter' || providerId === 'custom') {
          content.push({
            type: 'file',
            file: {
              filename: 'document.pdf',
              file_data: dataUrl
            }
          });
        } else {
          content.push({
            type: 'text',
            text: '[Приложен PDF. Этот провайдер может не поддерживать передачу PDF напрямую. При ошибке выберите OpenRouter или Gemini.]'
          });
        }
      } else if (inline.mime_type.startsWith('image/')) {
        content.push({ type: 'image_url', image_url: { url: dataUrl } });
      }
    }
    if (!content.length) return '';
    if (content.length === 1 && content[0].type === 'text') return content[0].text;
    return content;
  }

  function toOpenAIMessages(history, providerId) {
    const source = Array.isArray(history) ? history : [];
    const messages = [];
    let start = 0;
    if (isPersonaPair(source)) {
      const systemText = extractPartsText(source[0].parts);
      if (systemText) messages.push({ role: 'system', content: systemText });
      start = 2;
    }
    for (let i = start; i < source.length; i += 1) {
      const item = source[i];
      const role = item?.role === 'model' ? 'assistant' : item?.role === 'user' ? 'user' : 'system';
      const content = openAIContent(item?.parts, providerId);
      if (content && (typeof content === 'string' || content.length)) messages.push({ role, content });
    }
    return messages;
  }

  function extractOpenAIText(data) {
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === 'string') return content.trim();
    if (Array.isArray(content)) {
      return content.map(item => item?.text || item?.content || '').filter(Boolean).join('').trim();
    }
    if (typeof data?.output_text === 'string') return data.output_text.trim();
    return '';
  }

  function extractGeminiText(data) {
    return (data?.candidates?.[0]?.content?.parts || [])
      .map(part => part?.text || '')
      .join('')
      .trim();
  }

  async function completeGemini(state, request) {
    const key = String(state.apiKey || '').trim();
    const model = resolvedModel('gemini', state);
    const response = await transport(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: request.history,
          generationConfig: {
            temperature: request.temperature,
            maxOutputTokens: request.maxTokens
          }
        }),
        signal: request.signal,
        timeoutMs: request.timeoutMs
      }
    );
    const data = parseJsonResponse(response, 'gemini');
    return {
      text: extractGeminiText(data) || '(пустой ответ)',
      model,
      provider: 'gemini',
      raw: data
    };
  }

  async function completeOpenAI(providerId, state, request) {
    const definition = providerDefinition(providerId) || {};
    const baseUrl = normalizeBaseUrl(state.baseUrl, definition.baseUrl);
    const model = resolvedModel(providerId, state);
    const headers = {
      'Content-Type': 'application/json',
      ...authHeaders(providerId, state)
    };
    if (providerId === 'openrouter') {
      headers['HTTP-Referer'] = SITE_URL;
      headers['X-OpenRouter-Title'] = APP_NAME;
    }

    const body = {
      model,
      messages: toOpenAIMessages(request.history, providerId),
      temperature: request.temperature,
      max_tokens: request.maxTokens,
      stream: false
    };
    if (providerId === 'openrouter' && request.history?.some(item => item?.parts?.some(part => part?.inline_data?.mime_type === 'application/pdf'))) {
      body.plugins = [{ id: 'file-parser', pdf: { engine: 'cloudflare-ai' } }];
    }

    const response = await transport(endpoint(baseUrl, 'chat/completions'), {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: request.signal,
      timeoutMs: request.timeoutMs
    });
    const data = parseJsonResponse(response, providerId);
    return {
      text: extractOpenAIText(data) || '(пустой ответ)',
      model: data.model || model,
      provider: providerId,
      raw: data
    };
  }

  async function complete(providerId, state, request) {
    if (!providerDefinition(providerId)) {
      throw new AIProviderError('Неизвестный AI-провайдер', { provider: providerId });
    }
    if (requiresKey(providerId) && !String(state.apiKey || '').trim()) {
      throw new AIProviderError(`Введите API-ключ для ${providerLabel(providerId)}`, { provider: providerId, code: 'missing_key' });
    }
    if (!resolvedModel(providerId, state)) {
      throw new AIProviderError('Укажите модель', { provider: providerId, code: 'missing_model' });
    }
    if (providerId !== 'gemini' && !normalizeBaseUrl(state.baseUrl, providerDefinition(providerId)?.baseUrl)) {
      throw new AIProviderError('Укажите корректный адрес API', { provider: providerId, code: 'invalid_base_url' });
    }
    return providerId === 'gemini'
      ? completeGemini(state, request)
      : completeOpenAI(providerId, state, request);
  }

  function modelItem(id, name = '', extra = {}) {
    return { id: String(id || ''), name: String(name || id || ''), ...extra };
  }

  async function listGeminiModels(state, options = {}) {
    const key = String(state.apiKey || '').trim();
    const response = await transport(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(key)}`,
      { signal: options.signal, timeoutMs: options.timeoutMs || 30000 }
    );
    const data = parseJsonResponse(response, 'gemini');
    return (data.models || [])
      .filter(model => (model.supportedGenerationMethods || []).includes('generateContent'))
      .map(model => modelItem(model.name.replace(/^models\//, ''), model.displayName || model.name.replace(/^models\//, ''), {
        contextLength: model.inputTokenLimit || 0
      }))
      .filter(model => !/embed|imagen|image|tts|audio|veo|learnlm|aqa/i.test(model.id))
      .sort((a, b) => {
        const af = /flash/i.test(a.id) ? 0 : 1;
        const bf = /flash/i.test(b.id) ? 0 : 1;
        return af - bf || b.id.localeCompare(a.id);
      });
  }

  async function listOpenRouterModels(state, options = {}) {
    const headers = { ...authHeaders('openrouter', state) };
    const response = await transport('https://openrouter.ai/api/v1/models?limit=500', {
      headers,
      signal: options.signal,
      timeoutMs: options.timeoutMs || 30000
    });
    const data = parseJsonResponse(response, 'openrouter');
    const freeOnly = options.freeOnly !== false;
    const models = (data.data || []).map(model => {
      const promptPrice = Number(model.pricing?.prompt ?? NaN);
      const completionPrice = Number(model.pricing?.completion ?? NaN);
      const requestPrice = Number(model.pricing?.request ?? 0);
      const zeroTokenPrice = Number.isFinite(promptPrice) && Number.isFinite(completionPrice)
        && promptPrice === 0 && completionPrice === 0 && requestPrice === 0;
      const isFree = /:free$/i.test(model.id) || zeroTokenPrice;
      return modelItem(model.id, model.name || model.id, {
        isFree,
        contextLength: model.context_length || 0,
        inputModalities: model.architecture?.input_modalities || [],
        outputModalities: model.architecture?.output_modalities || []
      });
    }).filter(model => {
      const outputs = model.outputModalities || [];
      const supportsText = !outputs.length || outputs.includes('text');
      return supportsText && (!freeOnly || model.isFree);
    });

    models.sort((a, b) => {
      const aq = /qwen|deepseek|gemma|llama/i.test(a.id) ? 0 : 1;
      const bq = /qwen|deepseek|gemma|llama/i.test(b.id) ? 0 : 1;
      return aq - bq || a.name.localeCompare(b.name, 'ru');
    });
    models.unshift(modelItem('openrouter/free', 'Автовыбор бесплатной модели', { isFree: true }));
    return models.filter((model, index, array) => array.findIndex(item => item.id === model.id) === index);
  }

  async function listOpenAIModels(providerId, state, options = {}) {
    const definition = providerDefinition(providerId) || {};
    const baseUrl = normalizeBaseUrl(state.baseUrl, definition.baseUrl);
    const response = await transport(endpoint(baseUrl, 'models'), {
      headers: authHeaders(providerId, state),
      signal: options.signal,
      timeoutMs: options.timeoutMs || 20000
    });
    const data = parseJsonResponse(response, providerId);
    return (data.data || data.models || [])
      .map(model => modelItem(model.id || model.name, model.name || model.id))
      .filter(model => model.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }

  function yandexSuggestions(state) {
    const configured = providerDefinition('yandex')?.modelSuggestions || [
      'aliceai-llm/latest',
      'aliceai-llm-flash/latest',
      'yandexgpt/latest',
      'yandexgpt-lite/latest',
      'deepseek-v4-flash/latest'
    ];
    return configured.map(id => modelItem(id, id));
  }

  async function listModels(providerId, state, options = {}) {
    if (providerId === 'openrouter') return listOpenRouterModels(state, options);
    if (providerId === 'gemini') return listGeminiModels(state, options);
    if (providerId === 'yandex') return yandexSuggestions(state);
    if (providerId === 'ollama' || providerId === 'custom') return listOpenAIModels(providerId, state, options);
    return [];
  }

  async function testConnection(providerId, state, options = {}) {
    if (requiresKey(providerId) && !String(state.apiKey || '').trim()) {
      throw new AIProviderError(`Введите API-ключ для ${providerLabel(providerId)}`, { provider: providerId, code: 'missing_key' });
    }
    if (providerId === 'openrouter') {
      const keyResponse = await transport('https://openrouter.ai/api/v1/key', {
        headers: authHeaders('openrouter', state),
        signal: options.signal,
        timeoutMs: options.timeoutMs || 30000
      });
      const keyData = parseJsonResponse(keyResponse, 'openrouter')?.data || {};
      const models = await listModels(providerId, state, options);
      const tier = keyData.is_free_tier ? 'бесплатный аккаунт' : 'аккаунт подтверждён';
      return { ok: true, message: `${tier} · моделей: ${models.length}`, models, account: keyData };
    }
    if (providerId === 'gemini') {
      // Проверяем не только доступ к каталогу, а реальную генерацию выбранной моделью.
      // Так кнопка подтверждает одновременно валидность ключа и работоспособность модели.
      const result = await complete('gemini', state, {
        history: [{ role: 'user', parts: [{ text: 'Ответь только словом OK' }] }],
        temperature: 0,
        maxTokens: 8,
        timeoutMs: options.timeoutMs || 20000,
        signal: options.signal
      });
      return {
        ok: true,
        message: `Ключ и модель работают · ${result.model}`,
        models: []
      };
    }
    if (providerId === 'ollama') {
      const models = await listModels(providerId, state, options);
      return { ok: true, message: models.length ? `Ollama отвечает · моделей: ${models.length}` : 'Ollama отвечает', models };
    }
    if (providerId === 'custom') {
      try {
        const models = await listModels(providerId, state, options);
        return { ok: true, message: models.length ? `Доступно моделей: ${models.length}` : 'API отвечает', models };
      } catch (error) {
        if (!resolvedModel(providerId, state)) throw error;
      }
    }

    const result = await complete(providerId, state, {
      history: [{ role: 'user', parts: [{ text: 'Ответь одним словом: OK' }] }],
      temperature: 0,
      maxTokens: 4,
      timeoutMs: options.timeoutMs || 30000,
      signal: options.signal
    });
    return { ok: true, message: `Подключение установлено · ${result.model}`, models: [] };
  }

  root.DESKMATE_AI = Object.freeze({
    AIProviderError,
    providerDefinition,
    providerLabel,
    requiresKey,
    resolvedModel,
    normalizeBaseUrl,
    complete,
    listModels,
    testConnection
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
