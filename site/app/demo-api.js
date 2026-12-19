// Stand-in for the desktop app's preload API (window.aic) on the website.
// Sample data only: nothing reaches a device, a computer or the network. Settings and
// options change locally so the controls respond; actions such as pairing, updates or
// installing hooks do nothing. The theme follows the surrounding website.
(() => {
  const listeners = new Set();
  const chats = [
    { key: 'Codex:website', name: 'Website redesign', agent: 'Codex' },
    { key: 'Kiro:firmware', name: 'Firmware update', agent: 'Kiro' },
    { key: 'Codex:api', name: 'API cleanup', agent: 'Codex' },
  ];
  const state = {
    bridge: { kind: 'app', error: null },
    health: {
      connected: true, computer: 'MacBook Pro', port: 'BLE:companion', transport: 'auto', mode: 'auto', pending: 0,
      fw: '0.1.4', proto: 2, board: 'Waveshare ESP32-S3-Touch-AMOLED-2.16', chatMenu: true, ota: true,
      battery: { percent: 82, charging: false, low: false },
      hosts: [
        { name: 'MacBook Pro', self: true, voice: true, chats: 3 },
        { name: 'Studio PC', self: false, voice: false, chats: 2 },
      ],
      bridge: 'app', voice: null,
      voiceChat: { id: 'website', name: 'Website redesign', updatedAt: Date.now() - 60000 },
      voiceChatOptions: chats, voiceChatSelected: 'auto', detectedChat: null, voiceMeasurements: [], voiceWarmup: null,
      update: { state: 'idle', pct: 0, error: null, transport: null },
    },
    settings: {
      v: { glow: 0.5, pitch: 6, custom_color: 0, hue: 65, sat: 100, lum: 50, brightness: 80, volume: 70, agent_auto: 1, identity: 1, rest: 10 },
      color: 10354570, muted: false,
    },
    settingsRev: 1, settingsBlocked: null, whisperDownload: null, releaseStatus: 'checked', firmwareUpdate: null, firmwareDownload: false,
  };
  let config = {
    transport: 'auto', voiceCommands: false, voiceTarget: 'auto', voiceChatSelection: 'auto', kiroVoice: true,
    kiroCwd: '~/Projects/website', kiroExecutable: '/usr/local/bin/kiro', whisperCli: '/usr/local/bin/whisper-cli', whisperModel: 'ggml-large-v3.bin',
    status: { whisper: true, whisperRuntime: true, whisperModel: true, kiro: true, kiroCwd: true, voiceCommands: false, kiroVoice: true },
  };
  let policy = { pretool_scope: 'risky', timeout_seconds: 100, always_ask: ['\\bgit\\s+push\\b', '\\brm\\s+-[a-z]*r', '\\bsudo\\b'] };
  let openAtLogin = true;
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const ok = (v) => Promise.resolve(clone(v));
  const publish = () => { state.settingsRev += 1; for (const fn of listeners) fn(clone(state)); };
  const nothing = () => ok({ ok: true });

  window.aic = {
    getState: () => ok(state),
    onState: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    setSettings: (patch = {}) => {
      Object.assign(state.settings.v, patch.v);
      if (patch.color !== undefined) state.settings.color = patch.color;
      if (patch.muted !== undefined) state.settings.muted = patch.muted;
      setTimeout(publish, 0);
      return nothing();
    },
    resetSettings: nothing,
    command: nothing,
    pairAnother: nothing,
    selectVoiceChat: (key) => { state.health.voiceChatSelected = key; setTimeout(publish, 0); return nothing(); },
    hooks: () => ok({ installed: true, outdated: false, file: '~/.kiro/hooks/ai-companion.json', python: '3.12.4' }),
    getPolicy: () => ok(policy),
    setPolicy: (next) => { policy = { ...policy, ...next }; return ok(policy); },
    getApp: () => ok({ version: '0.1.2', platform: /Win/.test(navigator.platform) ? 'win32' : 'darwin', openAtLogin }),
    setOpenAtLogin: (on) => { openAtLogin = !!on; return nothing(); },
    getConfig: () => ok(config),
    setConfig: (next) => { config = { ...config, ...next, status: config.status }; return ok(config); },
    downloadWhisperModel: () => ok(config),
    cancelWhisperDownload: () => ok(config),
    pickFolder: () => ok(null),
    pickFirmware: () => ok(null),
    updateFirmware: nothing,
    checkReleases: () => ok(state),
    installFirmwareUpdate: nothing,
    installAppUpdate: nothing,
  };

  // Theme: the website's choice (data-theme on the parent page), kept in sync.
  const site = (() => { try { return parent !== window ? parent.document.documentElement : null; } catch { return null; } })();
  const apply = () => {
    const dark = site ? site.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    // The app's Settings page applies its stored theme on mount; store the site's choice for it.
    try {
      const prefs = JSON.parse(localStorage.getItem('aic-user') || '{}');
      localStorage.setItem('aic-user', JSON.stringify({ ...prefs, theme: dark ? 'dark' : 'light' }));
    } catch { /* storage blocked */ }
  };
  apply();
  if (site) new MutationObserver(apply).observe(site, { attributes: true, attributeFilter: ['data-theme', 'class'] });
})();
