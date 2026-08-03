(() => {
  const CONFIG = window.DESKMATE_CONFIG || {
    app: { name: 'DeskMate' },
    mascot: {
      defaultName: 'DeskMate', legacyDefaultNames: [], migrateLegacyDefaultNames: false,
      defaultColor: '#3f9af2', defaultSize: 85, minSize: 60, maxSize: 150,
      defaultStyle: 'classic', styles: ['classic','pixel','neon','clay','mono']
    },
    assistant: {
      defaultProvider: 'openrouter',
      providers: {
        openrouter:{label:'OpenRouter',baseUrl:'https://openrouter.ai/api/v1',defaultModel:'openrouter/free',requiresKey:true,keyPlaceholder:'sk-or-v1-...'},
        gemini:{label:'Google Gemini',defaultModel:'gemini-flash-latest',requiresKey:true,keyPlaceholder:'AIza...'},
        yandex:{label:'Yandex AI Studio',baseUrl:'https://ai.api.cloud.yandex.net/v1',defaultModel:'aliceai-llm/latest',requiresKey:true,keyPlaceholder:'AQVN...'},
        ollama:{label:'Ollama — локально',baseUrl:'http://localhost:11434/v1',defaultModel:'qwen3:8b',requiresKey:false,keyPlaceholder:'Не требуется'},
        custom:{label:'Свой OpenAI-совместимый API',baseUrl:'http://localhost:1234/v1',defaultModel:'',requiresKey:false,keyPlaceholder:'Необязательно'}
      },
      defaultTemperature: 0.7, defaultAnswerStyle: 'balanced',
      answerTokenLimits: { brief: 900, balanced: 2048, detailed: 4096 },
      requestTimeoutMs: 90000, quickReply: { timeoutMs: 45000, maxOutputTokens: 180, maxBubbleCharacters: 520 }
    },
    files: { maxAttachments: 5, maxFileBytes: 10*1024*1024, maxTotalBytes: 20*1024*1024, maxTextCharacters: 300000 },
    panels: {
      chat: { width:390, height:560, minWidth:330, minHeight:400 },
      settings: { width:430, height:620, minWidth:360, minHeight:480 }
    },
    backup: { format:'deskmate-backup', version:4, filePrefix:'deskmate-backup', maxSavedSessions:50 }
  };
  const APP_NAME = CONFIG.app.name;
  const MASCOT_CONFIG = CONFIG.mascot;
  const ASSISTANT_CONFIG = CONFIG.assistant;
  const FILE_CONFIG = CONFIG.files;
  const PANEL_CONFIG = CONFIG.panels;
  const BACKUP_CONFIG = CONFIG.backup;
  const AI = window.DESKMATE_AI;
  if (!AI) throw new Error('Не загружен providers.js');

  // ---------- безопасный Electron-мост ----------
  const electronAPI = window.deskMateAPI || window.mascotAPI || null;
  const isElectron = Boolean(electronAPI);
  if (!isElectron) document.body.classList.add('browser');

  function pushState(){
    if (!electronAPI) return;
    electronAPI.updateState({ hidden, splatOnUp, musicDetect, chatOpen, petName });
  }

  let lastIgnore = null;
  function setIgnore(v){
    if (!electronAPI || v === lastIgnore) return;
    lastIgnore = v;
    electronAPI.setIgnoreMouse(v);
  }

  const scene  = document.getElementById('scene');
  const wrap   = document.getElementById('wrap');
  const blob   = document.getElementById('blob');
  const head   = document.getElementById('body');
  const puddle = document.getElementById('puddle');
  const eyes   = document.getElementById('eyes');
  const shadow = document.getElementById('shadow');
  const hint   = document.getElementById('bubbleHint');
  const ctx    = document.getElementById('ctx');
  const ward   = document.getElementById('ward');
  const glassesEl = document.getElementById('glasses');
  const hatEl     = document.getElementById('hat');
  const clothesEl = document.getElementById('clothes');

  const chat     = document.getElementById('chat');
  const msgsEl   = document.getElementById('msgs');
  const inp      = document.getElementById('inp');
  const sendBtn  = document.getElementById('send');
  const keyPane  = document.getElementById('keyPane');
  const keyInp   = document.getElementById('keyInp');
  const modelSel = document.getElementById('modelSel');
  const providerSel = document.getElementById('providerSel');
  const providerDescription = document.getElementById('providerDescription');
  const providerBaseUrlRow = document.getElementById('providerBaseUrlRow');
  const providerBaseUrlInp = document.getElementById('providerBaseUrlInp');
  const yandexFolderRow = document.getElementById('yandexFolderRow');
  const yandexFolderInp = document.getElementById('yandexFolderInp');
  const providerKeyRow = document.getElementById('providerKeyRow');
  const providerKeyLabel = document.getElementById('providerKeyLabel');
  const providerKeyLink = document.getElementById('providerKeyLink');
  const openrouterFreeRow = document.getElementById('openrouterFreeRow');
  const openrouterFreeToggle = document.getElementById('openrouterFreeToggle');
  const modelIdInp = document.getElementById('modelIdInp');
  const modelSuggestions = document.getElementById('modelSuggestions');
  const modelsRefresh = document.getElementById('modelsRefresh');
  const modelHelp = document.getElementById('modelHelp');
  const apiStatus = document.getElementById('apiStatus');
  const nameInp = document.getElementById('nameInp');
  const sizeRange = document.getElementById('sizeRange');
  const sizeValue = document.getElementById('sizeValue');
  const colorInp = document.getElementById('colorInp');
  const sessionNameInput = document.getElementById('sessionNameInput');
  const savedSessionsList = document.getElementById('savedSessionsList');
  const saveSessionBtn = document.getElementById('saveSessionBtn');
  const toastEl = document.getElementById('toast');
  const connectionStatus = document.getElementById('connectionStatus');
  const btnNewChat = document.getElementById('btnNewChat');
  const themeSel = document.getElementById('themeSel');
  const uiScaleRange = document.getElementById('uiScaleRange');
  const uiScaleValue = document.getElementById('uiScaleValue');
  const reduceMotionToggle = document.getElementById('reduceMotionToggle');
  const temperatureRange = document.getElementById('temperatureRange');
  const temperatureValue = document.getElementById('temperatureValue');
  const answerStyleSel = document.getElementById('answerStyleSel');
  const apiToggle = document.getElementById('apiToggle');
  const apiTest = document.getElementById('apiTest');
  const newChatSettingsBtn = document.getElementById('newChatSettingsBtn');
  const exportDataBtn = document.getElementById('exportDataBtn');
  const importDataBtn = document.getElementById('importDataBtn');
  const musicToggle = document.getElementById('musicToggle');
  const splatToggle = document.getElementById('splatToggle');
  const alwaysOnTopToggle = document.getElementById('alwaysOnTopToggle');
  const startupToggle = document.getElementById('startupToggle');
  const resetDataBtn = document.getElementById('resetDataBtn');
  const ambientToggle = document.getElementById('ambientToggle');
  const ambientFrequencySel = document.getElementById('ambientFrequencySel');
  const resetPanelSizeBtn = document.getElementById('resetPanelSizeBtn');
  const quickAsk = document.getElementById('quickAsk');
  const quickInp = document.getElementById('quickInp');
  const quickSend = document.getElementById('quickSend');
  const quickClose = document.getElementById('quickClose');
  const petSpeech = document.getElementById('petSpeech');
  const petSpeechText = document.getElementById('petSpeechText');
  const petSpeechClose = document.getElementById('petSpeechClose');
  const petSpeechOpenChat = document.getElementById('petSpeechOpenChat');
  const fileInput = document.getElementById('fileInput');
  const btnAttach = document.getElementById('btnAttach');
  const attachmentChips = document.getElementById('attachmentChips');
  const chatResize = document.getElementById('chatResize');

  const systemReduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = systemReduceMotion.matches || localStorage.getItem('reduce_motion') === '1';
  const PET_NAME_KEY = 'pet_name';
  const PET_SIZE_KEY = 'pet_size';
  const PET_COLOR_KEY = 'pet_color';
  const DEFAULT_PET_NAME = MASCOT_CONFIG.defaultName;
  const DEFAULT_PET_COLOR = MASCOT_CONFIG.defaultColor;
  const S = 0.42;
  let R = Number(localStorage.getItem(PET_SIZE_KEY)) || MASCOT_CONFIG.defaultSize;
  let HIT = R * S;

  let home = {x: innerWidth - 110, y: innerHeight - 100};
  let pos  = {x: home.x, y: home.y};
  let vel  = {x: 0, y: 0};

  let mouse = {x: home.x - 120, y: home.y - 150};
  let lastMouseMove = performance.now();
  let lastDeviceActivity = lastMouseMove;

  let dragging = false;
  let dragOffset = {x:0, y:0};
  let pvel = {x:0, y:0};      // скорость курсора (для броска)
  let lastPtrT = 0;
  let pressStart = 0, pressPos = {x:0,y:0}, pressed = false;
  let grabbedAt = {x:0, y:0};

  let smVel = {x:0, y:0};
  let eyeLag = {x:0, y:0};
  let breathe = 0;
  let spin = 0, spinTarget = 0;

  let sxSm = 1, sySm = 1;
  let pressSm = 0, hoverSm = 0;
  let meltSm = 0;
  let limpSm = 0;

  let mode = 'spring';
  let freeStart = 0;
  let splatStart = 0;
  let ceilingY = null;

  let lastVX = 0, flips = 0, flipDecay = 0;
  let limpUntil = 0, dogShakeUntil = 0;

  let eyeState = '';
  let eyeStateUntil = 0;
  let blinking = false;

  let idleLook = {x:0, y:0};
  let nextIdleLook = 0;

  let sleeping = false;
  let nextZzz = 0;

  let petFlips = 0, petLastDir = 0, petWindow = 0, petCooldown = 0;

  let chatOpen = false;

  let hidden = false;
  let hiddenAt = {x:0, y:0};
  let hideSm = 0;


  const now = () => performance.now();
  const THEME_KEY = 'ui_theme';
  const UI_SCALE_KEY = 'ui_scale';
  const TEMPERATURE_KEY = 'ai_temperature';
  const LEGACY_TEMPERATURE_KEY = 'gemini_temperature';
  const ANSWER_STYLE_KEY = 'answer_style';
  const PET_STYLE_KEY = 'pet_style';
  const AMBIENT_KEY = 'ambient_enabled';
  const AMBIENT_FREQUENCY_KEY = 'ambient_frequency';
  const CHAT_SIZE_KEY = 'chat_panel_size';
  const SETTINGS_SIZE_KEY = 'settings_panel_size';
  const darkScheme = matchMedia('(prefers-color-scheme: dark)');
  let themePreference = localStorage.getItem(THEME_KEY) || 'system';
  let uiScale = Math.min(1.2, Math.max(0.85, Number(localStorage.getItem(UI_SCALE_KEY)) || 1));
  const storedTemperature = localStorage.getItem(TEMPERATURE_KEY) ?? localStorage.getItem(LEGACY_TEMPERATURE_KEY);
  let temperature = Math.min(1, Math.max(0, Number(storedTemperature) || ASSISTANT_CONFIG.defaultTemperature));
  if (localStorage.getItem(TEMPERATURE_KEY) === null && localStorage.getItem(LEGACY_TEMPERATURE_KEY) !== null) {
    localStorage.setItem(TEMPERATURE_KEY, String(temperature));
    localStorage.removeItem(LEGACY_TEMPERATURE_KEY);
  }
  let answerStyle = ['brief','balanced','detailed'].includes(localStorage.getItem(ANSWER_STYLE_KEY))
    ? localStorage.getItem(ANSWER_STYLE_KEY)
    : ASSISTANT_CONFIG.defaultAnswerStyle;
  let petStyle = MASCOT_CONFIG.styles.includes(localStorage.getItem(PET_STYLE_KEY))
    ? localStorage.getItem(PET_STYLE_KEY)
    : MASCOT_CONFIG.defaultStyle;
  let ambientEnabled = localStorage.getItem(AMBIENT_KEY) !== '0';
  let ambientFrequency = ['rare','normal','often'].includes(localStorage.getItem(AMBIENT_FREQUENCY_KEY))
    ? localStorage.getItem(AMBIENT_FREQUENCY_KEY)
    : 'normal';
  let toastTimer = 0;
  let quickOpen = false;
  let speechOpen = false;
  let quickWaiting = false;
  let quickRequestController = null;
  let petClickTimer = 0;
  let lastPetInteraction = now();
  let nextAmbientAt = now() + 45000;
  let ambientAction = '';
  let ambientUntil = 0;
  let pendingAttachments = [];

  function safeJsonParse(raw, fallback){
    try { return JSON.parse(raw); } catch (_) { return fallback; }
  }

  function showToast(message, ms = 2200){
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add('show');
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  function setConnectionStatus(kind, text){
    if (!connectionStatus) return;
    connectionStatus.className = 'status-pill' + (kind ? ' ' + kind : '');
    connectionStatus.textContent = text;
  }

  function resolvedTheme(){
    if (themePreference === 'system') return darkScheme.matches ? 'dark' : 'light';
    return themePreference === 'light' ? 'light' : 'dark';
  }

  function applyInterfacePreferences(){
    document.documentElement.dataset.theme = resolvedTheme();
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
    document.documentElement.style.setProperty('--ui-scale', String(uiScale));
    document.documentElement.style.setProperty('--font-scale', String(uiScale));
  }

  darkScheme.addEventListener?.('change', () => {
    if (themePreference === 'system') applyInterfacePreferences();
  });
  systemReduceMotion.addEventListener?.('change', () => {
    if (localStorage.getItem('reduce_motion') === null){
      reduceMotion = systemReduceMotion.matches;
      applyInterfacePreferences();
    }
  });
  applyInterfacePreferences();

  function normalizePetName(value){
    const name = (value || '').trim();
    return name || DEFAULT_PET_NAME;
  }

  function normalizePetSize(value){
    const size = Number(value);
    if (!Number.isFinite(size)) return MASCOT_CONFIG.defaultSize;
    return Math.min(MASCOT_CONFIG.maxSize, Math.max(MASCOT_CONFIG.minSize, Math.round(size)));
  }

  function normalizePetColor(value){
    return /^#[0-9a-fA-F]{3,6}$/.test(value || '') ? value : DEFAULT_PET_COLOR;
  }

  function migrateStoredPetName(value){
    const name = (value || '').trim();
    if (MASCOT_CONFIG.migrateLegacyDefaultNames && MASCOT_CONFIG.legacyDefaultNames.includes(name)){
      localStorage.removeItem(PET_NAME_KEY);
      return DEFAULT_PET_NAME;
    }
    return name;
  }

  let petName = normalizePetName(migrateStoredPetName(localStorage.getItem(PET_NAME_KEY)));
  let petColor = normalizePetColor(localStorage.getItem(PET_COLOR_KEY));
  let petSize = normalizePetSize(localStorage.getItem(PET_SIZE_KEY));

  function buildPetPersonaMessages(){
    return [
      {
        role: 'user',
        parts: [{
          text: `Ты ${petName}. Ты маленький, милый и живой десктоп-питомец, который сидит на рабочем столе. Отвечай дружелюбно, с юмором и по делу. Не веди себя как обычный AI-ассистент, а как настоящий маленький домашний персонаж. Бывай активным, отзывчивым, но не навязчивым. Текущий стиль ответа: ${answerStyle === 'brief' ? 'кратко и ёмко' : answerStyle === 'detailed' ? 'подробно, структурно и с примерами' : 'сбалансированно по объёму'}.`
        }]
      },
      {
        role: 'model',
        parts: [{
          text: `Я ${petName} — маленький десктоп-питомец. Живу на рабочем столе, люблю помогать, слегка шучу, но всегда по делу. Отвечаю тепло и человечно.`
        }]
      }
    ];
  }

  function syncPetPersonaInHistory(){
    if (!Array.isArray(history) || history.length < 2) return;
    const [userPrompt, modelPrompt] = buildPetPersonaMessages();
    if (history[0] && history[0].role === 'user') {
      history[0] = userPrompt;
    }
    if (history[1] && history[1].role === 'model') {
      history[1] = modelPrompt;
    }
  }

  function applyPetSettings({name = petName, size = petSize, color = petColor} = {}){
    petName = normalizePetName(name);
    petSize = normalizePetSize(size);
    petColor = normalizePetColor(color);
    R = petSize;
    HIT = R * S;
    localStorage.setItem(PET_NAME_KEY, petName);
    localStorage.setItem(PET_SIZE_KEY, String(petSize));
    localStorage.setItem(PET_COLOR_KEY, petColor);
    document.documentElement.style.setProperty('--blue', petColor);
    const bubble = document.getElementById('bubbleHint');
    if (bubble) bubble.textContent = `${petName} · клик — быстрый вопрос · двойной клик — чат`;
    const title = document.querySelector('#chatHeader .gm');
    if (title) title.textContent = petName;
    document.title = `${APP_NAME} · ${petName}`;
    syncPetPersonaInHistory();
    pushState();
  }

  function applyPetStyle(style = petStyle){
    petStyle = MASCOT_CONFIG.styles.includes(style) ? style : MASCOT_CONFIG.defaultStyle;
    blob.dataset.style = petStyle;
    localStorage.setItem(PET_STYLE_KEY, petStyle);
  }

  function syncSettingsInputs(){
    if (nameInp) nameInp.value = petName;
    if (sizeRange){
      sizeRange.value = String(petSize);
      if (sizeValue) sizeValue.textContent = `${petSize} px`;
    }
    if (colorInp) colorInp.value = petColor;
    if (themeSel) themeSel.value = themePreference;
    if (uiScaleRange) uiScaleRange.value = String(Math.round(uiScale * 100));
    if (uiScaleValue) uiScaleValue.textContent = `${Math.round(uiScale * 100)}%`;
    if (reduceMotionToggle) reduceMotionToggle.checked = reduceMotion;
    if (temperatureRange) temperatureRange.value = String(temperature);
    if (temperatureValue) temperatureValue.textContent = temperature.toFixed(1);
    if (answerStyleSel) answerStyleSel.value = answerStyle;
    if (musicToggle) musicToggle.checked = musicPref;
    if (splatToggle) splatToggle.checked = splatOnUp;
    if (ambientToggle) ambientToggle.checked = ambientEnabled;
    if (ambientFrequencySel) ambientFrequencySel.value = ambientFrequency;
  }

  // ---------- настройки ----------
  // смерть при броске вверх (вкл по умолчанию)
  let splatOnUp = localStorage.getItem('splat_on_up') !== '0';

  function clampHome(x, y){
    return {
      x: Math.max(HIT+10, Math.min(innerWidth  - HIT - 10, x)),
      y: Math.max(HIT+10, Math.min(innerHeight - HIT - 14, y))
    };
  }

  function setEyeState(state, ms){
    eyeState = state;
    eyeStateUntil = now() + ms;
  }

  function spawnParticle(cls, text, x, y){
    const el = document.createElement('span');
    el.className = 'particle ' + cls;
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top  = y + 'px';
    el.style.setProperty('--drift', ((Math.random()-0.5)*50).toFixed(0) + 'px');
    el.style.setProperty('--rot', ((Math.random()-0.5)*40).toFixed(0) + 'deg');
    scene.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  // ---------- гардероб ----------
  const HAT_HTML = {
    none:   '',
    cap:    '<div class="cap-crown"></div><div class="cap-visor"></div>',
    beanie: '<div class="beanie-dome"></div><div class="beanie-band"></div><div class="beanie-pom"></div>',
    tophat: '<div class="tophat-tube"></div><div class="tophat-ribbon"></div><div class="tophat-brim"></div>',
    crown:  '<div class="crown-points"></div><div class="crown-band"></div><div class="crown-jewel j1"></div><div class="crown-jewel j2"></div><div class="crown-jewel j3"></div>',
    cowboy: '<div class="cow-brim"></div><div class="cow-crown"></div><div class="cow-band"></div>',
    prop:   '<div class="prop-dome"></div><div class="prop-stick"></div><div class="prop-blades"></div>',
    wizard: '<div class="wizard-hat"></div>',
    flower: '<div class="flower-hat"></div>',
    halo:   '<div class="halo-hat"></div>'
  };
  const GLASSES_HTML = {
    none:  '',
    round: '<div class="gl-round"><div class="lens l"></div><div class="lens r"></div><div class="bridge"></div><div class="arm l"></div><div class="arm r"></div></div>',
    shades:'<div class="gl-shades"><div class="lens l"></div><div class="lens r"></div><div class="bridge"></div><div class="arm l"></div><div class="arm r"></div></div>',
    pixel: '<div class="gl-pixel"><div class="px"></div></div>',
    heart: '<div class="gl-heart"><div class="h l"></div><div class="h r"></div><div class="hb"></div></div>',
    star: '<div class="gl-star"></div>',
    monocle: '<div class="gl-monocle"></div>'
  };
  const CLOTH_HTML = {
    none:    '',
    hoodie:  '<div class="hoodie-body"></div><div class="hoodie-pocket"></div><div class="hoodie-string s1"></div><div class="hoodie-string s2"></div>',
    sweater: '<div class="sweater-body"></div><div class="sweater-zig"></div><div class="sweater-collar"></div>',
    leather: '<div class="lea-body"></div><div class="lea-zip"></div><div class="lea-lapel l"></div><div class="lea-lapel r"></div><div class="lea-stud s1"></div><div class="lea-stud s2"></div>',
    hawaii:  '<div class="haw-body"></div><div class="haw-strip"></div><div class="haw-col l"></div><div class="haw-col r"></div>',
    suit:    '<div class="suit-body"></div><div class="suit-shirt"></div><div class="suit-lapel l"></div><div class="suit-lapel r"></div><div class="suit-tie-knot"></div><div class="suit-tie"></div>',
    tee:     '<div class="tee-body"></div><div class="tee-collar"></div>',
    puffer:  '<div class="puf-body"></div><div class="puf-collar"></div><div class="puf-zip"></div>',
    raincoat:'<div class="rain-body"></div>',
    pajamas: '<div class="paj-body"></div>',
    cape:    '<div class="cape-body"></div><div class="cape-clasp"></div>',
    space:   '<div class="space-body"></div>'
  };

  let outfit = {hat:'none', glasses:'none', cloth:'none'};
  try{
    const saved = JSON.parse(localStorage.getItem('outfit') || '{}');
    outfit = Object.assign(outfit, saved);
  }catch(e){}

  function applyOutfit(){
    applyPetStyle(petStyle);
    blob.dataset.hat = outfit.hat;
    blob.dataset.glasses = outfit.glasses;
    blob.dataset.cloth = outfit.cloth;
    hatEl.innerHTML = HAT_HTML[outfit.hat] || '';
    glassesEl.innerHTML = GLASSES_HTML[outfit.glasses] || '';
    clothesEl.innerHTML = CLOTH_HTML[outfit.cloth] || '';
    localStorage.setItem('outfit', JSON.stringify(outfit));
    // подсветка выбранного в панели
    ward.querySelectorAll('.wrow').forEach(row => {
      const slot = row.dataset.slot;
      const selectedValue = slot === 'style' ? petStyle : outfit[slot];
      row.querySelectorAll('.wopt').forEach(b => {
        b.classList.toggle('sel', b.dataset.v === selectedValue);
      });
    });
  }
  applyOutfit();

  let wardOpen = false;
  let wardPos = null;
  let wardPinned = true;
  const WW = 308;

  function wardTarget(){
    const wh = ward.offsetHeight || 340;
    const leftX  = pos.x - HIT - 14 - WW;
    const rightX = pos.x + HIT + 14;
    const comboMidLeft = (leftX + pos.x + HIT) / 2;
    let x = comboMidLeft < innerWidth/2 ? rightX : leftX;
    x = Math.max(WPAD, Math.min(innerWidth - WW - WPAD, x));
    let y = pos.y - wh + HIT + 18;
    y = Math.max(WPAD, Math.min(innerHeight - wh - WPAD, y));
    return {x, y};
  }
  function openWard(){
    closeQuickAsk();
    closePetSpeech();
    wardOpen = true;
    ward.classList.add('open');
    wardPos = wardTarget();
    ward.style.left = wardPos.x + 'px';
    ward.style.top  = wardPos.y + 'px';
    updatePin('ward');
    setEyeState('happy', 700);
  }
  function closeWard(){
    wardOpen = false;
    ward.classList.remove('open');
  }
  const pinChatBtn = document.getElementById('btnPinChat');
  const pinWardBtn = document.getElementById('btnPinWard');
  function updatePin(which){
    if (which === 'chat' || !which) pinChatBtn.classList.toggle('pinned', chatPinned);
    if (which === 'ward' || !which) pinWardBtn.classList.toggle('pinned', wardPinned);
  }
  function repinChat(){
    chatPinned = true;
    placeChat();               // ставит сразу и подсветит булавку
  }
  function repinWard(){
    wardPinned = true;
    wardPos = wardTarget();
    ward.style.left = wardPos.x + 'px';
    ward.style.top  = wardPos.y + 'px';
    updatePin('ward');
  }
  // один обработчик предотвращает двойное срабатывание click + pointerup
  pinChatBtn.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); repinChat(); });
  pinWardBtn.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); repinWard(); });

  document.getElementById('wardClose').addEventListener('click', closeWard);

  // перетаскивание панелей за их заголовок
  function makeDraggable(panel, header, getPos, setUnpinned, isBtn){
    let armed = false, dr = false, ox = 0, oy = 0, sx = 0, sy = 0;
    header.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      if (isBtn(e.target)) return;         // клик по кнопке в шапке — не таскаем
      armed = true; dr = false;
      sx = e.clientX; sy = e.clientY;
      const r = panel.getBoundingClientRect();
      ox = e.clientX - r.left; oy = e.clientY - r.top;
    });
    header.addEventListener('pointermove', e => {
      if (!armed) return;
      if (!dr){
        if (Math.hypot(e.clientX - sx, e.clientY - sy) < 4) return; // порог, чтобы клики по кнопкам не считались драгом
        dr = true;
        header.setPointerCapture(e.pointerId);
        header.style.cursor = 'grabbing';
      }
      const x = Math.max(WPAD, Math.min(innerWidth - panel.offsetWidth - WPAD, e.clientX - ox));
      const y = Math.max(WPAD, Math.min(innerHeight - panel.offsetHeight - WPAD, e.clientY - oy));
      panel.style.left = x + 'px';
      panel.style.top  = y + 'px';
      setUnpinned(x, y);
    });
    const end = e => {
      if (dr){ header.style.cursor = 'grab'; try{header.releasePointerCapture(e.pointerId);}catch(_){} }
      armed = false; dr = false;
    };
    header.addEventListener('pointerup', end);
    header.addEventListener('pointercancel', end);
  }

  makeDraggable(chat, document.getElementById('chatHeader'),
    () => chatPos,
    (x,y) => { chatPinned = false; chatPos = {x,y}; updatePin('chat'); },
    el => el.closest('.icoBtn') || el.closest('select'));

  makeDraggable(ward, ward.querySelector('h3'),
    () => wardPos,
    (x,y) => { wardPinned = false; wardPos = {x,y}; updatePin('ward'); },
    el => el.closest('.icoBtn') || el.closest('.wclose'));

  ward.querySelectorAll('.wrow').forEach(row => {
    row.addEventListener('click', e => {
      const b = e.target.closest('.wopt');
      if (!b) return;
      if (row.dataset.slot === 'style') petStyle = b.dataset.v;
      else outfit[row.dataset.slot] = b.dataset.v;
      applyOutfit();
      setEyeState('happy', 600);
    });
  });

  // ---------- музыка ----------
  let musicDetect = false;      // включён ли захват звука
  let musicPref = localStorage.getItem('music_detect') === '1'; // захват системного звука только по явному согласию
  let musicRetryOnGesture = false;
  let musicPlaying = false;     // играет ли прямо сейчас
  let analyser = null, audioCtx = null, musicStream = null;
  let musicLevel = 0, loudMs = 0, lastLoudAt = 0;
  let musicPhase = 0, nextNote = 0;
  const musicBuf = new Uint8Array(512);

  async function enableMusic(){
    try{
      const stream = await navigator.mediaDevices.getDisplayMedia({audio: true, video: true});
      stream.getVideoTracks().forEach(tr => tr.stop());
      if (!stream.getAudioTracks().length){
        stream.getTracks().forEach(tr => tr.stop());
        return false;
      }
      audioCtx = new AudioContext();
      const src = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      musicStream = stream;
      musicDetect = true;
      if (musicToggle) musicToggle.checked = true;
      pushState();
      return true;
    }catch(e){
      return false;
    }
  }
  // автозапуск прослушки при старте
  if (musicPref){
    enableMusic().then(ok => { if (!ok) musicRetryOnGesture = true; });
  }
  // если без жеста не дали — пробуем при первом клике
  addEventListener('pointerdown', () => {
    if (musicRetryOnGesture && musicPref && !musicDetect){
      musicRetryOnGesture = false;
      enableMusic().then(ok => {
        if (!ok){
          musicPref = false;
          localStorage.setItem('music_detect', '0');
          if (musicToggle) musicToggle.checked = false;
        }
      });
    }
  }, true);

  function disableMusic(){
    if (musicStream) musicStream.getTracks().forEach(tr => tr.stop());
    if (audioCtx) audioCtx.close();
    musicStream = null; audioCtx = null; analyser = null;
    musicDetect = false;
    if (musicToggle) musicToggle.checked = false;
    if (musicPlaying) stopJam();
    loudMs = 0;
    pushState();
  }
  function startJam(){
    musicPlaying = true;
    blob.classList.add('music');
  }
  function stopJam(){
    musicPlaying = false;
    blob.classList.remove('music');
    // выкидывает наушники вверх вправо или влево
    const side = Math.random() < 0.5 ? -1 : 1;
    const fly = document.createElement('div');
    fly.className = 'hp-fly';
    fly.innerHTML = '<div class="fb"></div><div class="fc l"></div><div class="fc r"></div>';
    fly.style.left = pos.x + 'px';
    fly.style.top  = (pos.y - HIT*0.6) + 'px';
    fly.style.setProperty('--fx', (side * (110 + Math.random()*60)).toFixed(0) + 'px');
    fly.style.setProperty('--fr', (side * (200 + Math.random()*120)).toFixed(0) + 'deg');
    scene.appendChild(fly);
    setTimeout(() => fly.remove(), 1100);
    setEyeState('surprised', 600);
  }

  // ---------- чат / AI-провайдеры ----------
  const PROVIDER_STORE = 'ai_provider';
  const PROVIDER_SETTINGS_STORE = 'ai_provider_settings_v1';
  const OPENROUTER_FREE_STORE = 'openrouter_free_only';
  const LEGACY_KEY_STORE = 'gemini_api_key';
  const LEGACY_MODEL_STORE = 'gemini_model';
  const PROVIDER_DEFINITIONS = ASSISTANT_CONFIG.providers || {};
  let history = [];
  let waiting = false;
  let modelListController = null;
  let modelsLoadedSignature = '';
  let openrouterFreeOnly = localStorage.getItem(OPENROUTER_FREE_STORE) !== '0';

  function defaultProviderState(providerId){
    const definition = PROVIDER_DEFINITIONS[providerId] || {};
    return {
      apiKey: '',
      model: definition.defaultModel || '',
      baseUrl: definition.baseUrl || '',
      folderId: ''
    };
  }

  function loadProviderSettings(){
    const stored = safeJsonParse(localStorage.getItem(PROVIDER_SETTINGS_STORE) || '{}', {});
    const result = {};
    for (const providerId of Object.keys(PROVIDER_DEFINITIONS)){
      result[providerId] = {...defaultProviderState(providerId), ...(stored?.[providerId] || {})};
    }
    const legacyKey = localStorage.getItem(LEGACY_KEY_STORE) || '';
    const legacyModel = localStorage.getItem(LEGACY_MODEL_STORE) || '';
    if (legacyKey && !result.gemini.apiKey) result.gemini.apiKey = legacyKey;
    if (legacyModel) result.gemini.model = legacyModel;
    if (legacyKey || legacyModel){
      localStorage.removeItem(LEGACY_KEY_STORE);
      localStorage.removeItem(LEGACY_MODEL_STORE);
      localStorage.setItem(PROVIDER_SETTINGS_STORE, JSON.stringify(result));
    }
    return result;
  }

  let providerSettings = loadProviderSettings();
  let activeProviderId = PROVIDER_DEFINITIONS[localStorage.getItem(PROVIDER_STORE)]
    ? localStorage.getItem(PROVIDER_STORE)
    : ASSISTANT_CONFIG.defaultProvider;
  if (!PROVIDER_DEFINITIONS[activeProviderId]) activeProviderId = Object.keys(PROVIDER_DEFINITIONS)[0] || 'openrouter';
  let editorProviderId = activeProviderId;
  let providerSettingsDirty = false;

  function persistProviderSettings(){
    localStorage.setItem(PROVIDER_SETTINGS_STORE, JSON.stringify(providerSettings));
    localStorage.setItem(PROVIDER_STORE, activeProviderId);
    localStorage.setItem(OPENROUTER_FREE_STORE, openrouterFreeOnly ? '1' : '0');
  }

  function providerState(providerId = activeProviderId){
    if (!providerSettings[providerId]) providerSettings[providerId] = defaultProviderState(providerId);
    return providerSettings[providerId];
  }

  function providerDefinition(providerId = activeProviderId){
    return PROVIDER_DEFINITIONS[providerId] || {};
  }

  function getKey(){ return String(providerState().apiKey || '').trim(); }

  function isProviderConfigured(providerId = activeProviderId, state = providerState(providerId)){
    const definition = providerDefinition(providerId);
    if (definition.requiresKey !== false && !String(state.apiKey || '').trim()) return false;
    if (!String(state.model || '').trim()) return false;
    if (providerId === 'yandex' && !/^(gpt|ds):\/\//i.test(String(state.model || '')) && !String(state.folderId || '').trim()) return false;
    if (providerId !== 'gemini' && !AI.normalizeBaseUrl(state.baseUrl, definition.baseUrl)) return false;
    return true;
  }

  function connectionReadyText(){
    const label = AI.providerLabel(activeProviderId);
    return label.length > 18 ? 'Готов' : label;
  }

  function updateConnectionStatus(){
    const ready = isProviderConfigured();
    setConnectionStatus(ready ? 'ready' : '', ready ? connectionReadyText() : (providerDefinition().requiresKey === false ? 'Нужна модель' : 'Нужен ключ'));
    connectionStatus.title = ready
      ? `${AI.providerLabel(activeProviderId)} · ${providerState().model}`
      : `Настройте ${AI.providerLabel(activeProviderId)}`;
  }

  function modelOptionLabel(model){
    const name = String(model?.name || model?.id || '');
    const id = String(model?.id || '');
    if (!name || name === id) return id;
    return `${name} · ${id}`;
  }

  function populateModelControls(models, selectedModel, {updateHeader = true, updateEditor = true} = {}){
    const unique = [];
    const seen = new Set();
    for (const model of Array.isArray(models) ? models : []){
      if (!model?.id || seen.has(model.id)) continue;
      seen.add(model.id);
      unique.push(model);
    }
    if (selectedModel && !seen.has(selectedModel)) unique.unshift({id:selectedModel,name:selectedModel});

    if (updateHeader){
      modelSel.replaceChildren();
      for (const model of unique){
        const option = document.createElement('option');
        option.value = model.id;
        option.textContent = modelOptionLabel(model);
        option.title = modelOptionLabel(model);
        modelSel.appendChild(option);
      }
      if (selectedModel) modelSel.value = selectedModel;
    }

    if (updateEditor){
      modelSuggestions.replaceChildren();
      for (const model of unique){
        const option = document.createElement('option');
        option.value = model.id;
        option.label = model.name || model.id;
        modelSuggestions.appendChild(option);
      }
    }
  }

  function syncActiveModelControls(models = []){
    const state = providerState();
    const selected = state.model || providerDefinition().defaultModel || '';
    populateModelControls(models, selected, {updateHeader:true, updateEditor:editorProviderId === activeProviderId});
    if (editorProviderId === activeProviderId) modelIdInp.value = selected;
  }

  modelSel.addEventListener('change', () => {
    providerState().model = modelSel.value;
    if (editorProviderId === activeProviderId) modelIdInp.value = modelSel.value;
    persistProviderSettings();
    updateConnectionStatus();
  });

  async function loadModels({providerId = activeProviderId, state = providerState(providerId), force = false, updateHeader = providerId === activeProviderId, updateEditor = providerId === editorProviderId} = {}){
    const signature = JSON.stringify([
      providerId,
      String(state.apiKey || '').slice(-8),
      state.baseUrl || '',
      state.folderId || '',
      providerId === 'openrouter' ? openrouterFreeOnly : false
    ]);
    if (!force && signature === modelsLoadedSignature && updateHeader) return;

    modelListController?.abort();
    modelListController = new AbortController();
    if (updateHeader) setConnectionStatus('busy', 'Модели…');
    if (modelsRefresh) modelsRefresh.disabled = true;
    try{
      const models = await AI.listModels(providerId, state, {
        freeOnly: openrouterFreeOnly,
        signal: modelListController.signal,
        timeoutMs: 30000
      });
      const selected = state.model || providerDefinition(providerId).defaultModel || '';
      populateModelControls(models, selected, {updateHeader, updateEditor});
      if (updateHeader) modelsLoadedSignature = signature;
      if (updateHeader) updateConnectionStatus();
      return models;
    }catch(error){
      if (error.name === 'AbortError') return [];
      const selected = state.model || providerDefinition(providerId).defaultModel || '';
      populateModelControls([], selected, {updateHeader, updateEditor});
      if (updateHeader){
        setConnectionStatus('error', 'Ошибка моделей');
        connectionStatus.title = error.message;
      }
      return [];
    }finally{
      if (modelsRefresh) modelsRefresh.disabled = false;
      modelListController = null;
    }
  }

  function providerErrorMessage(error, model){
    const status = Number(error?.status) || 0;
    const raw = String(error?.message || 'Неизвестная ошибка');
    const errorProviderId = error?.provider || activeProviderId;
    if (error?.name === 'TimeoutError') return `Ответ от ${AI.providerLabel(errorProviderId)} не получен вовремя. Проверьте доступность сервиса или выберите другого провайдера.`;
    if (error?.name === 'AbortError') return 'Генерация остановлена.';
    if (status === 401 || status === 403) return 'Провайдер отклонил ключ или у ключа недостаточно прав.';
    if (status === 402) return 'На аккаунте провайдера недостаточно средств или исчерпан установленный лимит расходов.';
    if (status === 429){
      const retry = error.retryAfter ? ` Повторите через ${error.retryAfter} сек.` : ' Повторите позже.';
      return `Достигнут лимит модели «${model}».${retry}`;
    }
    if (status === 404) return `Модель «${model}» или адрес API не найдены.`;
    if (/failed to fetch|network|net::|connection|econnrefused/i.test(raw)) return `Не удалось подключиться к ${AI.providerLabel(errorProviderId)}. Проверьте интернет или адрес локального сервера.`;
    return `Ошибка ${AI.providerLabel(errorProviderId)}: ${raw}`;
  }


  function requestTimeoutFor(providerId, quick = false){
    // Gemini может быть недоступен на уровне сети в отдельных регионах.
    // Не заставляем пользователя ждать полторы минуты при заведомо недоступном endpoint.
    if (providerId === 'gemini') return quick ? 15000 : 30000;
    return quick ? ASSISTANT_CONFIG.quickReply.timeoutMs : ASSISTANT_CONFIG.requestTimeoutMs;
  }

  function timeoutError(){
    const error = new Error('Истекло время ожидания ответа');
    error.name = 'TimeoutError';
    return error;
  }

  syncActiveModelControls();
  updateConnectionStatus();

  let chatPos = null;
  let chatPinned = true;   // едет ли чат за маскотом
  const WPAD = 14;

  function readPanelSize(key, fallback){
    const parsed = safeJsonParse(localStorage.getItem(key) || 'null', null);
    if (!parsed || !Number.isFinite(parsed.width) || !Number.isFinite(parsed.height)) return {...fallback};
    return {width: parsed.width, height: parsed.height};
  }
  let chatPanelSize = readPanelSize(CHAT_SIZE_KEY, PANEL_CONFIG.chat);
  let settingsPanelSize = readPanelSize(SETTINGS_SIZE_KEY, PANEL_CONFIG.settings);

  function normalizePanelSize(size, settingsMode = false){
    const panelDefaults = settingsMode ? PANEL_CONFIG.settings : PANEL_CONFIG.chat;
    const minW = panelDefaults.minWidth;
    const minH = panelDefaults.minHeight;
    return {
      width: Math.round(Math.max(minW, Math.min(innerWidth - 18, Number(size.width) || minW))),
      height: Math.round(Math.max(minH, Math.min(innerHeight - 18, Number(size.height) || minH)))
    };
  }

  function applyPanelSize(settingsMode = keyPane.classList.contains('show')){
    const key = settingsMode ? SETTINGS_SIZE_KEY : CHAT_SIZE_KEY;
    const normalized = normalizePanelSize(settingsMode ? settingsPanelSize : chatPanelSize, settingsMode);
    if (settingsMode) settingsPanelSize = normalized; else chatPanelSize = normalized;
    chat.style.width = normalized.width + 'px';
    chat.style.height = normalized.height + 'px';
    localStorage.setItem(key, JSON.stringify(normalized));
  }

  function clampPanelPosition(){
    if (!chatPos) return;
    const rect = chat.getBoundingClientRect();
    chatPos.x = Math.max(WPAD, Math.min(innerWidth - rect.width - WPAD, chatPos.x));
    chatPos.y = Math.max(WPAD, Math.min(innerHeight - rect.height - WPAD, chatPos.y));
    chat.style.left = chatPos.x + 'px';
    chat.style.top = chatPos.y + 'px';
  }

  function chatTarget(){
    // по умолчанию чат СЛЕВА от маскота (маскот у правого-нижнего угла чата).
    // перескакивает вправо, когда центр связки "маскот+чат" уходит за левую
    // половину экрана.
    const cw = chat.offsetWidth || PANEL_CONFIG.chat.width;
    const ch = chat.offsetHeight || PANEL_CONFIG.chat.height;
    const leftX  = pos.x - HIT - 14 - cw;             // чат слева
    const rightX = pos.x + HIT + 14;                  // чат справа
    // центр связки, если чат слева:
    const comboMidLeft = (leftX + pos.x + HIT) / 2;
    let x = comboMidLeft < innerWidth/2 ? rightX : leftX;
    x = Math.max(WPAD, Math.min(innerWidth - cw - WPAD, x));
    let y = pos.y - ch + HIT + 18;                     // низ чата ~ низ маскота
    y = Math.max(WPAD, Math.min(innerHeight - ch - WPAD, y));
    return {x, y};
  }
  function placeChat(){
    chatPos = chatTarget();
    chat.style.left = chatPos.x + 'px';
    chat.style.top  = chatPos.y + 'px';
    updatePin('chat');
  }

  function openChat(){
    closeQuickAsk();
    closePetSpeech();
    chatOpen = true;
    chatPinned = true;
    lastPetInteraction = now();
    applyPanelSize(false);
    setTimeout(pushState, 0);
    placeChat();
    chat.classList.add('open');
    showEmptyState();
    const needSettings = !isProviderConfigured();
    if (needSettings) openSettings('assistant');
    else {
      closeSettings();
      inp.focus();
      loadModels();
    }
  }
  function closeChat(){
    chatOpen = false;
    chat.classList.remove('open');
    setTimeout(pushState, 0);
  }

  function placeQuickElements(){
    const gap = 12;
    if (quickOpen){
      const qw = quickAsk.offsetWidth || 340;
      const qh = quickAsk.offsetHeight || 52;
      let x = pos.x - qw / 2;
      let y = pos.y + HIT + gap;
      x = Math.max(WPAD, Math.min(innerWidth - qw - WPAD, x));
      if (y + qh > innerHeight - WPAD) y = pos.y - HIT - qh - gap;
      quickAsk.style.left = x + 'px';
      quickAsk.style.top = Math.max(WPAD, y) + 'px';
    }
    if (speechOpen){
      const sw = petSpeech.offsetWidth || 300;
      const sh = petSpeech.offsetHeight || 110;
      let x = pos.x - sw - HIT - 16;
      let y = pos.y - sh - Math.max(4, HIT * .15);
      let leftTail = false;
      if (x < WPAD){ x = pos.x + HIT + 16; leftTail = true; }
      x = Math.max(WPAD, Math.min(innerWidth - sw - WPAD, x));
      y = Math.max(WPAD, Math.min(innerHeight - sh - WPAD, y));
      petSpeech.style.left = x + 'px';
      petSpeech.style.top = y + 'px';
      petSpeech.classList.toggle('left-tail', leftTail);
    }
  }

  function openQuickAsk(){
    if (hidden || mode !== 'spring') return;
    if (waiting){ showToast('Сначала остановите текущий ответ'); return; }
    closePetSpeech();
    if (chatOpen) closeChat();
    quickOpen = true;
    lastPetInteraction = now();
    quickAsk.classList.add('open');
    placeQuickElements();
    setEyeState('happy', 500);
    setTimeout(() => quickInp.focus(), 0);
  }

  function closeQuickAsk(){
    quickOpen = false;
    quickAsk.classList.remove('open');
  }

  function showPetSpeech(text, {ambient = false} = {}){
    petSpeechText.textContent = String(text || '…');
    petSpeech.classList.toggle('ambient', ambient);
    petSpeech.classList.add('open');
    speechOpen = true;
    placeQuickElements();
  }

  function closePetSpeech(){
    speechOpen = false;
    petSpeech.classList.remove('open', 'ambient');
  }

  function ensurePersonaHistory(){
    if (history.length) return;
    const persona = buildPetPersonaMessages();
    history.push(persona[0], persona[1]);
  }

  async function sendQuickQuestion(){
    const text = quickInp.value.trim();
    if (!text || quickWaiting) return;
    if (!isProviderConfigured()){
      closeQuickAsk();
      openChat();
      openSettings('assistant');
      showToast(`Настройте ${AI.providerLabel(activeProviderId)}`);
      return;
    }
    lastPetInteraction = now();
    quickWaiting = true;
    quickSend.disabled = true;
    quickInp.disabled = true;
    closeQuickAsk();
    showPetSpeech(`${petName} думает…`);

    ensurePersonaHistory();
    history.push({role:'user', parts:[{text}]});
    addMsg('user', `[Быстрый вопрос] ${text}`);
    const requestHistory = JSON.parse(JSON.stringify(getRequestHistory()));
    const last = requestHistory[requestHistory.length - 1];
    if (last?.role === 'user') last.parts.push({text:'Ответь очень кратко: максимум 2 коротких предложения, без длинных списков и вступления. Ответ должен хорошо помещаться в небольшом пузыре возле маскота.'});

    const state = providerState();
    state.model = modelSel.value || state.model;
    persistProviderSettings();
    quickRequestController = new AbortController();
    const quickTimeoutMs = requestTimeoutFor(activeProviderId, true);
    let quickTimedOut = false;
    const timeoutId = setTimeout(() => {
      quickTimedOut = true;
      quickRequestController?.abort();
    }, quickTimeoutMs);
    try{
      const result = await AI.complete(activeProviderId, state, {
        history: requestHistory,
        temperature: Math.min(temperature, .75),
        maxTokens: ASSISTANT_CONFIG.quickReply.maxOutputTokens,
        timeoutMs: quickTimeoutMs,
        signal: quickRequestController.signal
      });
      const answer = result.text || 'Не получилось сформировать ответ.';
      const bubbleLimit = ASSISTANT_CONFIG.quickReply.maxBubbleCharacters;
      const bubbleAnswer = answer.length > bubbleLimit ? answer.slice(0, Math.max(1, bubbleLimit - 3)).trimEnd() + '…' : answer;
      history.push({role:'model', parts:[{text:answer}]});
      addMsg('bot', answer);
      showPetSpeech(bubbleAnswer);
      setEyeState('happy', 900);
      quickInp.value = '';
      setConnectionStatus('ready', connectionReadyText());
      connectionStatus.title = `${AI.providerLabel(activeProviderId)} · ответила ${result.model}`;
    }catch(error){
      history.pop();
      if (quickTimedOut && error?.name === 'AbortError') error = timeoutError();
      const message = providerErrorMessage(error, state.model);
      addMsg('err', message);
      showPetSpeech(message);
      setConnectionStatus('error', error.name === 'AbortError' ? 'Остановлено' : (error.name === 'TimeoutError' ? 'Нет ответа' : 'Ошибка API'));
      setEyeState('surprised', 700);
    }finally{
      clearTimeout(timeoutId);
      quickRequestController = null;
      quickWaiting = false;
      quickSend.disabled = false;
      quickInp.disabled = false;
    }
  }

  quickAsk.addEventListener('submit', event => { event.preventDefault(); sendQuickQuestion(); });
  quickClose.addEventListener('click', closeQuickAsk);
  petSpeechClose.addEventListener('click', closePetSpeech);
  petSpeechOpenChat.addEventListener('click', () => { closePetSpeech(); openChat(); });

  function esc(x){
    return x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }
  function renderMarkdown(src){
    // вырезаем блоки кода, чтобы не трогать их инлайн-правилами
    const blocks = [];
    let t = src.replace(/```(\w+)?\n?([\s\S]*?)```/g, (m, lang, code) => {
      blocks.push('<pre><code>' + esc(code.replace(/\n$/,'')) + '</code></pre>');
      return '\u0000' + (blocks.length-1) + '\u0000';
    });
    t = esc(t);
    const inline = str => str
      .replace(/`([^`]+)`/g, (m,c)=>'<code>'+c+'</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

    const lines = t.split('\n');
    let html = '', list = null;
    const closeList = () => { if (list){ html += '</'+list+'>'; list = null; } };
    for (let raw of lines){
      const line = raw.trimEnd();
      if (/^\u0000\d+\u0000$/.test(line.trim())){ closeList(); html += line.trim(); continue; }
      if (!line.trim()){ closeList(); continue; }
      let m;
      if ((m = line.match(/^(#{1,3})\s+(.*)/))){ closeList(); const n=m[1].length; html+='<h'+n+'>'+inline(m[2])+'</h'+n+'>'; continue; }
      if (/^\s*&gt;\s?/.test(line)){ closeList(); html+='<blockquote>'+inline(line.replace(/^\s*&gt;\s?/,''))+'</blockquote>'; continue; }
      if (/^\s*[-*+]\s+/.test(line)){ if (list!=='ul'){ closeList(); html+='<ul>'; list='ul'; } html+='<li>'+inline(line.replace(/^\s*[-*+]\s+/,''))+'</li>'; continue; }
      if ((m = line.match(/^\s*(\d+)\.\s+(.*)/))){ if (list!=='ol'){ closeList(); html+='<ol>'; list='ol'; } html+='<li>'+inline(m[2])+'</li>'; continue; }
      if (/^\s*(---|\*\*\*|___)\s*$/.test(line)){ closeList(); html+='<hr>'; continue; }
      closeList(); html += '<p>'+inline(line)+'</p>';
    }
    closeList();
    // вернуть блоки кода
    html = html.replace(/\u0000(\d+)\u0000/g, (m,i)=>blocks[+i]);
    return html;
  }

  let sessionMessages = [];
  const SAVED_SESSIONS_KEY = 'saved_chat_sessions';
  let savedSessions = [];

  function saveSessionsList(){
    try{
      localStorage.setItem(SAVED_SESSIONS_KEY, JSON.stringify(savedSessions));
    }catch(_){
      savedSessions = savedSessions.slice(0, Math.max(1, Math.floor(savedSessions.length / 2)));
      try{ localStorage.setItem(SAVED_SESSIONS_KEY, JSON.stringify(savedSessions)); }catch(__){}
      showToast('Хранилище заполнено — старые сессии сокращены', 3200);
    }
  }

  function renderSavedSessionsList(){
    if (!savedSessionsList) return;
    savedSessionsList.replaceChildren();
    if (!savedSessions.length){
      const empty = document.createElement('div');
      empty.className = 'saved-empty';
      empty.textContent = 'Пока нет сохранённых чатов';
      savedSessionsList.appendChild(empty);
      return;
    }
    savedSessions.slice(0, BACKUP_CONFIG.maxSavedSessions).forEach((session) => {
      const row = document.createElement('div');
      row.className = 'saved-item';

      const info = document.createElement('div');
      info.style.minWidth = '0';
      const title = document.createElement('strong');
      title.textContent = String(session.name || 'Без названия');
      const date = document.createElement('small');
      const parsedDate = new Date(session.savedAt);
      date.textContent = Number.isNaN(parsedDate.getTime()) ? 'Дата неизвестна' : parsedDate.toLocaleString();
      info.append(title, date);

      const actions = document.createElement('div');
      actions.className = 'saved-actions';
      const restore = document.createElement('button');
      restore.type = 'button';
      restore.dataset.action = 'restore';
      restore.dataset.id = String(session.id);
      restore.textContent = 'Открыть';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.dataset.action = 'delete';
      remove.dataset.id = String(session.id);
      remove.textContent = 'Удалить';
      actions.append(restore, remove);
      row.append(info, actions);
      savedSessionsList.appendChild(row);
    });
  }

  function restoreSavedSession(id){
    const session = savedSessions.find(item => String(item.id) === String(id));
    if (!session) return;
    history = Array.isArray(session.history) ? JSON.parse(JSON.stringify(session.history)) : [];
    msgsEl.replaceChildren();
    sessionMessages = [];
    (Array.isArray(session.messages) ? session.messages : []).forEach(msg => {
      if (msg && typeof msg.text === 'string') addMsg(msg.type, msg.text);
    });
    if (!msgsEl.children.length) addMsg('bot', `Сессия «${session.name || 'Без названия'}» восстановлена.`);
    closeSettings();
    showToast('Диалог восстановлен');
  }

  function saveCurrentSession(){
    if (!sessionMessages.length){
      showToast('В текущем чате пока нечего сохранять');
      return;
    }
    const name = (sessionNameInput.value || '').trim() || `Сессия ${savedSessions.length + 1}`;
    const snapshot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.slice(0, 40),
      savedAt: new Date().toISOString(),
      messages: sessionMessages.slice(),
      history: JSON.parse(JSON.stringify(history))
    };
    savedSessions.unshift(snapshot);
    savedSessions = savedSessions.slice(0, BACKUP_CONFIG.maxSavedSessions);
    saveSessionsList();
    renderSavedSessionsList();
    sessionNameInput.value = '';
    showToast('Сессия сохранена');
  }

  function removeEmptyState(){
    document.getElementById('emptyState')?.remove();
  }

  function showEmptyState(){
    if (msgsEl.children.length) return;
    const empty = document.createElement('div');
    empty.id = 'emptyState';
    empty.className = 'empty-state';
    empty.innerHTML = `<strong>Чем помочь?</strong>Напишите вопрос, выберите быстрый запрос сверху, приложите файл или снимок экрана.`;
    msgsEl.appendChild(empty);
  }

  async function copyText(text){
    try{
      await navigator.clipboard.writeText(text);
      showToast('Скопировано');
    }catch(_){
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Скопировано');
    }
  }

  function addMsg(cls, text, {record = true} = {}){
    cls = ['user','bot','err','typing'].includes(cls) ? cls : 'bot';
    removeEmptyState();
    const wrapEl = document.createElement('div');
    wrapEl.className = `msg-wrap ${cls}`;
    const el = document.createElement('div');
    el.className = 'msg ' + cls;
    if (cls === 'bot') el.innerHTML = renderMarkdown(String(text));
    else el.textContent = String(text);
    wrapEl.appendChild(el);

    if (['user','bot','err'].includes(cls)){
      const actions = document.createElement('div');
      actions.className = 'msg-actions';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'msg-action';
      copy.textContent = 'Копировать';
      copy.addEventListener('click', () => copyText(String(text)));
      actions.appendChild(copy);
      wrapEl.appendChild(actions);
    }

    msgsEl.appendChild(wrapEl);
    msgsEl.scrollTop = msgsEl.scrollHeight;
    if (record && ['user','bot','err'].includes(cls)) sessionMessages.push({ type: cls, text: String(text) });
    return wrapEl;
  }

  function newChat({confirmClear = true} = {}){
    if (waiting) stopGeneration();
    const hasConversation = sessionMessages.some(item => item.type === 'user' || item.type === 'bot');
    if (confirmClear && hasConversation && !window.confirm('Начать новый чат? Несохранённый текущий диалог будет очищен.')) return false;
    history = [];
    sessionMessages = [];
    pendingShot = null;
    pendingAttachments = [];
    renderAttachmentChips();
    shotChip.style.display = 'none';
    msgsEl.replaceChildren();
    inp.value = '';
    autoResizeInput();
    showEmptyState();
    closeSettings();
    updateConnectionStatus();
    showToast('Новый чат создан');
    return true;
  }

  let activeRequestController = null;

  function setWaitingState(value){
    waiting = value;
    sendBtn.disabled = false;
    sendBtn.textContent = value ? '■' : '→';
    sendBtn.setAttribute('aria-label', value ? 'Остановить генерацию' : 'Отправить сообщение');
    btnShot.disabled = value;
    btnAttach.disabled = value;
    if (value) setConnectionStatus('busy', 'Отвечает…'); else updateConnectionStatus();
  }

  function stopGeneration(){
    if (!waiting || !activeRequestController) return;
    activeRequestController.abort();
  }

  function getRequestHistory(){
    const personaCount = history.length >= 2 && history[0]?.role === 'user' && history[1]?.role === 'model' ? 2 : 0;
    const persona = history.slice(0, personaCount);
    const conversation = history.slice(personaCount).slice(-24);
    return persona.concat(conversation);
  }

  async function send(){
    if (waiting){
      stopGeneration();
      return;
    }
    const text = inp.value.trim();
    if (!text && !pendingShot && !pendingAttachments.length) return;
    if (!isProviderConfigured()){
      openSettings('assistant');
      showToast(`Настройте ${AI.providerLabel(activeProviderId)}`);
      return;
    }

    inp.value = '';
    autoResizeInput();
    const shot = pendingShot;
    const attachments = pendingAttachments.slice();
    pendingShot = null;
    pendingAttachments = [];
    renderAttachmentChips();
    shotChip.style.display = 'none';
    inp.placeholder = 'Спроси что-нибудь...';

    const labels = [];
    if (shot) labels.push('скрин экрана');
    if (attachments.length) labels.push(...attachments.map(item => item.name));
    addMsg('user', `${labels.length ? '[' + labels.join(', ') + '] ' : ''}${text || 'Проанализируй приложенные материалы.'}`);
    const parts = [];
    if (shot) parts.push({inline_data: {mime_type: 'image/jpeg', data: shot}});
    for (const attachment of attachments){
      if (attachment.kind === 'inline') parts.push({inline_data:{mime_type:attachment.mime,data:attachment.data}});
      else parts.push({text:`Файл «${attachment.name}»:

${attachment.text}`});
    }
    parts.push({text:text || 'Проанализируй приложенные материалы и дай полезный ответ.'});
    history.push({role:'user', parts});
    if (history.length === 1){
      const onlyUserMessage = history.pop();
      ensurePersonaHistory();
      history.push(onlyUserMessage);
    }

    activeRequestController = new AbortController();
    const requestTimeoutMs = requestTimeoutFor(activeProviderId, false);
    let requestTimedOut = false;
    const timeoutId = setTimeout(() => {
      requestTimedOut = true;
      activeRequestController?.abort();
    }, requestTimeoutMs);
    setWaitingState(true);
    const typing = addMsg('typing', `${petName} думает…`, {record:false});

    const state = providerState();
    state.model = modelSel.value || state.model;
    persistProviderSettings();
    const model = state.model;
    let completedModel = '';
    try{
      const result = await AI.complete(activeProviderId, state, {
        history: getRequestHistory(),
        temperature,
        maxTokens: ASSISTANT_CONFIG.answerTokenLimits[answerStyle] || ASSISTANT_CONFIG.answerTokenLimits.balanced,
        timeoutMs: requestTimeoutMs,
        signal: activeRequestController.signal
      });
      typing.remove();
      completedModel = result.model || model;
      const answer = result.text || '(пустой ответ)';
      addMsg('bot', answer);
      history.push({role:'model', parts:[{text: answer}]});
      for (let i = 0; i < history.length; i++){
        if (history[i].role === 'user'){
          history[i].parts = history[i].parts.map(part => part.inline_data ? {text: '[здесь было вложение]'} : part);
        }
      }
      setConnectionStatus('ready', connectionReadyText());
      connectionStatus.title = `${AI.providerLabel(activeProviderId)} · ответила ${completedModel}`;
    } catch(err){
      typing.remove();
      history.pop();
      if (requestTimedOut && err?.name === 'AbortError') err = timeoutError();
      addMsg('err', providerErrorMessage(err, model));
      setConnectionStatus('error', err.name === 'AbortError' ? 'Остановлено' : (err.name === 'TimeoutError' ? 'Нет ответа' : 'Ошибка API'));
      if (err.status === 404) loadModels({force:true});
    } finally {
      clearTimeout(timeoutId);
      activeRequestController = null;
      setWaitingState(false);
      if (completedModel) connectionStatus.title = `${AI.providerLabel(activeProviderId)} · ответила ${completedModel}`;
      inp.focus();
    }
  }

  savedSessions = safeJsonParse(localStorage.getItem(SAVED_SESSIONS_KEY) || '[]', []);
  if (!Array.isArray(savedSessions)) savedSessions = [];
  savedSessions = savedSessions.slice(0, BACKUP_CONFIG.maxSavedSessions);
  renderSavedSessionsList();

  const importedCurrentChat = safeJsonParse(localStorage.getItem('imported_current_chat') || 'null', null);
  localStorage.removeItem('imported_current_chat');
  if (importedCurrentChat && typeof importedCurrentChat === 'object'){
    history = Array.isArray(importedCurrentChat.history) ? importedCurrentChat.history : [];
    (Array.isArray(importedCurrentChat.messages) ? importedCurrentChat.messages : []).forEach(message => {
      if (message && typeof message.text === 'string') addMsg(message.type, message.text);
    });
  }
  showEmptyState();

  savedSessionsList.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === 'restore') restoreSavedSession(id);
    if (action === 'delete') {
      savedSessions = savedSessions.filter(item => item.id !== id);
      saveSessionsList();
      renderSavedSessionsList();
    }
  });

  // ---------- вложения файлов ----------
  const MAX_ATTACHMENTS = FILE_CONFIG.maxAttachments;
  const MAX_FILE_BYTES = FILE_CONFIG.maxFileBytes;
  const MAX_TOTAL_FILE_BYTES = FILE_CONFIG.maxTotalBytes;
  const MAX_TEXT_CHARS = FILE_CONFIG.maxTextCharacters;
  const TEXT_EXTENSIONS = new Set(['txt','md','csv','json','js','mjs','cjs','ts','tsx','jsx','html','css','py','java','c','h','cpp','hpp','cs','go','rs','php','rb','swift','kt','xml','yaml','yml','log']);

  function formatBytes(bytes){
    if (bytes < 1024) return `${bytes} Б`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
  }

  function readFileAsDataURL(file){
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Ошибка чтения файла'));
      reader.readAsDataURL(file);
    });
  }

  async function prepareAttachment(file){
    if (!file || file.size > MAX_FILE_BYTES) throw new Error(`«${file?.name || 'Файл'}» больше 10 МБ`);
    const mime = file.type || 'application/octet-stream';
    const extension = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
    const normalizedMime = extension === 'pdf' ? 'application/pdf' : mime;
    const isInline = normalizedMime.startsWith('image/') || normalizedMime === 'application/pdf';
    const isText = mime.startsWith('text/') || ['application/json','application/xml','application/javascript'].includes(mime) || TEXT_EXTENSIONS.has(extension);
    if (isInline){
      const dataUrl = await readFileAsDataURL(file);
      const data = dataUrl.split(',')[1];
      if (!data) throw new Error(`Не удалось прочитать «${file.name}»`);
      return {id:`${Date.now()}-${Math.random()}`,name:file.name,size:file.size,mime:normalizedMime,kind:'inline',data};
    }
    if (!isText) throw new Error(`Формат «${file.name}» пока не поддерживается`);
    let text = await file.text();
    if (text.length > MAX_TEXT_CHARS) text = text.slice(0, MAX_TEXT_CHARS) + '\n\n[Файл обрезан до 300 000 символов]';
    return {id:`${Date.now()}-${Math.random()}`,name:file.name,size:file.size,mime,kind:'text',text};
  }

  function renderAttachmentChips(){
    attachmentChips.replaceChildren();
    attachmentChips.classList.toggle('has-files', pendingAttachments.length > 0);
    for (const attachment of pendingAttachments){
      const chip = document.createElement('div');
      chip.className = 'attachment-chip';
      const name = document.createElement('span');
      name.textContent = attachment.name;
      name.title = attachment.name;
      const size = document.createElement('small');
      size.textContent = formatBytes(attachment.size);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Удалить ${attachment.name}`);
      remove.addEventListener('click', () => {
        pendingAttachments = pendingAttachments.filter(item => item.id !== attachment.id);
        renderAttachmentChips();
      });
      chip.append(name, size, remove);
      attachmentChips.appendChild(chip);
    }
  }

  async function addFiles(fileList){
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const room = Math.max(0, MAX_ATTACHMENTS - pendingAttachments.length);
    if (!room){ showToast('Можно приложить не больше 5 файлов'); return; }
    let totalBytes = pendingAttachments.reduce((sum, item) => sum + item.size, 0);
    for (const file of files.slice(0, room)){
      if (totalBytes + file.size > MAX_TOTAL_FILE_BYTES){
        showToast('Общий размер вложений не должен превышать 20 МБ', 3200);
        continue;
      }
      try{
        pendingAttachments.push(await prepareAttachment(file));
        totalBytes += file.size;
      } catch(error){ showToast(error.message, 3200); }
    }
    if (files.length > room) showToast('Часть файлов не добавлена: максимум 5 вложений');
    renderAttachmentChips();
    inp.focus();
  }

  btnAttach.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    await addFiles(fileInput.files);
    fileInput.value = '';
  });
  ['dragenter','dragover'].forEach(type => chat.addEventListener(type, event => {
    event.preventDefault();
    if (event.dataTransfer?.types?.includes('Files')) chat.classList.add('drag-files');
  }));
  ['dragleave','drop'].forEach(type => chat.addEventListener(type, event => {
    event.preventDefault();
    if (type === 'drop' && event.dataTransfer?.files?.length) addFiles(event.dataTransfer.files);
    if (type === 'dragleave' && event.relatedTarget && chat.contains(event.relatedTarget)) return;
    chat.classList.remove('drag-files');
  }));

  // ---------- скриншот экрана для AI-модели ----------
  let pendingShot = null; // base64 jpeg
  const shotChip = document.getElementById('shotChip');
  const btnShot  = document.getElementById('btnShot');

  async function captureScreen(){
    try{
      if (electronAPI) await electronAPI.prepareScreenshot(); // спрятать шарик и чат из кадра
      const stream = await navigator.mediaDevices.getDisplayMedia({video: true, audio: false});
      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();
      await new Promise(r => setTimeout(r, 120)); // дать кадру прогрузиться
      const maxW = 1280;
      const scale = Math.min(1, maxW / video.videoWidth);
      const canvas = document.createElement('canvas');
      canvas.width  = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      stream.getTracks().forEach(tr => tr.stop());
      if (electronAPI) await electronAPI.finishScreenshot();
      return canvas.toDataURL('image/jpeg', 0.72).split(',')[1];
    }catch(e){
      if (electronAPI) await electronAPI.finishScreenshot();
      return null;
    }
  }

  btnShot.addEventListener('click', async () => {
    btnShot.disabled = true;
    const shot = await captureScreen();
    btnShot.disabled = false;
    if (shot){
      pendingShot = shot;
      shotChip.style.display = 'flex';
      inp.placeholder = 'Спроси про экран...';
      inp.focus();
    } else {
      addMsg('err', 'Не получилось снять экран.');
    }
  });
  document.getElementById('shotDrop').addEventListener('click', () => {
    pendingShot = null;
    shotChip.style.display = 'none';
    inp.placeholder = 'Спроси что-нибудь...';
  });

  function autoResizeInput(){
    inp.style.height = '38px';
    inp.style.height = Math.min(112, Math.max(38, inp.scrollHeight)) + 'px';
  }

  sendBtn.addEventListener('click', send);
  inp.addEventListener('input', autoResizeInput);
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); send(); }
  });

  document.querySelectorAll('.quick-prompt').forEach(button => {
    button.addEventListener('click', () => {
      inp.value = button.dataset.prompt || '';
      autoResizeInput();
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    });
  });

  msgsEl.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    event.preventDefault();
    const url = link.href;
    if (electronAPI) electronAPI.openExternal(url);
    else window.open(url, '_blank', 'noopener,noreferrer');
  });

  document.getElementById('btnClose').addEventListener('click', closeChat);
  btnNewChat.addEventListener('click', () => newChat({confirmClear:true}));
  newChatSettingsBtn.addEventListener('click', () => newChat({confirmClear:true}));

  function selectSettingsTab(name){
    document.querySelectorAll('[data-settings-tab]').forEach(button => {
      const active = button.dataset.settingsTab === name;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('[data-settings-page]').forEach(page => {
      page.classList.toggle('active', page.dataset.settingsPage === name);
    });
  }

  document.querySelectorAll('[data-settings-tab]').forEach(button => {
    button.addEventListener('click', () => {
      const tab = button.dataset.settingsTab;
      const assistantWasActive = document.querySelector('[data-settings-page="assistant"]')?.classList.contains('active');
      if (assistantWasActive && tab !== 'assistant') captureProviderEditor();
      selectSettingsTab(tab);
      if (tab === 'assistant') {
        renderProviderEditor(editorProviderId || activeProviderId, {load:true});
      }
    });
  });

  function closeSettings(){
    const wasOpen = keyPane.classList.contains('show');
    keyPane.classList.remove('show');
    chat.classList.remove('settings-mode');
    if (wasOpen){
      providerSettings = loadProviderSettings();
      activeProviderId = PROVIDER_DEFINITIONS[localStorage.getItem(PROVIDER_STORE)]
        ? localStorage.getItem(PROVIDER_STORE)
        : ASSISTANT_CONFIG.defaultProvider;
      openrouterFreeOnly = localStorage.getItem(OPENROUTER_FREE_STORE) !== '0';
      editorProviderId = activeProviderId;
      providerSettingsDirty = false;
      syncActiveModelControls();
      updateConnectionStatus();
    }
    if (wasOpen && chatOpen){
      applyPanelSize(false);
      if (chatPinned) placeChat(); else clampPanelPosition();
    }
  }

  async function refreshSystemSettings(){
    if (!electronAPI){
      alwaysOnTopToggle.disabled = true;
      startupToggle.disabled = true;
      return;
    }
    try{
      const settings = await electronAPI.getSystemSettings();
      alwaysOnTopToggle.checked = Boolean(settings.alwaysOnTop);
      startupToggle.checked = Boolean(settings.launchAtStartup);
    }catch(_){
      showToast('Не удалось прочитать системные настройки');
    }
  }

  function providerEditorSnapshot(){
    return {
      apiKey: keyInp.value.trim(),
      model: modelIdInp.value.trim(),
      baseUrl: providerBaseUrlInp.value.trim(),
      folderId: yandexFolderInp.value.trim()
    };
  }

  function captureProviderEditor(){
    if (!editorProviderId) return;
    providerSettings[editorProviderId] = {
      ...defaultProviderState(editorProviderId),
      ...providerState(editorProviderId),
      ...providerEditorSnapshot()
    };
  }

  function markProviderDirty(){
    providerSettingsDirty = true;
    apiStatus.textContent = 'Есть несохранённые изменения';
    apiStatus.classList.add('dirty');
    keyInp.classList.add('dirty');
  }

  function renderProviderEditor(providerId, {load = true} = {}){
    editorProviderId = PROVIDER_DEFINITIONS[providerId] ? providerId : activeProviderId;
    const definition = providerDefinition(editorProviderId);
    const state = providerState(editorProviderId);
    providerSel.value = editorProviderId;
    providerDescription.textContent = definition.description || '';
    keyInp.value = state.apiKey || '';
    keyInp.placeholder = definition.keyPlaceholder || 'API-ключ';
    keyInp.disabled = editorProviderId === 'ollama';
    apiToggle.disabled = keyInp.disabled;
    providerKeyLabel.textContent = definition.requiresKey === false ? 'API-ключ — необязательно' : `API-ключ ${definition.label || ''}`;
    providerKeyLink.href = definition.keyUrl || '#';
    providerKeyLink.textContent = editorProviderId === 'ollama' ? 'Скачать Ollama' : 'Получить ключ';
    providerKeyLink.classList.toggle('settings-hidden', !definition.keyUrl);

    providerBaseUrlRow.classList.toggle('settings-hidden', !['yandex','ollama','custom'].includes(editorProviderId));
    providerBaseUrlInp.value = state.baseUrl || definition.baseUrl || '';
    yandexFolderRow.classList.toggle('settings-hidden', editorProviderId !== 'yandex');
    yandexFolderInp.value = state.folderId || '';
    openrouterFreeRow.classList.toggle('settings-hidden', editorProviderId !== 'openrouter');
    openrouterFreeToggle.checked = openrouterFreeOnly;
    modelIdInp.value = state.model || definition.defaultModel || '';
    modelIdInp.placeholder = definition.defaultModel || 'ID модели';
    modelHelp.textContent = editorProviderId === 'openrouter'
      ? 'Список загружается из OpenRouter. Для стабильного характера можно закрепить конкретную модель вместо openrouter/free.'
      : editorProviderId === 'yandex'
        ? 'Можно указать короткий ID модели или полный URI gpt://…'
        : 'Модель также можно переключать в верхней панели чата.';

    keyInp.type = 'password';
    apiToggle.textContent = 'Показать';
    apiStatus.textContent = providerSettingsDirty ? 'Есть несохранённые изменения' : 'Нет изменений';
    apiStatus.classList.toggle('dirty', providerSettingsDirty);
    keyInp.classList.toggle('dirty', providerSettingsDirty);
    populateModelControls([], modelIdInp.value, {updateHeader:false, updateEditor:true});
    if (load) loadModels({providerId:editorProviderId,state,force:true,updateHeader:editorProviderId === activeProviderId,updateEditor:true});
  }

  function openSettings(tab = 'appearance'){
    editorProviderId = activeProviderId;
    providerSettingsDirty = false;
    renderProviderEditor(editorProviderId, {load:tab === 'assistant'});
    syncSettingsInputs();
    selectSettingsTab(tab);
    keyPane.classList.add('show');
    chat.classList.add('settings-mode');
    applyPanelSize(true);
    if (chatPinned) placeChat(); else clampPanelPosition();
    document.querySelector('.settings-scroll')?.scrollTo({top:0});
    refreshSystemSettings();
    keyInp.blur();
  }

  document.getElementById('btnSettings').addEventListener('click', () => openSettings());
  document.getElementById('keyClose').addEventListener('click', closeSettings);
  saveSessionBtn.addEventListener('click', saveCurrentSession);

  [keyInp, modelIdInp, providerBaseUrlInp, yandexFolderInp].forEach(input => input.addEventListener('input', markProviderDirty));

  providerSel.addEventListener('change', () => {
    captureProviderEditor();
    renderProviderEditor(providerSel.value, {load:true});
    markProviderDirty();
  });

  openrouterFreeToggle.addEventListener('change', async () => {
    openrouterFreeOnly = openrouterFreeToggle.checked;
    markProviderDirty();
    if (editorProviderId === 'openrouter') await loadModels({providerId:'openrouter',state:providerState('openrouter'),force:true,updateHeader:activeProviderId === 'openrouter',updateEditor:true});
  });

  modelIdInp.addEventListener('change', () => {
    if (editorProviderId === activeProviderId){
      const value = modelIdInp.value.trim();
      populateModelControls([], value, {updateHeader:true,updateEditor:true});
    }
  });

  apiToggle.addEventListener('click', () => {
    const reveal = keyInp.type === 'password';
    keyInp.type = reveal ? 'text' : 'password';
    apiToggle.textContent = reveal ? 'Скрыть' : 'Показать';
  });

  modelsRefresh.addEventListener('click', async () => {
    captureProviderEditor();
    const models = await loadModels({providerId:editorProviderId,state:providerState(editorProviderId),force:true,updateHeader:editorProviderId === activeProviderId,updateEditor:true});
    showToast(models.length ? `Загружено моделей: ${models.length}` : 'Список моделей не получен');
  });

  apiTest.addEventListener('click', async () => {
    captureProviderEditor();
    const state = providerState(editorProviderId);
    apiTest.disabled = true;
    apiTest.textContent = 'Проверяю…';
    apiStatus.textContent = 'Проверка…';
    try{
      const result = await AI.testConnection(editorProviderId, state, {timeoutMs:20000});
      apiStatus.textContent = providerSettingsDirty ? 'Подключение работает — сохраните изменения' : 'Подключение работает';
      apiStatus.classList.toggle('dirty', providerSettingsDirty);
      keyInp.classList.toggle('dirty', providerSettingsDirty);
      if (Array.isArray(result.models) && result.models.length){
        populateModelControls(result.models, state.model, {updateHeader:editorProviderId === activeProviderId,updateEditor:true});
      }
      showToast(`${AI.providerLabel(editorProviderId)}: ${result.message}`);
    }catch(error){
      apiStatus.textContent = 'Ошибка подключения';
      apiStatus.classList.add('dirty');
      showToast(providerErrorMessage(error, state.model), 4200);
    }finally{
      apiTest.disabled = false;
      apiTest.textContent = 'Проверить';
    }
  });

  sizeRange.addEventListener('input', () => {
    sizeValue.textContent = `${normalizePetSize(sizeRange.value)} px`;
  });
  uiScaleRange.addEventListener('input', () => {
    uiScaleValue.textContent = `${uiScaleRange.value}%`;
  });
  temperatureRange.addEventListener('input', () => {
    temperatureValue.textContent = Number(temperatureRange.value).toFixed(1);
  });

  alwaysOnTopToggle.addEventListener('change', async () => {
    if (!electronAPI) return;
    alwaysOnTopToggle.checked = await electronAPI.setAlwaysOnTop(alwaysOnTopToggle.checked);
    showToast(alwaysOnTopToggle.checked ? 'Режим «поверх окон» включён' : 'Обычный режим окна включён');
  });
  startupToggle.addEventListener('change', async () => {
    if (!electronAPI) return;
    startupToggle.checked = await electronAPI.setLaunchAtStartup(startupToggle.checked);
    showToast(startupToggle.checked ? 'Автозапуск включён' : 'Автозапуск выключен');
  });
  musicToggle.addEventListener('change', async () => {
    await setMusicEnabled(musicToggle.checked);
    musicToggle.checked = musicPref;
  });
  splatToggle.addEventListener('change', () => {
    if (splatToggle.checked !== splatOnUp) toggleSplat();
    splatToggle.checked = splatOnUp;
  });
  ambientToggle.addEventListener('change', () => {
    ambientEnabled = ambientToggle.checked;
    localStorage.setItem(AMBIENT_KEY, ambientEnabled ? '1' : '0');
    scheduleNextAmbient();
  });
  ambientFrequencySel.addEventListener('change', () => {
    ambientFrequency = ['rare','normal','often'].includes(ambientFrequencySel.value) ? ambientFrequencySel.value : 'normal';
    localStorage.setItem(AMBIENT_FREQUENCY_KEY, ambientFrequency);
    scheduleNextAmbient();
  });

  document.getElementById('keySave').addEventListener('click', () => {
    captureProviderEditor();
    activeProviderId = PROVIDER_DEFINITIONS[providerSel.value] ? providerSel.value : activeProviderId;
    const activeState = providerState();
    activeState.model = activeState.model || providerDefinition().defaultModel || '';
    persistProviderSettings();

    themePreference = ['system','dark','light'].includes(themeSel.value) ? themeSel.value : 'system';
    uiScale = Math.min(1.2, Math.max(0.85, Number(uiScaleRange.value) / 100));
    reduceMotion = Boolean(reduceMotionToggle.checked);
    temperature = Math.min(1, Math.max(0, Number(temperatureRange.value)));
    answerStyle = ['brief','balanced','detailed'].includes(answerStyleSel.value) ? answerStyleSel.value : ASSISTANT_CONFIG.defaultAnswerStyle;
    ambientEnabled = ambientToggle.checked;
    ambientFrequency = ['rare','normal','often'].includes(ambientFrequencySel.value) ? ambientFrequencySel.value : 'normal';

    localStorage.setItem(THEME_KEY, themePreference);
    localStorage.setItem(UI_SCALE_KEY, String(uiScale));
    localStorage.setItem('reduce_motion', reduceMotion ? '1' : '0');
    localStorage.setItem(TEMPERATURE_KEY, String(temperature));
    localStorage.setItem(ANSWER_STYLE_KEY, answerStyle);
    localStorage.setItem(AMBIENT_KEY, ambientEnabled ? '1' : '0');
    localStorage.setItem(AMBIENT_FREQUENCY_KEY, ambientFrequency);
    scheduleNextAmbient();

    applyInterfacePreferences();
    applyPetSettings({
      name: normalizePetName(nameInp.value),
      size: normalizePetSize(sizeRange.value),
      color: normalizePetColor(colorInp.value)
    });
    syncPetPersonaInHistory();
    syncSettingsInputs();

    modelsLoadedSignature = '';
    syncActiveModelControls();
    loadModels({force:true});
    updateConnectionStatus();
    providerSettingsDirty = false;
    apiStatus.textContent = 'Сохранено';
    apiStatus.classList.remove('dirty');
    keyInp.classList.remove('dirty');
    showToast('Настройки сохранены');
  });

  function createBackup(){
    return {
      format: BACKUP_CONFIG.format,
      version: BACKUP_CONFIG.version,
      exportedAt: new Date().toISOString(),
      note: 'API-ключ намеренно не включён',
      settings: {
        petName,
        petSize,
        petColor,
        themePreference,
        uiScale,
        reduceMotion,
        temperature,
        answerStyle,
        splatOnUp,
        musicPref,
        aiProvider: activeProviderId,
        aiProviders: Object.fromEntries(Object.entries(providerSettings).map(([id, value]) => [id, {
          model: value.model || '',
          baseUrl: value.baseUrl || providerDefinition(id).baseUrl || '',
          folderId: value.folderId || ''
        }])),
        openrouterFreeOnly,
        model: modelSel.value,
        outfit,
        petStyle,
        ambientEnabled,
        ambientFrequency,
        chatPanelSize,
        settingsPanelSize
      },
      savedSessions,
      currentChat: { messages: sessionMessages, history }
    };
  }

  async function exportBackup(){
    const data = JSON.stringify(createBackup(), null, 2);
    const fileName = `${BACKUP_CONFIG.filePrefix}-${new Date().toISOString().slice(0,10)}.json`;
    try{
      if (electronAPI){
        const result = await electronAPI.saveJsonFile({defaultName:fileName, data});
        if (!result.canceled) showToast('Резервная копия сохранена');
      }else{
        const blob = new Blob([data], {type:'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = fileName; a.click();
        URL.revokeObjectURL(url);
      }
    }catch(error){
      showToast('Не удалось сохранить копию: ' + error.message, 3500);
    }
  }

  async function pickBackupText(){
    if (electronAPI){
      const result = await electronAPI.openJsonFile();
      return result.canceled ? null : result.data;
    }
    return new Promise(resolve => {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = '.json,application/json';
      input.addEventListener('change', async () => resolve(input.files?.[0] ? await input.files[0].text() : null), {once:true});
      input.click();
    });
  }

  async function importBackup(){
    try{
      const raw = await pickBackupText();
      if (!raw) return;
      const backup = JSON.parse(raw);
      if (!['mascot-backup', BACKUP_CONFIG.format].includes(backup.format) || !backup.settings) throw new Error('неизвестный формат файла');
      if (!window.confirm('Импортировать настройки и диалоги из резервной копии? Текущие данные будут заменены.')) return;

      const settings = backup.settings;
      localStorage.setItem(PET_NAME_KEY, normalizePetName(settings.petName));
      localStorage.setItem(PET_SIZE_KEY, String(normalizePetSize(settings.petSize)));
      localStorage.setItem(PET_COLOR_KEY, normalizePetColor(settings.petColor));
      localStorage.setItem(THEME_KEY, ['system','dark','light'].includes(settings.themePreference) ? settings.themePreference : 'system');
      localStorage.setItem(UI_SCALE_KEY, String(Math.min(1.2, Math.max(0.85, Number(settings.uiScale) || 1))));
      localStorage.setItem('reduce_motion', settings.reduceMotion ? '1' : '0');
      localStorage.setItem(TEMPERATURE_KEY, String(Math.min(1, Math.max(0, Number(settings.temperature) || ASSISTANT_CONFIG.defaultTemperature))));
      localStorage.setItem(ANSWER_STYLE_KEY, ['brief','balanced','detailed'].includes(settings.answerStyle) ? settings.answerStyle : ASSISTANT_CONFIG.defaultAnswerStyle);
      localStorage.setItem('splat_on_up', settings.splatOnUp === false ? '0' : '1');
      localStorage.setItem('music_detect', settings.musicPref === false ? '0' : '1');
      const importedProviders = {};
      const currentProviderSettings = loadProviderSettings();
      for (const providerId of Object.keys(PROVIDER_DEFINITIONS)){
        const imported = settings.aiProviders?.[providerId] || {};
        importedProviders[providerId] = {
          ...defaultProviderState(providerId),
          ...currentProviderSettings[providerId],
          model: String(imported.model || currentProviderSettings[providerId]?.model || defaultProviderState(providerId).model || ''),
          baseUrl: String(imported.baseUrl || currentProviderSettings[providerId]?.baseUrl || defaultProviderState(providerId).baseUrl || ''),
          folderId: String(imported.folderId || currentProviderSettings[providerId]?.folderId || ''),
          apiKey: currentProviderSettings[providerId]?.apiKey || ''
        };
      }
      let importedProviderId = PROVIDER_DEFINITIONS[settings.aiProvider] ? settings.aiProvider : '';
      if (!importedProviderId && settings.model){
        importedProviderId = 'gemini';
        importedProviders.gemini.model = String(settings.model);
      }
      if (!importedProviderId) importedProviderId = ASSISTANT_CONFIG.defaultProvider;
      localStorage.setItem(PROVIDER_SETTINGS_STORE, JSON.stringify(importedProviders));
      localStorage.setItem(PROVIDER_STORE, importedProviderId);
      localStorage.setItem(OPENROUTER_FREE_STORE, settings.openrouterFreeOnly === false ? '0' : '1');
      if (settings.outfit) localStorage.setItem('outfit', JSON.stringify(settings.outfit));
      localStorage.setItem(PET_STYLE_KEY, MASCOT_CONFIG.styles.includes(settings.petStyle) ? settings.petStyle : MASCOT_CONFIG.defaultStyle);
      localStorage.setItem(AMBIENT_KEY, settings.ambientEnabled === false ? '0' : '1');
      localStorage.setItem(AMBIENT_FREQUENCY_KEY, ['rare','normal','often'].includes(settings.ambientFrequency) ? settings.ambientFrequency : 'normal');
      if (settings.chatPanelSize) localStorage.setItem(CHAT_SIZE_KEY, JSON.stringify(settings.chatPanelSize));
      if (settings.settingsPanelSize) localStorage.setItem(SETTINGS_SIZE_KEY, JSON.stringify(settings.settingsPanelSize));
      localStorage.setItem(SAVED_SESSIONS_KEY, JSON.stringify(Array.isArray(backup.savedSessions) ? backup.savedSessions.slice(0, BACKUP_CONFIG.maxSavedSessions) : []));
      localStorage.setItem('imported_current_chat', JSON.stringify(backup.currentChat || {}));
      window.location.reload();
    }catch(error){
      showToast('Импорт не выполнен: ' + error.message, 3500);
    }
  }

  exportDataBtn.addEventListener('click', exportBackup);
  importDataBtn.addEventListener('click', importBackup);
  resetDataBtn.addEventListener('click', () => {
    if (!window.confirm('Удалить все локальные настройки, API-ключ и сохранённые диалоги?')) return;
    disableMusic();
    localStorage.clear();
    window.location.reload();
  });
  resetPanelSizeBtn.addEventListener('click', () => {
    chatPanelSize = {width:PANEL_CONFIG.chat.width,height:PANEL_CONFIG.chat.height};
    settingsPanelSize = {width:PANEL_CONFIG.settings.width,height:PANEL_CONFIG.settings.height};
    localStorage.removeItem(CHAT_SIZE_KEY);
    localStorage.removeItem(SETTINGS_SIZE_KEY);
    applyPanelSize(keyPane.classList.contains('show'));
    if (chatPinned) placeChat(); else clampPanelPosition();
    showToast('Размеры панелей сброшены');
  });

  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'Space'){
      e.preventDefault();
      if (hidden) doShow();
      openQuickAsk();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'){
      e.preventDefault();
      if (hidden) doShow();
      if (!chatOpen) openChat();
      closeSettings();
      inp.focus();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n'){
      e.preventDefault();
      if (hidden) doShow();
      if (!chatOpen) openChat();
      newChat({confirmClear:true});
      return;
    }
    if (e.key === 'Escape'){
      if (waiting){
        stopGeneration();
      } else if (quickWaiting && quickRequestController){
        quickRequestController.abort();
      } else if (quickOpen){
        closeQuickAsk();
      } else if (speechOpen){
        closePetSpeech();
      } else if (keyPane && keyPane.classList.contains('show')){
        closeSettings();
      } else if (ctxOpen) closeCtx();
      else if (wardOpen) closeWard();
      else if (chatOpen) closeChat();
    }
  });

  applyPetSettings({ name: petName, size: petSize, color: petColor });
  applyPetStyle(petStyle);
  syncSettingsInputs();
  updateConnectionStatus();

  // ---------- контекстное меню ----------
  let ctxOpen = false;

  function ctxItem(label, fn, cls){
    const b = document.createElement('button');
    b.className = 'ctx-item' + (cls ? ' ' + cls : '');
    b.textContent = label;
    b.addEventListener('click', () => { closeCtx(); fn(); });
    return b;
  }
  function ctxSep(){
    const d = document.createElement('div');
    d.className = 'ctx-sep';
    return d;
  }

  function openCtx(){
    closeQuickAsk();
    closePetSpeech();
    ctx.innerHTML = '';
    if (hidden){
      ctx.appendChild(ctxItem('Показать', doShow));
    } else {
      ctx.appendChild(ctxItem('Быстрый вопрос', openQuickAsk));
      ctx.appendChild(ctxItem(chatOpen ? 'Закрыть чат' : 'Открыть чат', () => {
        if (chatOpen) closeChat(); else openChat();
      }));
      ctx.appendChild(ctxItem('Новый чат', () => { if (!chatOpen) openChat(); newChat({confirmClear:true}); }));
      ctx.appendChild(ctxItem('Настройки', () => { if (!chatOpen) openChat(); openSettings(); }));
      ctx.appendChild(ctxItem('Гардероб', openWard));
      ctx.appendChild(ctxItem('Скрыть', doHide));
      ctx.appendChild(ctxSep());
      ctx.appendChild(ctxItem(
        splatOnUp ? 'Бросок вверх: разбивается ✓' : 'Бросок вверх: отпрыгивает',
        toggleSplat));
      ctx.appendChild(ctxItem(
        musicDetect ? 'Слушать музыку: вкл ✓' : 'Слушать музыку: выкл',
        toggleMusic));
    }
    ctx.appendChild(ctxSep());
    ctx.appendChild(ctxItem('Выход из программы', () => {
      if (electronAPI) electronAPI.quit();
    }, 'danger'));

    const ax = hidden ? hiddenAt.x : pos.x;
    const ay = (hidden ? hiddenAt.y : pos.y) - HIT - 12;
    ctx.style.left = Math.max(105, Math.min(innerWidth - 105, ax)) + 'px';
    ctx.style.top  = Math.max(150, ay) + 'px';
    ctx.classList.add('open');
    ctxOpen = true;
  }
  function closeCtx(){
    ctx.classList.remove('open');
    ctxOpen = false;
  }

  function doHide(){
    if (hidden || mode !== 'spring') return;
    hidden = true;
    hiddenAt = {x: pos.x, y: pos.y};
    closeChat();
    closeWard();
    closeQuickAsk();
    closePetSpeech();
    pushState();
  }
  function doShow(){
    if (!hidden) return;
    hidden = false;
    pos = {x: hiddenAt.x, y: hiddenAt.y};
    vel = {x: 0, y: 0};
    setEyeState('happy', 800);
    pushState();
  }
  function toggleSplat(){
    splatOnUp = !splatOnUp;
    localStorage.setItem('splat_on_up', splatOnUp ? '1' : '0');
    if (splatToggle) splatToggle.checked = splatOnUp;
    pushState();
    showToast(splatOnUp ? 'Бросок вверх: разбивается' : 'Бросок вверх: отскакивает');
  }
  async function setMusicEnabled(enabled){
    if (!enabled){
      musicPref = false;
      musicRetryOnGesture = false;
      localStorage.setItem('music_detect', '0');
      disableMusic();
      showToast('Реакция на музыку выключена');
    } else {
      const ok = musicDetect || await enableMusic();
      musicPref = ok;
      localStorage.setItem('music_detect', ok ? '1' : '0');
      if (!ok) showToast('Не удалось получить доступ к системному звуку', 3200);
      else showToast('Реакция на музыку включена');
    }
    if (musicToggle) musicToggle.checked = musicPref;
  }

  async function toggleMusic(){
    await setMusicEnabled(!musicDetect);
  }

  // команды из иконки в трее
  if (electronAPI){
    electronAPI.onCommand((c) => {
      if (c === 'toggle-visible'){ hidden ? doShow() : doHide(); }
      else if (c === 'show'){ if (hidden) doShow(); }
      else if (c === 'quick'){ if (hidden) doShow(); openQuickAsk(); }
      else if (c === 'chat'){ if (chatOpen) closeChat(); else { if (hidden) doShow(); openChat(); } }
      else if (c === 'new-chat'){ if (hidden) doShow(); openChat(); newChat({confirmClear:true}); }
      else if (c === 'settings'){ if (hidden) doShow(); openChat(); openSettings(); }
      else if (c === 'ward'){ if (hidden) doShow(); openWard(); }
      else if (c === 'splat'){ toggleSplat(); syncSettingsInputs(); }
      else if (c === 'music'){ toggleMusic(); }
    });
    pushState();
  }

  wrap.addEventListener('contextmenu', e => {
    e.preventDefault();
    e.stopPropagation();
    if (mode !== 'spring' || hidden) return;
    openCtx();
  });

  addEventListener('contextmenu', e => {
    if (hidden && Math.hypot(e.clientX - hiddenAt.x, e.clientY - hiddenAt.y) < HIT + 16){
      e.preventDefault();
      openCtx();
    }
  });

  addEventListener('pointerdown', e => {
    if (ctxOpen && !ctx.contains(e.target)) closeCtx();
    if (wardOpen && !ward.contains(e.target) && !ctx.contains(e.target) && e.target !== wrap && !wrap.contains(e.target)) closeWard();
    if (quickOpen && !quickAsk.contains(e.target) && e.target !== wrap && !wrap.contains(e.target)) closeQuickAsk();
  }, true);

  // ---------- самостоятельные действия ----------
  const AMBIENT_PHRASES = [
    'Я тут, если что 👀',
    'Неплохо идёт!',
    'Маленькая пауза тоже полезна.',
    'Я охраняю рабочий стол.',
    'Не забудь сохранить работу.',
    'Потянуться бы…'
  ];

  function ambientDelay(){
    const ranges = {rare:[90000,150000],normal:[50000,95000],often:[28000,55000]};
    const [min,max] = ranges[ambientFrequency] || ranges.normal;
    return min + Math.random() * (max - min);
  }

  function scheduleNextAmbient(){
    nextAmbientAt = now() + ambientDelay();
  }

  function startAmbientAction(t){
    const actions = ['wave','bounce','peek','comment'];
    ambientAction = actions[Math.floor(Math.random() * actions.length)];
    ambientUntil = t + (ambientAction === 'comment' ? 4300 : 2200);
    if (ambientAction === 'comment'){
      showPetSpeech(AMBIENT_PHRASES[Math.floor(Math.random() * AMBIENT_PHRASES.length)], {ambient:true});
      setTimeout(() => {
        if (petSpeech.classList.contains('ambient')) closePetSpeech();
      }, 4200);
    } else if (ambientAction === 'wave') {
      setEyeState('happy', 1900);
      spawnParticle('heart', '•', pos.x + HIT, pos.y - HIT * .6);
    } else if (ambientAction === 'bounce') {
      setEyeState('happy', 1400);
    } else {
      setEyeState('surprised', 900);
    }
    scheduleNextAmbient();
  }
  scheduleNextAmbient();
  chat.addEventListener('pointerdown', () => { lastPetInteraction = now(); }, true);
  ward.addEventListener('pointerdown', () => { lastPetInteraction = now(); }, true);

  // ---------- изменение размера панелей ----------
  chatResize.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const settingsMode = keyPane.classList.contains('show');
    const rect = chat.getBoundingClientRect();
    const start = {x:event.clientX,y:event.clientY,width:rect.width,height:rect.height};
    chat.classList.add('resizing');
    chatPinned = false;
    updatePin('chat');
    chatResize.setPointerCapture(event.pointerId);
    const move = moveEvent => {
      const next = normalizePanelSize({
        width:start.width + moveEvent.clientX - start.x,
        height:start.height + moveEvent.clientY - start.y
      }, settingsMode);
      chat.style.width = next.width + 'px';
      chat.style.height = next.height + 'px';
      if (settingsMode) settingsPanelSize = next; else chatPanelSize = next;
      clampPanelPosition();
    };
    const finish = finishEvent => {
      chatResize.removeEventListener('pointermove', move);
      chatResize.removeEventListener('pointerup', finish);
      chatResize.removeEventListener('pointercancel', finish);
      try{ chatResize.releasePointerCapture(finishEvent.pointerId); }catch(_){}
      chat.classList.remove('resizing');
      localStorage.setItem(settingsMode ? SETTINGS_SIZE_KEY : CHAT_SIZE_KEY, JSON.stringify(settingsMode ? settingsPanelSize : chatPanelSize));
    };
    chatResize.addEventListener('pointermove', move);
    chatResize.addEventListener('pointerup', finish);
    chatResize.addEventListener('pointercancel', finish);
  });

  // ---------- моргание ----------
  function scheduleBlink(){
    const t = 1800 + Math.random()*3800;
    setTimeout(() => {
      if (!eyeState && !pressed && !sleeping && mode !== 'splat' &&
          now() > limpUntil && !musicPlaying){
        blinking = true;
        setTimeout(() => {
          blinking = false;
          if (Math.random() < 0.25){
            setTimeout(() => {
              if (!eyeState && !pressed && !sleeping && !musicPlaying){
                blinking = true;
                setTimeout(() => blinking = false, 110);
              }
            }, 140);
          }
        }, 110);
      }
      scheduleBlink();
    }, t);
  }
  scheduleBlink();

  // ---------- ввод ----------
  addEventListener('keydown', () => { lastDeviceActivity = now(); }, true);
  addEventListener('pointermove', e => {
    const t = now();
    const prevX = mouse.x, prevY = mouse.y;
    mouse.x = e.clientX; mouse.y = e.clientY;
    lastMouseMove = t;
    lastDeviceActivity = t;

    // скорость курсора при перетаскивании — по ней решаем, бросок это или перенос
    if (dragging){
      const dtm = Math.max(4, t - lastPtrT);
      const ix = (mouse.x - prevX) / dtm * 16.6;
      const iy = (mouse.y - prevY) / dtm * 16.6;
      pvel.x = pvel.x * 0.55 + ix * 0.45;
      pvel.y = pvel.y * 0.55 + iy * 0.45;
    }
    lastPtrT = t;

    if (sleeping){
      sleeping = false;
      setEyeState('surprised', 700);
      vel.y -= 6;
    }

    const over = Math.hypot(mouse.x - pos.x, mouse.y - pos.y) < HIT + 8;
    if (over && !pressed && t > petCooldown && mode === 'spring' && !hidden){
      const dir = Math.sign(mouse.x - prevX);
      if (dir !== 0){
        if (petLastDir !== 0 && dir !== petLastDir){
          if (t - petWindow > 1200){ petFlips = 0; }
          petFlips++;
          petWindow = t;
        }
        petLastDir = dir;
      }
      if (petFlips >= 4){
        petFlips = 0;
        petCooldown = t + 1800;
        setEyeState('happy', 1200);
        for (let i = 0; i < 3; i++){
          setTimeout(() => spawnParticle('heart', '\u2665',
            pos.x + (Math.random()-0.5)*44,
            pos.y - HIT - 4 + (Math.random()-0.5)*12), i*160);
        }
      }
    } else if (!over){
      petFlips = 0; petLastDir = 0;
    }
  });

  wrap.addEventListener('dblclick', e => {
    e.preventDefault();
    clearTimeout(petClickTimer);
    petClickTimer = 0;
    closeQuickAsk();
    if (!chatOpen) openChat();
  });

  wrap.addEventListener('pointerdown', e => {
    e.preventDefault();
    lastPetInteraction = now();
    if (e.button !== 0) return;
    if (mode === 'splat') return;
    wrap.setPointerCapture(e.pointerId);
    dragging = true; pressed = true;
    mode = 'spring';
    wrap.classList.add('grabbing');
    pressStart = now();
    pressPos = {x:e.clientX, y:e.clientY};
    grabbedAt = {x: pos.x, y: pos.y};
    dragOffset = {x: e.clientX - pos.x, y: e.clientY - pos.y};
    mouse.x = e.clientX; mouse.y = e.clientY;
    pvel.x = 0; pvel.y = 0;
    lastPtrT = now();
  });

  addEventListener('pointerup', e => {
    if (!dragging && !pressed) return;
    const dt = now() - pressStart;
    const moved = Math.hypot(e.clientX - pressPos.x, e.clientY - pressPos.y);
    dragging = false; pressed = false;
    wrap.classList.remove('grabbing');

    // бросок распознаём по скорости самого курсора в момент отпускания —
    // так гораздо чувствительнее, чем по скорости шарика
    const fling = Math.hypot(pvel.x, pvel.y);

    if (dt < 260 && moved < 8){
      lastPetInteraction = now();
      setEyeState('happy', 700);
      if (petClickTimer){
        clearTimeout(petClickTimer);
        petClickTimer = 0;
        closeQuickAsk();
        if (!chatOpen) openChat();
      } else {
        petClickTimer = setTimeout(() => {
          petClickTimer = 0;
          if (quickOpen) closeQuickAsk(); else openQuickAsk();
        }, 280);
      }
    } else if (fling > 7){
      // швырнул: передаём шарику скорость руки
      const cap = 42;
      vel.x = Math.max(-cap, Math.min(cap, pvel.x * 1.15));
      vel.y = Math.max(-cap, Math.min(cap, pvel.y * 1.15));
      mode = 'free';
      freeStart = now();
      ceilingY = (vel.y < -6 && splatOnUp) ? grabbedAt.y : null;
      setEyeState('surprised', 550);
    } else if (moved >= 8){
      // просто перетащил = живёт теперь тут
      home = clampHome(pos.x, pos.y);
      mode = 'spring';
    }
  });

  addEventListener('pointercancel', () => {
    dragging = false; pressed = false;
    wrap.classList.remove('grabbing');
  });

  addEventListener('resize', () => {
    home = clampHome(home.x, home.y);
    chatPanelSize = normalizePanelSize(chatPanelSize, false);
    settingsPanelSize = normalizePanelSize(settingsPanelSize, true);
    if (chatOpen){ applyPanelSize(keyPane.classList.contains('show')); clampPanelPosition(); }
    if (quickOpen || speechOpen) placeQuickElements();
  });

  // ---------- главный цикл ----------
  let lastT = now();
  function frame(t){
    const dt = Math.min((t - lastT)/16.666, 2.2);
    lastT = t;

    // ---- уровень музыки ----
    if (analyser){
      analyser.getByteTimeDomainData(musicBuf);
      let sum = 0;
      for (let i = 0; i < musicBuf.length; i++){
        const v = (musicBuf[i] - 128) / 128;
        sum += v*v;
      }
      const rms = Math.sqrt(sum / musicBuf.length);
      musicLevel += (rms - musicLevel) * 0.2 * dt;

      if (musicLevel > 0.02){
        loudMs += dt * 16.6;
        lastLoudAt = t;
      } else if (!musicPlaying){
        loudMs = 0;
      }
      if (!musicPlaying && loudMs > 1100) startJam();
      if (musicPlaying && t - lastLoudAt > 2600) stopJam();
    }

    // ---- физика ----
    if (mode === 'free' && !dragging){
      const prevY = pos.y;
      vel.y += 0.85 * dt;
      vel.x *= Math.pow(0.997, dt);
      pos.x += vel.x * dt;
      pos.y += vel.y * dt;

      const crossedUp   = ceilingY !== null && vel.y < 0 && prevY > ceilingY && pos.y <= ceilingY;
      const crossedDown = ceilingY !== null && vel.y > 0 && prevY < ceilingY && pos.y >= ceilingY;
      if (crossedUp || crossedDown){
        pos.y = ceilingY;
        vel.x = 0; vel.y = 0;
        mode = 'splat';
        splatStart = t;
        ceilingY = null;
      } else {
        const fy = innerHeight - HIT - 12;
        let hit = 0;
        if (pos.x < HIT){ pos.x = HIT; vel.x = -vel.x * 0.78; hit = Math.abs(vel.x); }
        if (pos.x > innerWidth - HIT){ pos.x = innerWidth - HIT; vel.x = -vel.x * 0.78; hit = Math.abs(vel.x); }
        if (pos.y < HIT){ pos.y = HIT; vel.y = -vel.y * 0.78; hit = Math.abs(vel.y); }
        if (pos.y > fy){
          pos.y = fy;
          vel.y = -vel.y * 0.72;
          vel.x *= 0.94;
          hit = Math.abs(vel.y);
          ceilingY = null;
        }
        if (hit > 6) setEyeState('surprised', 350);

        if ((Math.hypot(vel.x, vel.y) < 2.2 && pos.y > fy - 3) || t - freeStart > 15000){
          mode = 'spring';
          home = clampHome(pos.x, pos.y);
        }
      }
    } else if (mode === 'splat'){
      const elapsed = t - splatStart;
      if (elapsed > 3800){
        mode = 'spring';
        home = clampHome(pos.x, pos.y);
      }
      vel.x = 0; vel.y = 0;
    } else {
      let k, damp, target;
      if (dragging){
        target = {x: mouse.x - dragOffset.x, y: mouse.y - dragOffset.y};
        k = 0.32; damp = 0.62;
      } else {
        target = home;
        k = 0.055; damp = 0.88;
      }
      vel.x += (target.x - pos.x) * k * dt;
      vel.y += (target.y - pos.y) * k * dt;
      vel.x *= Math.pow(damp, dt);
      vel.y *= Math.pow(damp, dt);
      pos.x += vel.x * dt;
      pos.y += vel.y * dt;
    }

    // пока скрыт — прибит к месту
    if (hidden){
      pos.x = hiddenAt.x; pos.y = hiddenAt.y;
      vel.x = 0; vel.y = 0;
      mode = 'spring';
    }
    const hideTarget = hidden ? 1 : 0;
    hideSm += (hideTarget - hideSm) * (hidden ? 0.26 : 0.18) * dt;
    if (hideSm < 0.002) hideSm = 0;
    wrap.style.pointerEvents = hideSm > 0.5 ? 'none' : '';

    smVel.x += (vel.x - smVel.x) * 0.25 * dt;
    smVel.y += (vel.y - smVel.y) * 0.25 * dt;

    if (Math.sign(vel.x) !== Math.sign(lastVX) && Math.abs(vel.x) > 5 && dragging){
      flips++; flipDecay = 60;
    }
    lastVX = vel.x;
    if (flipDecay > 0) flipDecay -= dt; else flips = Math.max(0, flips - 0.05*dt);
    if (flips >= 5 && t > dogShakeUntil){
      flips = 0;
      limpUntil = t + 2000;
      dogShakeUntil = t + 2600;
      eyeState = '';
    }

    if (eyeState && t > eyeStateUntil) eyeState = '';

    const userIsUsingDevice = t - lastDeviceActivity < 12000;
    const canAmbient = ambientEnabled && userIsUsingDevice && t - lastPetInteraction > 24000 &&
      !dragging && mode === 'spring' && !chatOpen && !wardOpen && !ctxOpen && !quickOpen && !speechOpen &&
      !hidden && !musicPlaying && !waiting && !quickWaiting;
    if (canAmbient && t > nextAmbientAt) startAmbientAction(t);
    if (ambientAction && t > ambientUntil) ambientAction = '';

    const quiet = t - lastDeviceActivity > 15000 && !dragging && !eyeState &&
                  mode === 'spring' && t > dogShakeUntil && !chatOpen && !hidden && !musicPlaying;
    if (quiet && !sleeping) sleeping = true;
    if (sleeping && t > nextZzz){
      nextZzz = t + 1400 + Math.random()*600;
      spawnParticle('zzz', 'z', pos.x + 26, pos.y - 32);
    }

    const speed = Math.hypot(smVel.x, smVel.y);
    const calm = Math.max(0, 1 - speed/6);
    breathe += (sleeping ? 0.018 : 0.03) * dt;
    const brAmp = sleeping ? 0.03 : 0.016;
    const br = reduceMotion ? 0 : Math.sin(breathe) * brAmp * calm;

    const avx = Math.min(Math.abs(smVel.x), 26);
    const avy = Math.min(Math.abs(smVel.y), 26);
    let sxT = 1 + avx*0.011 - avy*0.007;
    let syT = 1 + avy*0.011 - avx*0.007;
    sxT = Math.max(0.78, Math.min(1.28, sxT));
    syT = Math.max(0.78, Math.min(1.28, syT));
    sxSm += (sxT - sxSm) * 0.15 * dt;
    sySm += (syT - sySm) * 0.15 * dt;

    const meltTarget = (mode === 'splat' && t - splatStart < 3000) ? 1 : 0;
    const meltRate = meltTarget > meltSm ? 0.20 : 0.05;
    meltSm += (meltTarget - meltSm) * meltRate * dt;
    if (meltSm < 0.003) meltSm = 0;

    const limpTarget = t < limpUntil ? 1 : 0;
    const limpRate = limpTarget > limpSm ? 0.18 : 0.10;
    limpSm += (limpTarget - limpSm) * limpRate * dt;

    function draggedFar(){
      return Math.hypot(mouse.x - pressPos.x, mouse.y - pressPos.y) > 8;
    }
    const pressTarget = (pressed && !draggedFar()) ? 1 : 0;
    pressSm += (pressTarget - pressSm) * 0.22 * dt;

    const hovering = Math.hypot(mouse.x - pos.x, mouse.y - pos.y) < HIT + 8;
    const hoverTarget = (hovering && !pressed && !sleeping && mode === 'spring' && !hidden) ? 1 : 0;
    hoverSm += (hoverTarget - hoverSm) * 0.14 * dt;

    hint.classList.toggle('show',
      hovering && !pressed && !chatOpen && !quickOpen && !speechOpen && mode === 'spring' && !sleeping && !hidden && !ctxOpen);
    if (hovering){
      hint.style.left = pos.x + 'px';
      hint.style.top  = (pos.y - HIT - 10) + 'px';
    }

    const hoverScale = 1 + hoverSm * 0.045;
    let tilt = Math.max(-16, Math.min(16, smVel.x * 0.9)) * (1 - meltSm);

    let dogShake = 0;
    if (t >= limpUntil && t < dogShakeUntil && !reduceMotion){
      const p = (dogShakeUntil - t) / 600;
      dogShake = Math.sin(t * 0.07) * 22 * p;
    }

    // ---- груув под музыку ----
    let groove = 0;
    if (musicPlaying){
      musicPhase += 0.032 * dt * (1 + musicLevel * 4);
      tilt += Math.sin(musicPhase) * 5;
      groove = reduceMotion ? 0 : Math.sin(musicPhase * 2) * 0.028;
      if (t > nextNote){
        nextNote = t + 420 + Math.random()*320;
        const side = Math.random() < 0.5 ? -1 : 1;
        spawnParticle('note', Math.random() < 0.5 ? '\u266A' : '\u266B',
          pos.x + side * (HIT + 8),
          pos.y - 6 + (Math.random()-0.5)*14);
      }
    }

    if (ambientAction && !reduceMotion){
      const ap = Math.max(0, Math.min(1, (ambientUntil - t) / 2200));
      if (ambientAction === 'wave') tilt += Math.sin(t * .028) * 10 * ap;
      if (ambientAction === 'bounce') groove += Math.abs(Math.sin(t * .018)) * .065 * ap;
      if (ambientAction === 'peek') tilt += Math.sin(t * .011) * 7 * ap;
    }

    spin += (spinTarget - spin) * 0.14 * dt;

    const sx = sxSm * (1 + br + groove) * hoverScale * (1 + pressSm*0.10) * (1 + limpSm*0.16);
    const sy = sySm * (1 - br - groove) * hoverScale * (1 - pressSm*0.12) * (1 - limpSm*0.22);
    const sag = limpSm*12;

    wrap.style.transform =
      `translate(${pos.x}px, ${pos.y}px) translate(-50%,-50%) scale(${S * (1 - hideSm)})`;
    blob.style.transform =
      `translateY(${sag}px) rotate(${tilt + spin + dogShake}deg) scale(${sx}, ${sy})`;

    const m = meltSm;
    if (m > 0){
      const wob = reduceMotion ? 0 : Math.sin(t * 0.005) * 0.03 * m;
      head.style.transform =
        `translateY(${m*46}px) scale(${1 + m*0.06 + wob*0.4}, ${1 - m*0.52})`;
      puddle.style.transform =
        `scale(${m*(1 + wob)}, ${m})`;
    } else {
      head.style.transform = '';
      puddle.style.transform = 'scale(0)';
    }

    // чат едет за колобком (если прикреплён)
    if (chatOpen && chatPos && chatPinned){
      const ct = chatTarget();
      chatPos.x += (ct.x - chatPos.x) * 0.16 * dt;
      chatPos.y += (ct.y - chatPos.y) * 0.16 * dt;
      chat.style.left = chatPos.x + 'px';
      chat.style.top  = chatPos.y + 'px';
    }
    // гардероб тоже
    if (wardOpen && wardPos && wardPinned){
      const wt = wardTarget();
      wardPos.x += (wt.x - wardPos.x) * 0.16 * dt;
      wardPos.y += (wt.y - wardPos.y) * 0.16 * dt;
      ward.style.left = wardPos.x + 'px';
      ward.style.top  = wardPos.y + 'px';
    }
    if (quickOpen || speechOpen) placeQuickElements();

    const groundY = mode === 'free' ? innerHeight - 6 : home.y + HIT + 8;
    const lift = Math.max(0, groundY - (HIT + 8) - pos.y + (mode === 'free' ? HIT : 0));
    const shScale = Math.max(0.4, 1 - lift/450);
    const shOp = Math.max(0.12, 0.8 - lift/520);
    shadow.style.transform =
      `translate(${pos.x}px, ${groundY}px) translate(-50%,-50%) scale(${shScale * S * (1 + (sx-1)*0.6 + m*0.7)}, ${shScale * S})`;
    shadow.style.opacity = shOp * (1 - hideSm);

    // ---- глаза ----
    const dxm = mouse.x - pos.x, dym = mouse.y - pos.y;
    const dist = Math.hypot(dxm, dym) || 1;
    const idle = t - lastDeviceActivity > 3000 && !dragging;

    let lookX, lookY;
    if (sleeping){
      lookX = 0; lookY = 3;
    } else if (musicPlaying && !chatOpen){
      // качание по дуге, как будто танцует головой
      lookX = Math.sin(musicPhase) * 9;
      lookY = 2 - Math.cos(musicPhase * 2) * 3;
    } else if (chatOpen && !hovering){
      const cr = chat.getBoundingClientRect();
      const cx = cr.left + cr.width/2 - pos.x;
      const cy = cr.top + cr.height/2 - pos.y;
      const cd = Math.hypot(cx, cy) || 1;
      lookX = cx/cd * 9; lookY = cy/cd * 9;
    } else if (idle){
      if (t > nextIdleLook){
        nextIdleLook = t + 1600 + Math.random()*2200;
        idleLook = {x:(Math.random()-0.5)*18, y:(Math.random()-0.5)*10};
      }
      lookX = idleLook.x; lookY = idleLook.y;
    } else {
      const r = Math.min(dist * 0.08, 10);
      lookX = dxm / dist * r;
      lookY = dym / dist * r;
    }

    eyeLag.x += ((-smVel.x * 0.9) - eyeLag.x) * 0.2 * dt;
    eyeLag.y += ((-smVel.y * 0.9) - eyeLag.y) * 0.2 * dt;
    const elx = Math.max(-12, Math.min(12, eyeLag.x));
    const ely = Math.max(-12, Math.min(12, eyeLag.y));

    const meltEyeY = m * 52;
    const meltEyeSpread = 1 + m * 0.25;

    const eyeTx = (lookX + elx) * (1-m);
    const eyeTy = (lookY + ely) * (1-m) + sag*0.4 + meltEyeY;
    eyes.style.transform =
      `translate(${eyeTx}px, ${eyeTy}px) scale(${meltEyeSpread}, ${1 - m*0.25})`;
    // очки приклеены к глазам (чуть меньше амплитуда, как настоящие на переносице)
    glassesEl.style.transform = m > 0
      ? `translateY(${m*46}px) scale(${1 + m*0.06}, ${1 - m*0.40})`
      : `translate(${eyeTx*0.8}px, ${eyeTy*0.8}px)`;

    const crossed = m > 0.25 || t < limpUntil;

    eyes.className =
      sleeping ? 'sleep' :
      crossed  ? 'dizzy' :
      musicPlaying ? 'jam' :
      (blinking ? 'blink ' : '') +
      (eyeState ? eyeState + ' ' : '') +
      (pressed && !eyeState && !blinking ? 'pressed' : '');

    // ---- интерактивность окна (electron) ----
    if (electronAPI){
      let interactive;
      if (hidden){
        interactive = Math.hypot(mouse.x - hiddenAt.x, mouse.y - hiddenAt.y) < HIT + 16;
      } else {
        interactive = dragging || pressed || mode !== 'spring';
        if (!interactive){
          interactive = Math.hypot(mouse.x - pos.x, mouse.y - pos.y) < HIT + 12;
        }
      }
      if (!interactive && chatOpen){
        const cr = chat.getBoundingClientRect();
        interactive = mouse.x >= cr.left - 6 && mouse.x <= cr.right + 6 &&
                      mouse.y >= cr.top - 6 && mouse.y <= cr.bottom + 6;
      }
      if (!interactive && ctxOpen){
        const mr = ctx.getBoundingClientRect();
        interactive = mouse.x >= mr.left - 6 && mouse.x <= mr.right + 6 &&
                      mouse.y >= mr.top - 6 && mouse.y <= mr.bottom + 6;
      }
      if (!interactive && wardOpen){
        const wr = ward.getBoundingClientRect();
        interactive = mouse.x >= wr.left - 6 && mouse.x <= wr.right + 6 &&
                      mouse.y >= wr.top - 6 && mouse.y <= wr.bottom + 6;
      }
      if (!interactive && quickOpen){
        const qr = quickAsk.getBoundingClientRect();
        interactive = mouse.x >= qr.left - 6 && mouse.x <= qr.right + 6 && mouse.y >= qr.top - 6 && mouse.y <= qr.bottom + 6;
      }
      if (!interactive && speechOpen){
        const sr = petSpeech.getBoundingClientRect();
        interactive = mouse.x >= sr.left - 6 && mouse.x <= sr.right + 6 && mouse.y >= sr.top - 6 && mouse.y <= sr.bottom + 6;
      }
      setIgnore(!interactive);
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
