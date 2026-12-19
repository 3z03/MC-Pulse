(() => {
  'use strict';

  const STORAGE_RECENT_KEY = 'mcpulse_recent_servers_v1';
  const STORAGE_WEBHOOK_KEY = 'mcpulse_webhook_config_v1';
  const STORAGE_MESSAGE_MAP_KEY = 'mcpulse_webhook_messages_v1';
  const STORAGE_MONITORS_KEY = 'mcpulse_webhook_monitors_v1';
  const MAX_RECENT = 6;
  const REQUEST_TIMEOUT_MS = 10000;

  const DEFAULT_SERVER_ICON =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <rect width="64" height="64" rx="10" fill="#1e293b"/>
        <rect x="10" y="10" width="44" height="16" fill="#22c55e"/>
        <rect x="10" y="26" width="44" height="28" fill="#78350f"/>
        <rect x="18" y="26" width="8" height="6" fill="#22c55e"/>
        <rect x="38" y="26" width="10" height="8" fill="#22c55e"/>
      </svg>`
    );

  const DEFAULT_PLAYER_HEAD =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
        <rect width="32" height="32" fill="#c69072"/>
        <rect width="32" height="8" fill="#4a3022"/>
        <rect x="0" y="8" width="4" height="4" fill="#4a3022"/>
        <rect x="28" y="8" width="4" height="4" fill="#4a3022"/>
        <rect x="6" y="14" width="6" height="4" fill="#ffffff"/>
        <rect x="9" y="14" width="3" height="4" fill="#3b4ba6"/>
        <rect x="20" y="14" width="6" height="4" fill="#ffffff"/>
        <rect x="20" y="14" width="3" height="4" fill="#3b4ba6"/>
        <rect x="13" y="18" width="6" height="4" fill="#a86d52"/>
        <rect x="10" y="23" width="12" height="4" fill="#78422b"/>
      </svg>`
    );

  const MC_COLORS = {
    '0': '#000000',
    '1': '#0000AA',
    '2': '#00AA00',
    '3': '#00AAAA',
    '4': '#AA0000',
    '5': '#AA00AA',
    '6': '#FFAA00',
    '7': '#AAAAAA',
    '8': '#555555',
    '9': '#5555FF',
    a: '#55FF55',
    b: '#55FFFF',
    c: '#FF5555',
    d: '#FF55FF',
    e: '#FFFF55',
    f: '#FFFFFF',
  };

  // DOM Elements
  const el = {
    checkForm: document.getElementById('checkForm'),
    serverIpInput: document.getElementById('serverIpInput'),
    checkBtn: document.getElementById('checkBtn'),
    inputError: document.getElementById('inputError'),
    editionButtons: document.querySelectorAll('.edition-btn'),
    presetChips: document.getElementById('presetChips'),
    recentWrapper: document.getElementById('recentWrapper'),
    recentChips: document.getElementById('recentChips'),
    clearRecentBtn: document.getElementById('clearRecentBtn'),
    copyShareBtn: document.getElementById('copyShareBtn'),
    runtimeModeBadge: document.getElementById('runtimeModeBadge'),

    emptyState: document.getElementById('emptyState'),
    resultSection: document.getElementById('resultSection'),
    serverIcon: document.getElementById('serverIcon'),
    statusPill: document.getElementById('statusPill'),
    statusText: document.getElementById('statusText'),
    editionBadge: document.getElementById('editionBadge'),
    latencyBadge: document.getElementById('latencyBadge'),
    displayAddress: document.getElementById('displayAddress'),
    resolvedEndpoint: document.getElementById('resolvedEndpoint'),
    refreshBtn: document.getElementById('refreshBtn'),
    quickDiscordBtn: document.getElementById('quickDiscordBtn'),
    motdContainer: document.getElementById('motdContainer'),

    versionValue: document.getElementById('versionValue'),
    protocolValue: document.getElementById('protocolValue'),
    playersCountValue: document.getElementById('playersCountValue'),
    playersProgress: document.getElementById('playersProgress'),
    softwareValue: document.getElementById('softwareValue'),
    checkedAtValue: document.getElementById('checkedAtValue'),

    playersSubtitle: document.getElementById('playersSubtitle'),
    playerSearchWrap: document.getElementById('playerSearchWrap'),
    playerFilterInput: document.getElementById('playerFilterInput'),
    playersNote: document.getElementById('playersNote'),
    playersGrid: document.getElementById('playersGrid'),

    webhookUrlInput: document.getElementById('webhookUrlInput'),
    toggleWebhookVisBtn: document.getElementById('toggleWebhookVisBtn'),
    trackedServersBox: document.getElementById('trackedServersBox'),
    trackedCountBadge: document.getElementById('trackedCountBadge'),
    addTrackedBtn: document.getElementById('addTrackedBtn'),
    trackedServersList: document.getElementById('trackedServersList'),
    botNameInput: document.getElementById('botNameInput'),
    customMsgInput: document.getElementById('customMsgInput'),
    includePlayersCheck: document.getElementById('includePlayersCheck'),
    includeMotdCheck: document.getElementById('includeMotdCheck'),
    editMessageCheck: document.getElementById('editMessageCheck'),
    messageIdGroup: document.getElementById('messageIdGroup'),
    messageIdInput: document.getElementById('messageIdInput'),
    resetMessageIdBtn: document.getElementById('resetMessageIdBtn'),
    saveWebhookCheck: document.getElementById('saveWebhookCheck'),
    sendDiscordBtn: document.getElementById('sendDiscordBtn'),
    testWebhookBtn: document.getElementById('testWebhookBtn'),
    webhookFeedback: document.getElementById('webhookFeedback'),

    previewBotName: document.getElementById('previewBotName'),
    previewMessageText: document.getElementById('previewMessageText'),
    previewEmbed: document.getElementById('previewEmbed'),
    previewEmbedTitle: document.getElementById('previewEmbedTitle'),
    previewEmbedDesc: document.getElementById('previewEmbedDesc'),
    previewEmbedFields: document.getElementById('previewEmbedFields'),
    previewEmbedFooter: document.getElementById('previewEmbedFooter'),
    previewThumb: document.getElementById('previewThumb'),

    monitorStateBadge: document.getElementById('monitorStateBadge'),
    monitorSubtitle: document.getElementById('monitorSubtitle'),
    lastWebhookCheckTime: document.getElementById('lastWebhookCheckTime'),
    nextWebhookCheckTime: document.getElementById('nextWebhookCheckTime'),
    monitorIntervalSelect: document.getElementById('monitorIntervalSelect'),
    monitorTriggerSelect: document.getElementById('monitorTriggerSelect'),
    toggleMonitorBtn: document.getElementById('toggleMonitorBtn'),
    monitorCountdown: document.getElementById('monitorCountdown'),
    activityLog: document.getElementById('activityLog'),
  };

  // App State
  const state = {
    edition: 'java',
    backendEnabled: false,
    isChecking: false,
    isSendingWebhook: false,
    currentServer: null,
    recentServers: [],
    webhookMessageMap: {},
    webhookMonitors: {},
    trackedServers: [],
    monitorTimerId: null,
    countdownTimerId: null,
    backendPollTimerId: null,
    lastWebhookCheckEpochMs: 0,
    nextCheckEpochMs: 0,
    lastMonitoredOnline: null,
  };

  // --- Initialization ---
  async function init() {
    loadRecentServers();
    loadWebhookConfig();
    loadWebhookMessageMap();
    loadWebhookMonitors();
    bindEvents();
    renderRecentChips();
    syncMessageIdUi();
    await detectBackend();
    await refreshTrackedServers();
    updateDiscordPreview();

    const params = new URLSearchParams(window.location.search);
    const initialIp = params.get('ip');
    const initialEdition = params.get('edition');
    if (initialEdition === 'bedrock' || initialEdition === 'java') {
      setEdition(initialEdition);
    }
    if (initialIp && initialIp.trim()) {
      el.serverIpInput.value = initialIp.trim();
      handleCheckServer(initialIp.trim(), state.edition);
    }
  }

  function bindEvents() {
    el.editionButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setEdition(btn.dataset.edition);
      });
    });

    el.checkForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleCheckServer(el.serverIpInput.value, state.edition);
    });

    el.presetChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      const ip = chip.dataset.ip;
      const edition = chip.dataset.edition || 'java';
      setEdition(edition);
      el.serverIpInput.value = ip;
      handleCheckServer(ip, edition);
    });

    el.recentChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      const ip = chip.dataset.ip;
      const edition = chip.dataset.edition || 'java';
      setEdition(edition);
      el.serverIpInput.value = ip;
      handleCheckServer(ip, edition);
    });

    el.clearRecentBtn.addEventListener('click', () => {
      state.recentServers = [];
      localStorage.removeItem(STORAGE_RECENT_KEY);
      renderRecentChips();
    });

    el.refreshBtn.addEventListener('click', () => {
      if (state.currentServer) {
        handleCheckServer(state.currentServer.address, state.currentServer.edition);
      }
    });

    el.playerFilterInput.addEventListener('input', () => {
      if (state.currentServer) {
        renderPlayersList(state.currentServer);
      }
    });

    el.copyShareBtn.addEventListener('click', copyShareLink);

    el.toggleWebhookVisBtn.addEventListener('click', () => {
      const isPassword = el.webhookUrlInput.type === 'password';
      el.webhookUrlInput.type = isPassword ? 'text' : 'password';
      el.toggleWebhookVisBtn.textContent = isPassword ? '🙈' : '👁️';
    });

    const previewInputs = [
      el.botNameInput,
      el.customMsgInput,
      el.includePlayersCheck,
      el.includeMotdCheck,
    ];
    previewInputs.forEach((node) => {
      node.addEventListener('input', () => {
        updateDiscordPreview();
        persistWebhookIfEnabled();
      });
      node.addEventListener('change', () => {
        updateDiscordPreview();
        persistWebhookIfEnabled();
      });
    });

    el.webhookUrlInput.addEventListener('input', () => {
      persistWebhookIfEnabled();
      syncMessageIdInputForCurrentContext();
      refreshTrackedServers();
    });
    el.addTrackedBtn.addEventListener('click', addCurrentServerToTrackedList);
    el.saveWebhookCheck.addEventListener('change', persistWebhookIfEnabled);

    el.editMessageCheck.addEventListener('change', () => {
      syncMessageIdUi();
      persistWebhookIfEnabled();
    });

    el.messageIdInput.addEventListener('input', () => {
      const key = getCurrentMessageMapKey();
      const val = el.messageIdInput.value.trim();
      if (key) {
        if (val) {
          state.webhookMessageMap[key] = val;
        } else {
          delete state.webhookMessageMap[key];
        }
        saveWebhookMessageMap();
      }
      updateSendButtonLabel();
    });

    el.resetMessageIdBtn.addEventListener('click', () => {
      el.messageIdInput.value = '';
      const key = getCurrentMessageMapKey();
      if (key && state.webhookMessageMap[key]) {
        delete state.webhookMessageMap[key];
        saveWebhookMessageMap();
      }
      updateSendButtonLabel();
      showWebhookFeedback('success', 'Đã đặt lại Message ID. Lần gửi tiếp theo sẽ tạo một tin nhắn mới.');
    });

    el.sendDiscordBtn.addEventListener('click', () => sendCurrentServerToDiscord(false));
    el.quickDiscordBtn.addEventListener('click', () => sendCurrentServerToDiscord(false));
    el.testWebhookBtn.addEventListener('click', sendTestWebhook);
    el.toggleMonitorBtn.addEventListener('click', toggleMonitor);
  }

  function setEdition(edition) {
    state.edition = edition === 'bedrock' ? 'bedrock' : 'java';
    el.editionButtons.forEach((btn) => {
      const active = btn.dataset.edition === state.edition;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  // --- Address Parsing & Validation ---
  function parseServerAddress(raw) {
    let cleaned = String(raw || '').trim();
    cleaned = cleaned.replace(/^https?:\/\//i, '').split('/')[0].trim();

    if (!cleaned) {
      return { ok: false, error: 'Vui lòng nhập địa chỉ IP hoặc tên miền của server Minecraft.' };
    }

    if (/\s/.test(cleaned)) {
      return { ok: false, error: 'Địa chỉ IP không được chứa khoảng trắng.' };
    }

    // Validate optional port
    const lastColon = cleaned.lastIndexOf(':');
    let host = cleaned;
    let port = null;
    if (lastColon > 0 && !cleaned.includes(']')) {
      const portPart = cleaned.slice(lastColon + 1);
      if (!/^\d+$/.test(portPart)) {
        return { ok: false, error: 'Cổng (port) sau dấu ":" phải là số hợp lệ (1–65535).' };
      }
      const parsedPort = Number(portPart);
      if (parsedPort < 1 || parsedPort > 65535) {
        return { ok: false, error: 'Cổng (port) phải nằm trong khoảng từ 1 đến 65535.' };
      }
      host = cleaned.slice(0, lastColon);
      port = parsedPort;
    }

    if (!/^[a-zA-Z0-9.-]+$/.test(host) || host.startsWith('.') || host.endsWith('.')) {
      return { ok: false, error: 'Địa chỉ máy chủ không hợp lệ. Ví dụ đúng: mc.hypixel.net hoặc 1.2.3.4:25565' };
    }

    if (isPrivateOrLocalHost(host)) {
      return {
        ok: false,
        error:
          'Địa chỉ nội bộ (localhost / LAN IP) không thể kiểm tra từ trang web công khai. Hãy dùng IP/Domain công khai đã mở port.',
      };
    }

    return { ok: true, address: port ? `${host}:${port}` : host, host, port };
  }

  function isPrivateOrLocalHost(host) {
    const lower = host.toLowerCase();
    if (lower === 'localhost' || lower.endsWith('.local')) return true;
    if (/^127\./.test(lower)) return true;
    if (/^10\./.test(lower)) return true;
    if (/^192\.168\./.test(lower)) return true;
    const match172 = /^172\.(\d+)\./.exec(lower);
    if (match172) {
      const second = Number(match172[1]);
      if (second >= 16 && second <= 31) return true;
    }
    return false;
  }

  // --- Server Lookup with Fallback ---
  async function handleCheckServer(rawInput, edition, isAutoMonitor = false) {
    const parsed = parseServerAddress(rawInput);
    if (!parsed.ok) {
      showInputError(parsed.error);
      return null;
    }

    clearInputError();
    if (state.isChecking && !isAutoMonitor) return null;

    setCheckingLoading(true);
    try {
      const result = await fetchServerStatus(parsed.address, edition);
      state.currentServer = result;

      renderServerResult(result);
      syncMessageIdInputForCurrentContext();
      updateAddTrackedVisibility();
      updateDiscordPreview();
      saveRecentServer(parsed.address, edition);
      syncShareUrl(parsed.address, edition);

      return result;
    } catch (err) {
      showInputError(`Không thể kiểm tra máy chủ lúc này: ${err.message}`);
      return null;
    } finally {
      setCheckingLoading(false);
    }
  }

  async function fetchJsonWithTimeout(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const start = performance.now();

    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const latencyMs = Math.round(performance.now() - start);
      return { data, latencyMs };
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchServerStatus(address, edition) {
    const encoded = encodeURIComponent(address);
    const primaryUrl = `https://api.mcstatus.io/v2/status/${edition}/${encoded}`;
    const fallbackUrl =
      edition === 'bedrock'
        ? `https://api.mcsrvstat.us/bedrock/3/${encoded}`
        : `https://api.mcsrvstat.us/3/${encoded}`;

    try {
      const { data, latencyMs } = await fetchJsonWithTimeout(primaryUrl);
      return normalizeMcStatusResponse(data, address, edition, latencyMs);
    } catch (primaryErr) {
      try {
        const { data, latencyMs } = await fetchJsonWithTimeout(fallbackUrl);
        return normalizeMcSrvStatResponse(data, address, edition, latencyMs);
      } catch (fallbackErr) {
        throw new Error(
          primaryErr.name === 'AbortError'
            ? 'Hết thời gian chờ kết nối API.'
            : `${primaryErr.message} / ${fallbackErr.message}`
        );
      }
    }
  }

  function normalizeMcStatusResponse(data, address, edition, latencyMs) {
    const online = Boolean(data.online);
    const playersOnline = Number(data.players?.online ?? 0);
    const playersMax = Number(data.players?.max ?? 0);
    const rawPlayers = Array.isArray(data.players?.list) ? data.players.list : [];

    const playersList = rawPlayers
      .map((p) => ({
        name: String(p.name_clean || p.name_raw || p.name || '').trim(),
        uuid: String(p.uuid || p.id || '').trim(),
      }))
      .filter((p) => p.name);

    const versionName =
      data.version?.name_clean ||
      data.version?.name_raw ||
      (online ? 'Không rõ' : 'Không khả dụng');

    const motdRaw = typeof data.motd?.raw === 'string' ? data.motd.raw : '';
    const motdClean = typeof data.motd?.clean === 'string' ? data.motd.clean : stripMcCodes(motdRaw);

    const defaultPort = edition === 'bedrock' ? 19132 : 25565;

    return {
      online,
      address,
      edition,
      resolvedHost: data.host || address.split(':')[0],
      ip: data.ip_address || '',
      port: Number(data.port || defaultPort),
      versionName,
      protocol: data.version?.protocol ?? null,
      software: data.software || (online ? (edition === 'bedrock' ? 'Bedrock Server' : 'Minecraft Java') : 'Offline'),
      playersOnline,
      playersMax,
      playersList,
      motdRaw,
      motdClean,
      iconDataUrl: typeof data.icon === 'string' && data.icon.startsWith('data:image/') ? data.icon : '',
      iconHttpUrl:
        edition === 'java' && online
          ? `https://api.mcstatus.io/v2/icon/${encodeURIComponent(address)}`
          : '',
      checkedAt: new Date(),
      latencyMs,
      sourceApi: 'mcstatus.io',
    };
  }

  function normalizeMcSrvStatResponse(data, address, edition, latencyMs) {
    const online = Boolean(data.online);
    const playersOnline = Number(data.players?.online ?? 0);
    const playersMax = Number(data.players?.max ?? 0);
    const rawPlayers = Array.isArray(data.players?.list)
      ? data.players.list
      : Array.isArray(data.players?.sample)
      ? data.players.sample
      : [];

    const playersList = rawPlayers
      .map((p) => {
        if (typeof p === 'string') {
          return { name: p.trim(), uuid: '' };
        }
        return {
          name: String(p.name || p.name_clean || '').trim(),
          uuid: String(p.uuid || p.id || '').trim(),
        };
      })
      .filter((p) => p.name);

    const versionName =
      typeof data.version === 'string'
        ? data.version
        : data.version?.name || (online ? 'Không rõ' : 'Không khả dụng');

    const protocol = data.protocol?.version ?? data.version?.protocol ?? null;

    const motdRaw = Array.isArray(data.motd?.raw)
      ? data.motd.raw.join('\n')
      : typeof data.motd?.raw === 'string'
      ? data.motd.raw
      : '';
    const motdClean = Array.isArray(data.motd?.clean)
      ? data.motd.clean.join('\n')
      : typeof data.motd?.clean === 'string'
      ? data.motd.clean
      : stripMcCodes(motdRaw);

    const defaultPort = edition === 'bedrock' ? 19132 : 25565;

    return {
      online,
      address,
      edition,
      resolvedHost: data.hostname || address.split(':')[0],
      ip: data.ip || '',
      port: Number(data.port || defaultPort),
      versionName,
      protocol,
      software: data.software || (online ? (edition === 'bedrock' ? 'Bedrock Server' : 'Minecraft Java') : 'Offline'),
      playersOnline,
      playersMax,
      playersList,
      motdRaw,
      motdClean,
      iconDataUrl: typeof data.icon === 'string' && data.icon.startsWith('data:image/') ? data.icon : '',
      iconHttpUrl:
        edition === 'java' && online
          ? `https://api.mcstatus.io/v2/icon/${encodeURIComponent(address)}`
          : '',
      checkedAt: new Date(),
      latencyMs,
      sourceApi: 'mcsrvstat.us',
    };
  }

  function stripMcCodes(text) {
    return String(text || '').replace(/§[0-9a-fk-or]/gi, '');
  }

  // --- Safe MOTD Renderer (no innerHTML) ---
  function renderMotdSafe(container, motdRaw, motdClean, online) {
    container.textContent = '';
    if (!online) {
      container.textContent = 'Máy chủ không phản hồi (Offline hoặc sai địa chỉ / port).';
      return;
    }

    const source = motdRaw || motdClean;
    if (!source) {
      container.textContent = 'Máy chủ không thiết lập MOTD.';
      return;
    }

    let currentColor = null;
    let bold = false;
    let italic = false;
    let underline = false;
    let strike = false;
    let buffer = '';

    const flush = () => {
      if (!buffer) return;
      const span = document.createElement('span');
      span.textContent = buffer;
      if (currentColor) span.style.color = currentColor;
      if (bold) span.style.fontWeight = '700';
      if (italic) span.style.fontStyle = 'italic';
      const decos = [];
      if (underline) decos.push('underline');
      if (strike) decos.push('line-through');
      if (decos.length) span.style.textDecoration = decos.join(' ');
      container.appendChild(span);
      buffer = '';
    };

    for (let i = 0; i < source.length; i += 1) {
      const ch = source[i];
      if (ch === '§' && i + 1 < source.length) {
        const code = source[i + 1].toLowerCase();
        flush();
        if (MC_COLORS[code]) {
          currentColor = MC_COLORS[code];
          bold = false;
          italic = false;
          underline = false;
          strike = false;
        } else if (code === 'l') {
          bold = true;
        } else if (code === 'o') {
          italic = true;
        } else if (code === 'n') {
          underline = true;
        } else if (code === 'm') {
          strike = true;
        } else if (code === 'r') {
          currentColor = null;
          bold = false;
          italic = false;
          underline = false;
          strike = false;
        }
        i += 1;
      } else {
        buffer += ch;
      }
    }
    flush();
  }

  // --- UI Rendering ---
  function renderServerResult(server) {
    el.emptyState.classList.add('hidden');
    el.resultSection.classList.remove('hidden');

    el.serverIcon.src = server.iconDataUrl || DEFAULT_SERVER_ICON;
    el.serverIcon.onerror = () => {
      el.serverIcon.src = DEFAULT_SERVER_ICON;
    };

    el.statusPill.classList.toggle('online', server.online);
    el.statusPill.classList.toggle('offline', !server.online);
    el.statusText.textContent = server.online ? 'ONLINE' : 'OFFLINE';

    el.editionBadge.textContent = server.edition === 'bedrock' ? 'Bedrock Edition' : 'Java Edition';
    el.latencyBadge.textContent = `API ${server.latencyMs}ms`;
    el.latencyBadge.classList.remove('hidden');

    el.displayAddress.textContent = server.address;
    const ipPart = server.ip ? `${server.ip}:${server.port}` : `${server.resolvedHost}:${server.port}`;
    el.resolvedEndpoint.textContent = server.online ? `Kết nối: ${ipPart}` : 'Không thể kết nối tới máy chủ';

    renderMotdSafe(el.motdContainer, server.motdRaw, server.motdClean, server.online);

    el.versionValue.textContent = server.versionName;
    el.protocolValue.textContent =
      server.protocol !== null ? `Protocol ${server.protocol}` : 'Không rõ protocol';

    el.playersCountValue.textContent = `${server.playersOnline.toLocaleString('vi-VN')} / ${server.playersMax.toLocaleString('vi-VN')}`;
    const pct =
      server.playersMax > 0
        ? Math.min(100, Math.round((server.playersOnline / server.playersMax) * 100))
        : 0;
    el.playersProgress.style.width = `${server.online ? pct : 0}%`;

    el.softwareValue.textContent = server.software;
    el.checkedAtValue.textContent = `Kiểm tra lúc ${formatTime(server.checkedAt)} (${server.sourceApi})`;

    el.playerFilterInput.value = '';
    renderPlayersList(server);
  }

  function renderPlayersList(server) {
    el.playersGrid.textContent = '';
    el.playersNote.classList.add('hidden');
    el.playersNote.textContent = '';

    if (!server.online) {
      el.playerSearchWrap.classList.add('hidden');
      el.playersSubtitle.textContent = 'Máy chủ đang ngoại tuyến.';
      appendPlayersEmpty('Server đang Offline nên không có danh sách người chơi.');
      return;
    }

    const totalOnline = server.playersOnline;
    const list = server.playersList;

    if (totalOnline === 0) {
      el.playerSearchWrap.classList.add('hidden');
      el.playersSubtitle.textContent = 'Hiện chưa có người chơi nào trong máy chủ.';
      appendPlayersEmpty('0 người chơi đang online.');
      return;
    }

    if (list.length === 0) {
      el.playerSearchWrap.classList.add('hidden');
      el.playersSubtitle.textContent = `Đang có ${totalOnline.toLocaleString('vi-VN')} người chơi online.`;
      el.playersNote.textContent =
        'Máy chủ đang hoạt động nhưng đã ẩn danh sách tên người chơi (tắt Player Sample / Query hoặc dùng proxy chống lộ danh sách).';
      el.playersNote.classList.remove('hidden');
      appendPlayersEmpty('Không có tên người chơi nào được máy chủ công khai.');
      return;
    }

    el.playerSearchWrap.classList.toggle('hidden', list.length < 4);
    if (totalOnline > list.length) {
      el.playersSubtitle.textContent = `Hiển thị mẫu ${list.length} / ${totalOnline.toLocaleString('vi-VN')} người chơi đang online.`;
      el.playersNote.textContent =
        'Lưu ý: Theo giao thức Minecraft Server List Ping, nhiều server lớn chỉ trả về một danh sách mẫu (thường tối đa 12 người) khi không bật Query.';
      el.playersNote.classList.remove('hidden');
    } else {
      el.playersSubtitle.textContent = `Đang có ${list.length} người chơi online.`;
    }

    const filter = el.playerFilterInput.value.trim().toLowerCase();
    const filtered = filter
      ? list.filter((p) => p.name.toLowerCase().includes(filter))
      : list;

    if (filtered.length === 0) {
      appendPlayersEmpty(`Không tìm thấy người chơi nào khớp với "${el.playerFilterInput.value.trim()}".`);
      return;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach((player) => {
      const card = document.createElement('div');
      card.className = 'player-item';

      const img = document.createElement('img');
      img.className = 'player-avatar';
      img.alt = player.name;
      img.width = 32;
      img.height = 32;
      img.loading = 'lazy';
      img.src = `https://mc-heads.net/avatar/${encodeURIComponent(player.name)}/32`;
      img.onerror = () => {
        img.onerror = null;
        img.src = DEFAULT_PLAYER_HEAD;
      };

      const meta = document.createElement('div');
      meta.className = 'player-meta';

      const nameEl = document.createElement('span');
      nameEl.className = 'player-name';
      nameEl.textContent = player.name;
      nameEl.title = player.name;
      meta.appendChild(nameEl);

      if (player.uuid) {
        const uuidEl = document.createElement('span');
        uuidEl.className = 'player-uuid mono';
        uuidEl.textContent = player.uuid;
        uuidEl.title = player.uuid;
        meta.appendChild(uuidEl);
      }

      card.appendChild(img);
      card.appendChild(meta);
      fragment.appendChild(card);
    });

    el.playersGrid.appendChild(fragment);
  }

  function appendPlayersEmpty(message) {
    const box = document.createElement('div');
    box.className = 'players-empty';
    box.textContent = message;
    el.playersGrid.appendChild(box);
  }

  // --- Discord Webhook Logic ---
  function isValidDiscordWebhook(url) {
    return /^https:\/\/(discord\.com|discordapp\.com|ptb\.discord\.com|canary\.discord\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+(\?.*)?$/.test(
      url
    );
  }

  function formatPlayersFieldForDiscord(server) {
    if (!server.online) return 'Máy chủ đang Offline';
    if (server.playersOnline === 0) return 'Không có người chơi nào online';
    if (server.playersList.length === 0) {
      return `Có ${server.playersOnline} người chơi (máy chủ ẩn danh sách tên)`;
    }

    const lines = [];
    let currentLen = 0;
    const maxChars = 940;

    for (let i = 0; i < server.playersList.length; i += 1) {
      const name = server.playersList[i].name.replace(/[`*_~|]/g, '\\$&');
      const token = i === 0 ? `\`${name}\`` : `, \`${name}\``;
      if (currentLen + token.length > maxChars) {
        const remaining = Math.max(server.playersOnline, server.playersList.length) - i;
        lines.push(` ... và **+${remaining}** người chơi khác`);
        break;
      }
      lines.push(token);
      currentLen += token.length;
    }

    if (server.playersOnline > server.playersList.length && !lines[lines.length - 1].includes('người chơi khác')) {
      const extra = server.playersOnline - server.playersList.length;
      lines.push(`\n*(Hiển thị ${server.playersList.length}/${server.playersOnline} người chơi mẫu, còn ${extra} người khác)*`);
    }

    return lines.join('');
  }

  function buildDiscordPayload(server, isTest = false) {
    const botName = el.botNameInput.value.trim() || 'MC Pulse Bot';
    const customMsg = el.customMsgInput.value.trim();

    if (isTest) {
      return {
        username: botName,
        content: customMsg || undefined,
        embeds: [
          {
            title: '✅ Kết nối Discord Webhook thành công!',
            description:
              'MC Pulse đã kết nối với kênh Discord này. Từ bây giờ bạn có thể gửi thông tin trạng thái máy chủ Minecraft trực tiếp tại đây.',
            color: 0x5865f2,
            footer: { text: 'MC Pulse • Kiểm tra kết nối Webhook' },
            timestamp: new Date().toISOString(),
          },
        ],
      };
    }

    const includePlayers = el.includePlayersCheck.checked;
    const includeMotd = el.includeMotdCheck.checked;

    const fields = [
      {
        name: 'Trạng thái',
        value: server.online ? '🟢 Đang Online' : '🔴 Đang Offline',
        inline: true,
      },
      {
        name: 'Phiên bản',
        value: server.versionName || 'Không rõ',
        inline: true,
      },
      {
        name: 'Người chơi',
        value: `${server.playersOnline} / ${server.playersMax}`,
        inline: true,
      },
      {
        name: 'Địa chỉ IP',
        value: `\`${server.address}\` (${server.edition === 'bedrock' ? 'Bedrock' : 'Java'})`,
        inline: true,
      },
    ];

    if (server.online && server.software) {
      fields.push({
        name: 'Phần mềm',
        value: server.software,
        inline: true,
      });
    }

    if (includePlayers) {
      fields.push({
        name: 'Danh sách người chơi đang online',
        value: formatPlayersFieldForDiscord(server),
        inline: false,
      });
    }

    const checkedMs = server.checkedAt ? server.checkedAt.getTime() : Date.now();
    const checkedUnix = Math.floor(checkedMs / 1000);
    fields.push({
      name: 'Thời gian kiểm tra',
      value: `<t:${checkedUnix}:T> (<t:${checkedUnix}:R>)`,
      inline: true,
    });

    if (state.nextCheckEpochMs && state.nextCheckEpochMs > Date.now()) {
      const nextUnix = Math.floor(state.nextCheckEpochMs / 1000);
      fields.push({
        name: 'Lần kiểm tra tiếp theo',
        value: `<t:${nextUnix}:T> (<t:${nextUnix}:R>)`,
        inline: true,
      });
    }

    const embed = {
      title: `${server.online ? '🟢' : '🔴'} ${server.address} — ${server.online ? 'ONLINE' : 'OFFLINE'}`,
      color: server.online ? 0x22c55e : 0xef4444,
      fields,
      footer: { text: `MC Pulse • Nguồn ${server.sourceApi}` },
      timestamp: server.checkedAt.toISOString(),
    };

    if (includeMotd && server.online && server.motdClean) {
      embed.description = `**MOTD:**\n\`\`\`\n${server.motdClean.slice(0, 350)}\n\`\`\``;
    }

    if (server.iconHttpUrl) {
      embed.thumbnail = { url: server.iconHttpUrl };
    }

    return {
      username: botName,
      content: customMsg || undefined,
      embeds: [embed],
    };
  }

  function updateDiscordPreview() {
    const botName = el.botNameInput.value.trim() || 'MC Pulse Bot';
    const customMsg = el.customMsgInput.value.trim();

    el.previewBotName.textContent = botName;
    if (customMsg) {
      el.previewMessageText.textContent = customMsg;
      el.previewMessageText.classList.remove('hidden');
    } else {
      el.previewMessageText.classList.add('hidden');
    }

    const server = state.currentServer;
    if (!server) {
      el.previewEmbed.classList.add('online');
      el.previewEmbed.classList.remove('offline');
      el.previewEmbedTitle.textContent = 'Chưa có dữ liệu máy chủ';
      el.previewEmbedDesc.textContent = 'Hãy kiểm tra một IP server Minecraft để xem trước nội dung gửi lên Discord.';
      el.previewEmbedFields.textContent = '';
      el.previewThumb.classList.add('hidden');
      return;
    }

    const payload = buildDiscordPayload(server, false);
    const embed = payload.embeds[0];

    el.previewEmbed.classList.toggle('online', server.online);
    el.previewEmbed.classList.toggle('offline', !server.online);
    el.previewEmbedTitle.textContent = embed.title;

    if (embed.description) {
      el.previewEmbedDesc.textContent = embed.description.replace(/```|\*\*/g, '');
      el.previewEmbedDesc.classList.remove('hidden');
    } else {
      el.previewEmbedDesc.classList.add('hidden');
    }

    el.previewEmbedFields.textContent = '';
    embed.fields.forEach((f) => {
      const item = document.createElement('div');
      item.className = f.inline ? 'embed-field' : 'embed-field full';

      const nameEl = document.createElement('div');
      nameEl.className = 'embed-field-name';
      nameEl.textContent = f.name;

      const valEl = document.createElement('div');
      valEl.className = 'embed-field-value';
      const readableVal = f.value
        .replace(/<t:(\d+):T>\s*\(<t:\d+:R>\)/g, (_, sec) => formatTime(new Date(Number(sec) * 1000)))
        .replace(/[`*]/g, '');
      valEl.textContent = readableVal;

      item.appendChild(nameEl);
      item.appendChild(valEl);
      el.previewEmbedFields.appendChild(item);
    });

    el.previewEmbedFooter.textContent = `${embed.footer.text} • ${formatTime(server.checkedAt)}`;

    if (server.iconDataUrl) {
      el.previewThumb.src = server.iconDataUrl;
      el.previewThumb.classList.remove('hidden');
    } else {
      el.previewThumb.classList.add('hidden');
    }
  }

  function parseWebhookEndpoint(rawUrl) {
    const u = new URL(rawUrl.trim());
    const baseUrl = `${u.origin}${u.pathname.replace(/\/+$/, '')}`;
    const match = /\/api\/webhooks\/(\d+)\//.exec(u.pathname);
    const webhookId = match ? match[1] : baseUrl;
    const threadId = u.searchParams.get('thread_id');
    return { baseUrl, webhookId, threadId };
  }

  function buildDiscordPatchPayload(fullPayload) {
    return {
      content: fullPayload.content || '',
      embeds: fullPayload.embeds,
    };
  }

  async function requestDiscordApi(url, method, bodyObj) {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyObj),
    });

    if (res.status === 429) {
      let retrySec = 'vài';
      try {
        const body = await res.json();
        if (body.retry_after) retrySec = String(Math.ceil(body.retry_after));
      } catch (_) {}
      const err = new Error(`Discord đang giới hạn tốc độ (429). Thử lại sau ${retrySec} giây.`);
      err.status = 429;
      throw err;
    }

    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      let discordCode = null;
      try {
        const errBody = await res.json();
        if (errBody.code) discordCode = errBody.code;
        if (errBody.message) detail = `${detail} (${errBody.message})`;
      } catch (_) {}
      const err = new Error(`Discord từ chối Webhook: ${detail}`);
      err.status = res.status;
      err.discordCode = discordCode;
      throw err;
    }

    if (res.status === 204) return null;
    try {
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function sendToDiscordWithMode(webhookUrl, fullPayload, { editMode, messageId }) {
    const { baseUrl, threadId } = parseWebhookEndpoint(webhookUrl);
    const threadQuery = threadId ? `?thread_id=${encodeURIComponent(threadId)}` : '';
    const postQuery = threadId
      ? `?wait=true&thread_id=${encodeURIComponent(threadId)}`
      : '?wait=true';

    const cleanId = String(messageId || '').trim();
    if (editMode && /^\d{15,22}$/.test(cleanId)) {
      try {
        const patchUrl = `${baseUrl}/messages/${cleanId}${threadQuery}`;
        const updated = await requestDiscordApi(patchUrl, 'PATCH', buildDiscordPatchPayload(fullPayload));
        return { mode: 'edited', messageId: updated?.id || cleanId };
      } catch (err) {
        // 10008 / 404: tin nhắn cũ đã bị xóa trên Discord -> tạo tin mới thay thế
        if (err.status === 404 || err.discordCode === 10008) {
          const created = await requestDiscordApi(`${baseUrl}${postQuery}`, 'POST', fullPayload);
          return { mode: 'recreated', messageId: created?.id || '' };
        }
        throw err;
      }
    }

    if (editMode && cleanId && !/^\d{15,22}$/.test(cleanId)) {
      throw new Error('Message ID không hợp lệ (phải là dãy số ID tin nhắn Discord).');
    }

    const created = await requestDiscordApi(`${baseUrl}${postQuery}`, 'POST', fullPayload);
    return { mode: 'created', messageId: created?.id || '' };
  }

  async function sendCurrentServerToDiscord(isAuto = false) {
    const webhookUrl = el.webhookUrlInput.value.trim();
    if (!isValidDiscordWebhook(webhookUrl)) {
      showWebhookFeedback(
        'error',
        'Webhook URL không hợp lệ. URL đúng có dạng: https://discord.com/api/webhooks/ID/TOKEN'
      );
      return false;
    }

    if (!state.currentServer) {
      showWebhookFeedback('error', 'Bạn cần kiểm tra một server Minecraft trước khi gửi báo cáo.');
      return false;
    }

    if (state.isSendingWebhook) return false;
    setWebhookLoading(true);

    try {
      const payload = buildDiscordPayload(state.currentServer, false);
      const editMode = el.editMessageCheck.checked;
      const existingMessageId = el.messageIdInput.value.trim();

      const result = await sendToDiscordWithMode(webhookUrl, payload, {
        editMode,
        messageId: existingMessageId,
      });

      if (editMode && result.messageId) {
        saveMessageIdForCurrentContext(result.messageId);
      }

      const checkedAtMs = state.currentServer.checkedAt.getTime();
      state.lastWebhookCheckEpochMs = checkedAtMs;
      updateMonitorTimingDisplay();
      await recordTrackedServer(state.currentServer, result.messageId || existingMessageId);

      const statusLabel = state.currentServer.online ? 'Online' : 'Offline';
      let msg;
      if (result.mode === 'edited') {
        msg = isAuto
          ? `Đã tự động cập nhật tin nhắn ${state.currentServer.address} (${statusLabel}, ${state.currentServer.playersOnline}/${state.currentServer.playersMax}).`
          : `Đã chỉnh sửa tin nhắn trạng thái ${state.currentServer.address} trên Discord!`;
      } else if (result.mode === 'recreated') {
        msg = `Tin nhắn cũ không còn tồn tại trên Discord nên đã tạo tin nhắn mới cho ${state.currentServer.address}.`;
      } else {
        msg = isAuto
          ? `Đã gửi báo cáo ${state.currentServer.address} (${statusLabel}) lên Discord.`
          : `Đã gửi tin nhắn mới cho ${state.currentServer.address} lên Discord!`;
      }

      showWebhookFeedback('success', msg);
      appendActivityLog(msg);
      return true;
    } catch (err) {
      showWebhookFeedback('error', err.message);
      appendActivityLog(`Lỗi gửi Discord: ${err.message}`);
      return false;
    } finally {
      setWebhookLoading(false);
    }
  }

  async function sendTestWebhook() {
    const webhookUrl = el.webhookUrlInput.value.trim();
    if (!isValidDiscordWebhook(webhookUrl)) {
      showWebhookFeedback(
        'error',
        'Vui lòng nhập Discord Webhook URL hợp lệ trước khi kiểm tra kết nối.'
      );
      return;
    }

    if (state.isSendingWebhook) return;
    setWebhookLoading(true);
    try {
      const payload = buildDiscordPayload(null, true);
      await sendToDiscordWithMode(webhookUrl, payload, { editMode: false, messageId: '' });
      showWebhookFeedback('success', 'Đã gửi tin nhắn kiểm tra tới kênh Discord của bạn!');
      appendActivityLog('Đã gửi tin nhắn kiểm tra kết nối Webhook thành công.');
    } catch (err) {
      showWebhookFeedback('error', err.message);
      appendActivityLog(`Kiểm tra Webhook thất bại: ${err.message}`);
    } finally {
      setWebhookLoading(false);
    }
  }

  // --- Tracked Servers Manager & Backend Sync ---
  async function detectBackend() {
    if (!window.location.protocol.startsWith('http')) {
      updateRuntimeModeUi();
      return;
    }
    try {
      const res = await fetch('./api/health', { method: 'GET' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.mode === 'backend') {
          state.backendEnabled = true;
        }
      }
    } catch (_) {
      state.backendEnabled = false;
    }
    updateRuntimeModeUi();
  }

  function updateRuntimeModeUi() {
    if (state.backendEnabled) {
      el.runtimeModeBadge.textContent = 'Host 24/7 Đang kết nối';
      el.runtimeModeBadge.classList.add('active');
      el.monitorSubtitle.textContent =
        'Host của bạn sẽ tự kiểm tra 24/7 và cập nhật tin nhắn Discord ngay cả khi đóng trình duyệt.';
    } else {
      el.runtimeModeBadge.textContent = 'Trình duyệt (Static)';
      el.runtimeModeBadge.classList.remove('active');
      el.monitorSubtitle.textContent =
        'Đang chạy trên trình duyệt: giữ tab mở để tự kiểm tra định kỳ và cập nhật tin nhắn.';
    }
  }

  function loadWebhookMonitors() {
    try {
      const raw = localStorage.getItem(STORAGE_MONITORS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      state.webhookMonitors = parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      state.webhookMonitors = {};
    }
  }

  function saveWebhookMonitors() {
    try {
      localStorage.setItem(STORAGE_MONITORS_KEY, JSON.stringify(state.webhookMonitors));
    } catch (_) {}
  }

  function updateAddTrackedVisibility() {
    const validWebhook = isValidDiscordWebhook(el.webhookUrlInput.value.trim());
    el.addTrackedBtn.classList.toggle('hidden', !validWebhook || !state.currentServer);
  }

  async function refreshTrackedServers() {
    const webhookUrl = el.webhookUrlInput.value.trim();
    if (!isValidDiscordWebhook(webhookUrl)) {
      state.trackedServers = [];
      el.trackedServersBox.classList.add('hidden');
      updateAddTrackedVisibility();
      return;
    }

    el.trackedServersBox.classList.remove('hidden');
    updateAddTrackedVisibility();

    if (state.backendEnabled) {
      try {
        const res = await fetch('./api/monitors/list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ webhookUrl }),
        });
        if (res.ok) {
          const data = await res.json();
          state.trackedServers = Array.isArray(data.monitors) ? data.monitors : [];
          syncBackendMonitorTimings();
          renderTrackedServers();
          return;
        }
      } catch (_) {}
    }

    const { webhookId } = parseWebhookEndpoint(webhookUrl);
    const localList = Array.isArray(state.webhookMonitors[webhookId])
      ? state.webhookMonitors[webhookId]
      : [];
    state.trackedServers = localList;
    renderTrackedServers();
  }

  function syncBackendMonitorTimings() {
    if (!state.backendEnabled) return;
    const active = state.trackedServers.filter((m) => m.enabled);
    if (active.length > 0) {
      const latestChecked = Math.max(...active.map((m) => Number(m.lastCheckedAt || 0)));
      const nextDueList = active.map((m) => Number(m.nextCheckAt || 0)).filter((t) => t > 0);
      const earliestNext = nextDueList.length ? Math.min(...nextDueList) : 0;

      if (latestChecked > 0) state.lastWebhookCheckEpochMs = latestChecked;
      if (earliestNext > 0) state.nextCheckEpochMs = earliestNext;

      el.monitorStateBadge.textContent = 'Host 24/7 đang chạy';
      el.monitorStateBadge.classList.add('active');
      el.toggleMonitorBtn.textContent = 'Tạm dừng theo dõi trên Host';
      el.monitorCountdown.classList.remove('hidden');

      if (!state.countdownTimerId) {
        state.countdownTimerId = setInterval(updateCountdownText, 1000);
      }
      if (!state.backendPollTimerId) {
        state.backendPollTimerId = setInterval(refreshTrackedServers, 15000);
      }
      updateCountdownText();
    } else if (!state.monitorTimerId) {
      el.monitorStateBadge.textContent = 'Đang tắt';
      el.monitorStateBadge.classList.remove('active');
      el.toggleMonitorBtn.textContent = 'Bắt đầu theo dõi tự động';
      el.monitorCountdown.classList.add('hidden');
      if (state.backendPollTimerId) {
        clearInterval(state.backendPollTimerId);
        state.backendPollTimerId = null;
      }
    }
    updateMonitorTimingDisplay();
  }

  async function recordTrackedServer(server, messageId) {
    const webhookUrl = el.webhookUrlInput.value.trim();
    if (!isValidDiscordWebhook(webhookUrl) || !server) return;

    if (state.backendEnabled) {
      try {
        await fetch('./api/monitors/upsert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            webhookUrl,
            address: server.address,
            edition: server.edition,
            messageId: messageId || '',
            online: server.online,
            playersOnline: server.playersOnline,
            playersMax: server.playersMax,
            versionName: server.versionName,
            lastCheckedAt: server.checkedAt.getTime(),
            botName: el.botNameInput.value.trim() || 'MC Pulse Bot',
            customMsg: el.customMsgInput.value.trim(),
            includePlayers: el.includePlayersCheck.checked,
            includeMotd: el.includeMotdCheck.checked,
            editMessage: el.editMessageCheck.checked,
            intervalSec: Number(el.monitorIntervalSelect.value || 180),
            triggerMode: el.monitorTriggerSelect.value,
          }),
        });
        await refreshTrackedServers();
        return;
      } catch (_) {}
    }

    const { webhookId } = parseWebhookEndpoint(webhookUrl);
    const list = Array.isArray(state.webhookMonitors[webhookId])
      ? [...state.webhookMonitors[webhookId]]
      : [];

    const idx = list.findIndex(
      (item) =>
        item.address.toLowerCase() === server.address.toLowerCase() && item.edition === server.edition
    );

    const entry = {
      address: server.address,
      edition: server.edition,
      messageId: messageId || (idx >= 0 ? list[idx].messageId : ''),
      online: server.online,
      playersOnline: server.playersOnline,
      playersMax: server.playersMax,
      versionName: server.versionName,
      lastCheckedAt: server.checkedAt.getTime(),
      nextCheckAt: state.nextCheckEpochMs || 0,
      enabled: Boolean(state.monitorTimerId),
    };

    if (idx >= 0) {
      list[idx] = { ...list[idx], ...entry };
    } else {
      list.unshift(entry);
    }

    state.webhookMonitors[webhookId] = list;
    saveWebhookMonitors();
    state.trackedServers = list;
    renderTrackedServers();
  }

  async function addCurrentServerToTrackedList() {
    if (!state.currentServer) return;
    await recordTrackedServer(state.currentServer, el.messageIdInput.value.trim());
    showWebhookFeedback(
      'success',
      `Đã thêm ${state.currentServer.address} vào danh sách theo dõi của Webhook này.`
    );
  }

  async function deleteTrackedServer(item) {
    const webhookUrl = el.webhookUrlInput.value.trim();
    if (!isValidDiscordWebhook(webhookUrl)) return;

    if (state.backendEnabled) {
      try {
        const res = await fetch('./api/monitors/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            webhookUrl,
            address: item.address,
            edition: item.edition,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      } catch (err) {
        showWebhookFeedback('error', `Không thể xóa server trên Host: ${err.message}`);
        return;
      }
    }

    const { webhookId } = parseWebhookEndpoint(webhookUrl);
    const list = Array.isArray(state.webhookMonitors[webhookId])
      ? state.webhookMonitors[webhookId]
      : [];
    state.webhookMonitors[webhookId] = list.filter(
      (m) => !(m.address.toLowerCase() === item.address.toLowerCase() && m.edition === item.edition)
    );
    saveWebhookMonitors();

    const msgKey = `${webhookId}::${item.edition}::${item.address.toLowerCase()}`;
    if (state.webhookMessageMap[msgKey]) {
      delete state.webhookMessageMap[msgKey];
      saveWebhookMessageMap();
      syncMessageIdInputForCurrentContext();
    }

    appendActivityLog(`Đã xóa ${item.address} (${item.edition}) khỏi danh sách Webhook.`);
    showWebhookFeedback('success', `Đã xóa ${item.address} khỏi danh sách theo dõi của Webhook.`);
    await refreshTrackedServers();
  }

  async function checkAndSyncTrackedItem(item) {
    const webhookUrl = el.webhookUrlInput.value.trim();
    if (state.backendEnabled) {
      try {
        const res = await fetch('./api/monitors/check-now', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            webhookUrl,
            address: item.address,
            edition: item.edition,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        showWebhookFeedback('success', `Đã cập nhật ${item.address} trên Discord qua Host.`);
        appendActivityLog(`Host đã cập nhật ${item.address}.`);
        await refreshTrackedServers();
        return;
      } catch (err) {
        showWebhookFeedback('error', err.message);
        return;
      }
    }

    el.serverIpInput.value = item.address;
    setEdition(item.edition);
    const result = await handleCheckServer(item.address, item.edition, true);
    if (result) {
      await sendCurrentServerToDiscord(true);
    }
  }

  function renderTrackedServers() {
    el.trackedServersList.textContent = '';
    el.trackedCountBadge.textContent = `${state.trackedServers.length} server`;

    if (state.trackedServers.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'tracked-empty';
      empty.textContent =
        'Webhook này chưa theo dõi server nào. Hãy kiểm tra 1 server rồi bấm "Gửi / Cập nhật" hoặc "+ Thêm server hiện tại".';
      el.trackedServersList.appendChild(empty);
      return;
    }

    state.trackedServers.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'tracked-item';

      const top = document.createElement('div');
      top.className = 'tracked-item-top';

      const title = document.createElement('span');
      title.className = 'tracked-item-name mono';
      title.textContent = `${item.address} (${item.edition === 'bedrock' ? 'Bedrock' : 'Java'})`;

      const status = document.createElement('span');
      const isOnline = item.online === true;
      const hasChecked = typeof item.online === 'boolean';
      status.className = `meta-badge ${isOnline ? 'active' : ''}`;
      if (!hasChecked) {
        status.textContent = 'Chưa kiểm tra';
      } else {
        status.textContent = isOnline
          ? `ONLINE • ${item.playersOnline ?? 0}/${item.playersMax ?? 0}`
          : 'OFFLINE';
      }

      top.appendChild(title);
      top.appendChild(status);

      const meta = document.createElement('div');
      meta.className = 'tracked-item-meta';

      const lastSpan = document.createElement('span');
      lastSpan.textContent = item.lastCheckedAt
        ? `Kiểm tra: ${formatTime(new Date(Number(item.lastCheckedAt)))}`
        : 'Chưa từng gửi';

      const nextSpan = document.createElement('span');
      nextSpan.className = 'tracked-next-time';
      const dueMs = Number(item.nextCheckAt || state.nextCheckEpochMs || 0);
      if ((item.enabled || state.monitorTimerId) && dueMs > Date.now()) {
        nextSpan.textContent = `Tiếp theo: ${formatTime(new Date(dueMs))} (${formatDurationRemaining(dueMs - Date.now())})`;
      } else if (item.enabled) {
        nextSpan.textContent = 'Đang chờ chu kỳ tiếp theo';
      } else {
        nextSpan.textContent = 'Tự động: Đang tắt';
      }

      meta.appendChild(lastSpan);
      meta.appendChild(nextSpan);

      if (item.messageId) {
        const msgSpan = document.createElement('span');
        msgSpan.className = 'mono';
        msgSpan.textContent = `Msg: …${String(item.messageId).slice(-6)}`;
        msgSpan.title = `Message ID: ${item.messageId}`;
        meta.appendChild(msgSpan);
      }

      const actions = document.createElement('div');
      actions.className = 'tracked-item-actions';

      const updateBtn = document.createElement('button');
      updateBtn.type = 'button';
      updateBtn.className = 'btn btn-secondary btn-xs';
      updateBtn.textContent = 'Cập nhật ngay';
      updateBtn.addEventListener('click', () => checkAndSyncTrackedItem(item));

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn btn-ghost btn-xs';
      viewBtn.textContent = 'Xem';
      viewBtn.addEventListener('click', () => {
        el.serverIpInput.value = item.address;
        setEdition(item.edition);
        handleCheckServer(item.address, item.edition);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger-ghost btn-xs';
      delBtn.textContent = 'Xóa';
      delBtn.addEventListener('click', () => deleteTrackedServer(item));

      actions.appendChild(updateBtn);
      actions.appendChild(viewBtn);
      actions.appendChild(delBtn);

      row.appendChild(top);
      row.appendChild(meta);
      row.appendChild(actions);
      el.trackedServersList.appendChild(row);
    });
  }

  // --- Auto Monitor ---
  async function toggleMonitor() {
    const webhookUrl = el.webhookUrlInput.value.trim();
    if (!isValidDiscordWebhook(webhookUrl)) {
      showWebhookFeedback('error', 'Vui lòng nhập Discord Webhook URL hợp lệ trước khi bật theo dõi tự động.');
      return;
    }

    if (state.backendEnabled) {
      const hasActiveBackend = state.trackedServers.some((m) => m.enabled);
      if (hasActiveBackend) {
        await stopBackendMonitor(webhookUrl);
      } else {
        await startBackendMonitor(webhookUrl);
      }
      return;
    }

    if (state.monitorTimerId) {
      stopMonitor();
      return;
    }

    const targets = await resolveMonitorTargets();
    if (!targets.length) return;
    startMonitor(targets);
  }

  async function resolveMonitorTargets() {
    if (state.trackedServers.length > 0) {
      return state.trackedServers.map((m) => ({ address: m.address, edition: m.edition }));
    }
    const targetAddress = el.serverIpInput.value.trim() || state.currentServer?.address;
    const parsed = parseServerAddress(targetAddress);
    if (!parsed.ok) {
      showInputError(parsed.error);
      return [];
    }
    return [{ address: parsed.address, edition: state.edition }];
  }

  async function startBackendMonitor(webhookUrl) {
    const intervalSec = Number(el.monitorIntervalSelect.value || 180);
    const triggerMode = el.monitorTriggerSelect.value;
    const targets = await resolveMonitorTargets();
    if (!targets.length) return;

    try {
      for (const target of targets) {
        await fetch('./api/monitors/upsert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            webhookUrl,
            address: target.address,
            edition: target.edition,
            botName: el.botNameInput.value.trim() || 'MC Pulse Bot',
            customMsg: el.customMsgInput.value.trim(),
            includePlayers: el.includePlayersCheck.checked,
            includeMotd: el.includeMotdCheck.checked,
            editMessage: el.editMessageCheck.checked,
            intervalSec,
            triggerMode,
            enabled: true,
            runImmediately: true,
          }),
        });
      }
      appendActivityLog(`Đã bật theo dõi 24/7 trên Host cho ${targets.length} server.`);
      showWebhookFeedback('success', `Host 24/7 đã bắt đầu theo dõi ${targets.length} server!`);
      await refreshTrackedServers();
    } catch (err) {
      showWebhookFeedback('error', `Không thể bật theo dõi trên Host: ${err.message}`);
    }
  }

  async function stopBackendMonitor(webhookUrl) {
    try {
      await fetch('./api/monitors/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl }),
      });
      state.nextCheckEpochMs = 0;
      appendActivityLog('Đã tạm dừng theo dõi 24/7 trên Host.');
      showWebhookFeedback('success', 'Đã tạm dừng theo dõi tự động trên Host.');
      await refreshTrackedServers();
    } catch (err) {
      showWebhookFeedback('error', `Không thể dừng theo dõi trên Host: ${err.message}`);
    }
  }

  async function runBrowserMonitorCycle(targets, intervalSec, isInitial) {
    const nextDue = Date.now() + intervalSec * 1000;
    state.nextCheckEpochMs = nextDue;

    const latestList = state.trackedServers.length > 0
      ? state.trackedServers.map((m) => ({ address: m.address, edition: m.edition, lastOnline: m.online }))
      : targets;

    for (const target of latestList) {
      const latest = await handleCheckServer(target.address, target.edition, true);
      if (!latest) continue;

      const triggerMode = el.monitorTriggerSelect.value;
      const prevOnline = typeof target.lastOnline === 'boolean' ? target.lastOnline : state.lastMonitoredOnline;
      const statusChanged = prevOnline !== null && prevOnline !== undefined && latest.online !== prevOnline;

      if (triggerMode === 'always' || (isInitial && triggerMode === 'always') || statusChanged) {
        await sendCurrentServerToDiscord(true);
      } else {
        state.lastWebhookCheckEpochMs = Date.now();
        appendActivityLog(
          `Kiểm tra ${latest.address}: ${latest.online ? 'Online' : 'Offline'} (${latest.playersOnline}/${latest.playersMax}) — giữ nguyên.`
        );
      }
      state.lastMonitoredOnline = latest.online;
    }

    updateMonitorTimingDisplay();
    updateCountdownText();
    updateDiscordPreview();
  }

  async function startMonitor(targets) {
    const intervalSec = Number(el.monitorIntervalSelect.value || 180);
    el.monitorStateBadge.textContent = 'Đang chạy';
    el.monitorStateBadge.classList.add('active');
    el.toggleMonitorBtn.textContent = 'Dừng theo dõi tự động';
    el.monitorCountdown.classList.remove('hidden');

    appendActivityLog(`Bắt đầu theo dõi ${targets.length} server mỗi ${intervalSec / 60} phút.`);
    state.nextCheckEpochMs = Date.now() + intervalSec * 1000;
    updateMonitorTimingDisplay();
    updateCountdownText();

    await runBrowserMonitorCycle(targets, intervalSec, true);

    state.countdownTimerId = setInterval(updateCountdownText, 1000);
    state.monitorTimerId = setInterval(async () => {
      await runBrowserMonitorCycle(targets, intervalSec, false);
    }, intervalSec * 1000);
  }

  function stopMonitor() {
    clearInterval(state.monitorTimerId);
    clearInterval(state.countdownTimerId);
    state.monitorTimerId = null;
    state.countdownTimerId = null;
    state.lastMonitoredOnline = null;
    state.nextCheckEpochMs = 0;

    el.monitorStateBadge.textContent = 'Đang tắt';
    el.monitorStateBadge.classList.remove('active');
    el.toggleMonitorBtn.textContent = 'Bắt đầu theo dõi tự động';
    el.monitorCountdown.classList.add('hidden');
    updateMonitorTimingDisplay();
    renderTrackedServers();
    appendActivityLog('Đã dừng theo dõi tự động.');
  }

  function updateMonitorTimingDisplay() {
    el.lastWebhookCheckTime.textContent = state.lastWebhookCheckEpochMs
      ? formatTime(new Date(state.lastWebhookCheckEpochMs))
      : 'Chưa có';

    if (state.nextCheckEpochMs && (state.monitorTimerId || state.trackedServers.some((m) => m.enabled))) {
      const rem = formatDurationRemaining(Math.max(0, state.nextCheckEpochMs - Date.now()));
      el.nextWebhookCheckTime.textContent = `${formatTime(new Date(state.nextCheckEpochMs))} (${rem})`;
    } else {
      el.nextWebhookCheckTime.textContent = 'Đang tắt';
    }
  }

  function formatDurationRemaining(ms) {
    const remainingSec = Math.max(0, Math.ceil(ms / 1000));
    const min = Math.floor(remainingSec / 60);
    const sec = String(remainingSec % 60).padStart(2, '0');
    return `${min}:${sec}`;
  }

  function updateCountdownText() {
    const remainingMs = Math.max(0, state.nextCheckEpochMs - Date.now());
    const remStr = formatDurationRemaining(remainingMs);
    el.monitorCountdown.textContent = `Lần kiểm tra tiếp theo sau ${remStr}`;
    updateMonitorTimingDisplay();

    // Update live next-check strings inside tracked list without rebuilding DOM
    const nextEls = el.trackedServersList.querySelectorAll('.tracked-next-time');
    state.trackedServers.forEach((item, idx) => {
      const node = nextEls[idx];
      if (!node) return;
      const dueMs = Number(item.nextCheckAt || state.nextCheckEpochMs || 0);
      if ((item.enabled || state.monitorTimerId) && dueMs > 0) {
        const diff = Math.max(0, dueMs - Date.now());
        node.textContent = `Tiếp theo: ${formatTime(new Date(dueMs))} (${formatDurationRemaining(diff)})`;
      }
    });
  }

  function appendActivityLog(text) {
    const li = document.createElement('li');
    li.textContent = `[${formatTime(new Date())}] ${text}`;
    el.activityLog.prepend(li);
    while (el.activityLog.children.length > 15) {
      el.activityLog.removeChild(el.activityLog.lastElementChild);
    }
  }

  // --- Persistence & Helpers ---
  function loadRecentServers() {
    try {
      const raw = localStorage.getItem(STORAGE_RECENT_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      state.recentServers = Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT) : [];
    } catch (_) {
      state.recentServers = [];
    }
  }

  function saveRecentServer(address, edition) {
    const next = state.recentServers.filter(
      (item) => !(item.address.toLowerCase() === address.toLowerCase() && item.edition === edition)
    );
    next.unshift({ address, edition });
    state.recentServers = next.slice(0, MAX_RECENT);
    try {
      localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(state.recentServers));
    } catch (_) {}
    renderRecentChips();
  }

  function renderRecentChips() {
    el.recentChips.textContent = '';
    if (state.recentServers.length === 0) {
      el.recentWrapper.classList.add('hidden');
      return;
    }

    el.recentWrapper.classList.remove('hidden');
    state.recentServers.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.ip = item.address;
      btn.dataset.edition = item.edition;

      const addrSpan = document.createElement('span');
      addrSpan.textContent = item.address;

      const tagSpan = document.createElement('span');
      tagSpan.className = 'chip-tag';
      tagSpan.textContent = item.edition;

      btn.appendChild(addrSpan);
      btn.appendChild(tagSpan);
      el.recentChips.appendChild(btn);
    });
  }

  function loadWebhookConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_WEBHOOK_KEY);
      if (!raw) return;
      const cfg = JSON.parse(raw);
      el.saveWebhookCheck.checked = true;
      if (cfg.url) el.webhookUrlInput.value = cfg.url;
      if (cfg.botName) el.botNameInput.value = cfg.botName;
      if (cfg.customMsg) el.customMsgInput.value = cfg.customMsg;
      if (typeof cfg.includePlayers === 'boolean') el.includePlayersCheck.checked = cfg.includePlayers;
      if (typeof cfg.includeMotd === 'boolean') el.includeMotdCheck.checked = cfg.includeMotd;
      if (typeof cfg.editMessage === 'boolean') el.editMessageCheck.checked = cfg.editMessage;
    } catch (_) {}
  }

  function persistWebhookIfEnabled() {
    if (!el.saveWebhookCheck.checked) {
      localStorage.removeItem(STORAGE_WEBHOOK_KEY);
      return;
    }

    const cfg = {
      url: el.webhookUrlInput.value.trim(),
      botName: el.botNameInput.value.trim(),
      customMsg: el.customMsgInput.value.trim(),
      includePlayers: el.includePlayersCheck.checked,
      includeMotd: el.includeMotdCheck.checked,
      editMessage: el.editMessageCheck.checked,
    };
    try {
      localStorage.setItem(STORAGE_WEBHOOK_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  function loadWebhookMessageMap() {
    try {
      const raw = localStorage.getItem(STORAGE_MESSAGE_MAP_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      state.webhookMessageMap = parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      state.webhookMessageMap = {};
    }
  }

  function saveWebhookMessageMap() {
    try {
      localStorage.setItem(STORAGE_MESSAGE_MAP_KEY, JSON.stringify(state.webhookMessageMap));
    } catch (_) {}
  }

  function getCurrentMessageMapKey() {
    const webhookUrl = el.webhookUrlInput.value.trim();
    if (!isValidDiscordWebhook(webhookUrl)) return '';
    try {
      const { webhookId } = parseWebhookEndpoint(webhookUrl);
      const addr = (state.currentServer?.address || el.serverIpInput.value || '').trim().toLowerCase();
      const ed = state.currentServer?.edition || state.edition;
      if (!addr) return '';
      return `${webhookId}::${ed}::${addr}`;
    } catch (_) {
      return '';
    }
  }

  function saveMessageIdForCurrentContext(messageId) {
    el.messageIdInput.value = messageId;
    const key = getCurrentMessageMapKey();
    if (key && messageId) {
      state.webhookMessageMap[key] = messageId;
      saveWebhookMessageMap();
    }
    updateSendButtonLabel();
  }

  function syncMessageIdInputForCurrentContext() {
    const key = getCurrentMessageMapKey();
    if (key && state.webhookMessageMap[key]) {
      el.messageIdInput.value = state.webhookMessageMap[key];
    } else if (key) {
      el.messageIdInput.value = '';
    }
    updateSendButtonLabel();
  }

  function syncMessageIdUi() {
    el.messageIdGroup.classList.toggle('hidden', !el.editMessageCheck.checked);
    updateSendButtonLabel();
  }

  function updateSendButtonLabel() {
    if (state.isSendingWebhook) return;
    const label = el.sendDiscordBtn.querySelector('.btn-label');
    const quickLabel = el.quickDiscordBtn.querySelector('span');
    const isEditingExisting =
      el.editMessageCheck.checked && /^\d{15,22}$/.test(el.messageIdInput.value.trim());

    label.textContent = isEditingExisting
      ? 'Cập nhật tin nhắn trên Discord'
      : 'Gửi thông tin server lên Discord';
    if (quickLabel) {
      quickLabel.textContent = isEditingExisting ? 'Cập nhật Discord' : 'Gửi Discord';
    }
  }

  function syncShareUrl(address, edition) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('ip', address);
      url.searchParams.set('edition', edition);
      window.history.replaceState({}, '', url.toString());
    } catch (_) {}
  }

  async function copyShareLink() {
    const ip = el.serverIpInput.value.trim() || state.currentServer?.address;
    const url = new URL(window.location.href);
    if (ip) {
      url.searchParams.set('ip', ip);
      url.searchParams.set('edition', state.edition);
    }

    try {
      await navigator.clipboard.writeText(url.toString());
      const span = el.copyShareBtn.querySelector('span');
      const prev = span.textContent;
      span.textContent = 'Đã sao chép!';
      setTimeout(() => {
        span.textContent = prev;
      }, 1800);
    } catch (_) {
      showWebhookFeedback('error', 'Trình duyệt không cho phép tự động sao chép liên kết.');
    }
  }

  function setCheckingLoading(loading) {
    state.isChecking = loading;
    el.checkBtn.disabled = loading;
    el.refreshBtn.disabled = loading;
    const label = el.checkBtn.querySelector('.btn-label');
    const spinner = el.checkBtn.querySelector('.spinner');
    label.textContent = loading ? 'Đang kiểm tra...' : 'Kiểm tra';
    spinner.classList.toggle('hidden', !loading);
  }

  function setWebhookLoading(loading) {
    state.isSendingWebhook = loading;
    el.sendDiscordBtn.disabled = loading;
    el.quickDiscordBtn.disabled = loading;
    el.testWebhookBtn.disabled = loading;
    const label = el.sendDiscordBtn.querySelector('.btn-label');
    const spinner = el.sendDiscordBtn.querySelector('.spinner');
    if (loading) {
      label.textContent = 'Đang cập nhật...';
    } else {
      updateSendButtonLabel();
    }
    spinner.classList.toggle('hidden', !loading);
  }

  function showInputError(msg) {
    el.inputError.textContent = msg;
    el.inputError.classList.remove('hidden');
  }

  function clearInputError() {
    el.inputError.textContent = '';
    el.inputError.classList.add('hidden');
  }

  function showWebhookFeedback(type, msg) {
    el.webhookFeedback.className = `feedback-banner ${type}`;
    el.webhookFeedback.textContent = msg;
    el.webhookFeedback.classList.remove('hidden');
  }

  function formatTime(date) {
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  init();
})();
