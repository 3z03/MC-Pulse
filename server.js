'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 4618);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'monitors.json');
const SCHEDULER_TICK_MS = 5000;
const MAX_BODY_BYTES = 64 * 1024;

const STATIC_FILES = {
  '/': { file: 'index.html', mime: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', mime: 'text/html; charset=utf-8' },
  '/styles.css': { file: 'styles.css', mime: 'text/css; charset=utf-8' },
  '/app.js': { file: 'app.js', mime: 'application/javascript; charset=utf-8' },
};

// Store structure: { [webhookHash]: MonitorRecord[] }
let store = loadStore();
const runningKeys = new Set();

function loadStore() {
  try {
    if (!fs.existsSync(DATA_FILE)) return {};
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.error('[MC Pulse] Failed to read monitors.json:', err.message);
    return {};
  }
}

function saveStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.error('[MC Pulse] Failed to save monitors.json:', err.message);
  }
}

function hashWebhookUrl(webhookUrl) {
  return crypto.createHash('sha256').update(webhookUrl.trim()).digest('hex');
}

function isValidDiscordWebhook(url) {
  return /^https:\/\/(discord\.com|discordapp\.com|ptb\.discord\.com|canary\.discord\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+(\?.*)?$/.test(
    String(url || '').trim()
  );
}

function parseWebhookEndpoint(rawUrl) {
  const u = new URL(rawUrl.trim());
  const baseUrl = `${u.origin}${u.pathname.replace(/\/+$/, '')}`;
  const threadId = u.searchParams.get('thread_id');
  return { baseUrl, threadId };
}

function sanitizePublicMonitor(m) {
  return {
    address: m.address,
    edition: m.edition,
    messageId: m.messageId || '',
    online: typeof m.online === 'boolean' ? m.online : undefined,
    playersOnline: m.playersOnline ?? 0,
    playersMax: m.playersMax ?? 0,
    versionName: m.versionName || '',
    lastCheckedAt: m.lastCheckedAt || 0,
    nextCheckAt: m.nextCheckAt || 0,
    intervalSec: m.intervalSec || 180,
    triggerMode: m.triggerMode || 'always',
    enabled: Boolean(m.enabled),
  };
}

async function fetchJsonWithTimeout(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function checkMinecraftServer(address, edition) {
  const encoded = encodeURIComponent(address);
  const primaryUrl = `https://api.mcstatus.io/v2/status/${edition}/${encoded}`;
  const fallbackUrl =
    edition === 'bedrock'
      ? `https://api.mcsrvstat.us/bedrock/3/${encoded}`
      : `https://api.mcsrvstat.us/3/${encoded}`;

  try {
    const data = await fetchJsonWithTimeout(primaryUrl);
    const playersList = Array.isArray(data.players?.list)
      ? data.players.list.map((p) => p.name_clean || p.name_raw || p.name || '').filter(Boolean)
      : [];
    return {
      online: Boolean(data.online),
      address,
      edition,
      versionName: data.version?.name_clean || data.version?.name_raw || (data.online ? 'Không rõ' : 'Không khả dụng'),
      software: data.software || (data.online ? (edition === 'bedrock' ? 'Bedrock Server' : 'Minecraft Java') : 'Offline'),
      playersOnline: Number(data.players?.online ?? 0),
      playersMax: Number(data.players?.max ?? 0),
      playersList,
      motdClean: typeof data.motd?.clean === 'string' ? data.motd.clean : '',
      iconHttpUrl: edition === 'java' && data.online ? `https://api.mcstatus.io/v2/icon/${encoded}` : '',
      checkedAtMs: Date.now(),
      sourceApi: 'mcstatus.io',
    };
  } catch (_) {
    const data = await fetchJsonWithTimeout(fallbackUrl);
    const rawList = Array.isArray(data.players?.list)
      ? data.players.list
      : Array.isArray(data.players?.sample)
      ? data.players.sample
      : [];
    const playersList = rawList
      .map((p) => (typeof p === 'string' ? p : p.name || p.name_clean || ''))
      .filter(Boolean);
    const motdClean = Array.isArray(data.motd?.clean)
      ? data.motd.clean.join('\n')
      : typeof data.motd?.clean === 'string'
      ? data.motd.clean
      : '';
    return {
      online: Boolean(data.online),
      address,
      edition,
      versionName:
        typeof data.version === 'string'
          ? data.version
          : data.version?.name || (data.online ? 'Không rõ' : 'Không khả dụng'),
      software: data.software || (data.online ? (edition === 'bedrock' ? 'Bedrock Server' : 'Minecraft Java') : 'Offline'),
      playersOnline: Number(data.players?.online ?? 0),
      playersMax: Number(data.players?.max ?? 0),
      playersList,
      motdClean,
      iconHttpUrl: edition === 'java' && data.online ? `https://api.mcstatus.io/v2/icon/${encoded}` : '',
      checkedAtMs: Date.now(),
      sourceApi: 'mcsrvstat.us',
    };
  }
}

function formatPlayersForDiscord(server) {
  if (!server.online) return 'Máy chủ đang Offline';
  if (server.playersOnline === 0) return 'Không có người chơi nào online';
  if (server.playersList.length === 0) {
    return `Có ${server.playersOnline} người chơi (máy chủ ẩn danh sách tên)`;
  }
  const parts = [];
  let len = 0;
  for (let i = 0; i < server.playersList.length; i += 1) {
    const safeName = server.playersList[i].replace(/[`*_~|]/g, '\\$&');
    const tok = i === 0 ? `\`${safeName}\`` : `, \`${safeName}\``;
    if (len + tok.length > 940) {
      const rem = Math.max(server.playersOnline, server.playersList.length) - i;
      parts.push(` ... và **+${rem}** người chơi khác`);
      break;
    }
    parts.push(tok);
    len += tok.length;
  }
  return parts.join('');
}

function buildEmbedPayload(monitor, server, nextCheckAt) {
  const fields = [
    { name: 'Trạng thái', value: server.online ? '🟢 Đang Online' : '🔴 Đang Offline', inline: true },
    { name: 'Phiên bản', value: server.versionName || 'Không rõ', inline: true },
    { name: 'Người chơi', value: `${server.playersOnline} / ${server.playersMax}`, inline: true },
    {
      name: 'Địa chỉ IP',
      value: `\`${server.address}\` (${server.edition === 'bedrock' ? 'Bedrock' : 'Java'})`,
      inline: true,
    },
  ];

  if (server.online && server.software) {
    fields.push({ name: 'Phần mềm', value: server.software, inline: true });
  }
  if (monitor.includePlayers !== false) {
    fields.push({
      name: 'Danh sách người chơi đang online',
      value: formatPlayersForDiscord(server),
      inline: false,
    });
  }

  const checkedUnix = Math.floor(server.checkedAtMs / 1000);
  fields.push({
    name: 'Thời gian kiểm tra',
    value: `<t:${checkedUnix}:T> (<t:${checkedUnix}:R>)`,
    inline: true,
  });

  if (monitor.enabled && nextCheckAt > Date.now()) {
    const nextUnix = Math.floor(nextCheckAt / 1000);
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
    footer: { text: `MC Pulse Host • Nguồn ${server.sourceApi}` },
    timestamp: new Date(server.checkedAtMs).toISOString(),
  };

  if (monitor.includeMotd !== false && server.online && server.motdClean) {
    embed.description = `**MOTD:**\n\`\`\`\n${server.motdClean.slice(0, 350)}\n\`\`\``;
  }
  if (server.iconHttpUrl) {
    embed.thumbnail = { url: server.iconHttpUrl };
  }

  return {
    username: monitor.botName || 'MC Pulse Bot',
    content: monitor.customMsg || undefined,
    embeds: [embed],
  };
}

async function sendOrEditDiscord(monitor, fullPayload) {
  const { baseUrl, threadId } = parseWebhookEndpoint(monitor.webhookUrl);
  const threadQuery = threadId ? `?thread_id=${encodeURIComponent(threadId)}` : '';
  const postQuery = threadId ? `?wait=true&thread_id=${encodeURIComponent(threadId)}` : '?wait=true';

  const editMode = monitor.editMessage !== false;
  const msgId = String(monitor.messageId || '').trim();

  if (editMode && /^\d{15,22}$/.test(msgId)) {
    const patchRes = await fetch(`${baseUrl}/messages/${msgId}${threadQuery}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: fullPayload.content || '', embeds: fullPayload.embeds }),
    });

    if (patchRes.ok) {
      return msgId;
    }
    if (patchRes.status !== 404) {
      throw new Error(`Discord PATCH HTTP ${patchRes.status}`);
    }
  }

  const postRes = await fetch(`${baseUrl}${postQuery}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fullPayload),
  });
  if (!postRes.ok) {
    throw new Error(`Discord POST HTTP ${postRes.status}`);
  }
  const created = await postRes.json();
  return created?.id || msgId;
}

async function executeMonitorCheck(webhookHash, monitor, forceSend = false) {
  const runKey = `${webhookHash}::${monitor.edition}::${monitor.address.toLowerCase()}`;
  if (runningKeys.has(runKey)) return;
  runningKeys.add(runKey);

  try {
    const server = await checkMinecraftServer(monitor.address, monitor.edition);
    const prevOnline = typeof monitor.online === 'boolean' ? monitor.online : null;
    const statusChanged = prevOnline !== null && server.online !== prevOnline;

    monitor.online = server.online;
    monitor.playersOnline = server.playersOnline;
    monitor.playersMax = server.playersMax;
    monitor.versionName = server.versionName;
    monitor.lastCheckedAt = server.checkedAtMs;

    const intervalMs = Math.max(30, Number(monitor.intervalSec || 180)) * 1000;
    monitor.nextCheckAt = monitor.enabled ? server.checkedAtMs + intervalMs : 0;

    if (forceSend || monitor.triggerMode === 'always' || statusChanged) {
      const payload = buildEmbedPayload(monitor, server, monitor.nextCheckAt);
      const savedMsgId = await sendOrEditDiscord(monitor, payload);
      if (savedMsgId) monitor.messageId = savedMsgId;
    }

    saveStore();
  } catch (err) {
    console.error(`[MC Pulse] Monitor error for ${monitor.address}:`, err.message);
    if (monitor.enabled) {
      const intervalMs = Math.max(30, Number(monitor.intervalSec || 180)) * 1000;
      monitor.nextCheckAt = Date.now() + intervalMs;
      saveStore();
    }
  } finally {
    runningKeys.delete(runKey);
  }
}

setInterval(() => {
  const now = Date.now();
  for (const [webhookHash, list] of Object.entries(store)) {
    if (!Array.isArray(list)) continue;
    for (const monitor of list) {
      if (!monitor.enabled) continue;
      if (!monitor.nextCheckAt || now >= monitor.nextCheckAt) {
        executeMonitorCheck(webhookHash, monitor, false);
      }
    }
  }
}, SCHEDULER_TICK_MS);

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (_) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;

  if (req.method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, { ok: true, mode: 'backend', now: Date.now() });
    return;
  }

  if (req.method === 'POST' && pathname.startsWith('/api/monitors/')) {
    try {
      const body = await readJsonBody(req);
      const webhookUrl = String(body.webhookUrl || '').trim();
      if (!isValidDiscordWebhook(webhookUrl)) {
        sendJson(res, 400, { error: 'Discord Webhook URL không hợp lệ.' });
        return;
      }
      const webhookHash = hashWebhookUrl(webhookUrl);
      if (!Array.isArray(store[webhookHash])) store[webhookHash] = [];
      const list = store[webhookHash];

      if (pathname === '/api/monitors/list') {
        sendJson(res, 200, { monitors: list.map(sanitizePublicMonitor) });
        return;
      }

      if (pathname === '/api/monitors/pause') {
        list.forEach((m) => {
          m.enabled = false;
          m.nextCheckAt = 0;
        });
        saveStore();
        sendJson(res, 200, { ok: true, monitors: list.map(sanitizePublicMonitor) });
        return;
      }

      const address = String(body.address || '').trim();
      const edition = body.edition === 'bedrock' ? 'bedrock' : 'java';
      if (!address) {
        sendJson(res, 400, { error: 'Thiếu địa chỉ server Minecraft.' });
        return;
      }

      const idx = list.findIndex(
        (m) => m.address.toLowerCase() === address.toLowerCase() && m.edition === edition
      );

      if (pathname === '/api/monitors/delete') {
        store[webhookHash] = list.filter(
          (m) => !(m.address.toLowerCase() === address.toLowerCase() && m.edition === edition)
        );
        saveStore();
        sendJson(res, 200, { ok: true, monitors: store[webhookHash].map(sanitizePublicMonitor) });
        return;
      }

      if (pathname === '/api/monitors/upsert') {
        const existing = idx >= 0 ? list[idx] : {};
        const intervalSec = Math.max(30, Number(body.intervalSec || existing.intervalSec || 180));
        const enabled = typeof body.enabled === 'boolean' ? body.enabled : Boolean(existing.enabled);

        const updated = {
          ...existing,
          webhookUrl,
          address,
          edition,
          messageId: body.messageId || existing.messageId || '',
          online: typeof body.online === 'boolean' ? body.online : existing.online,
          playersOnline: body.playersOnline ?? existing.playersOnline ?? 0,
          playersMax: body.playersMax ?? existing.playersMax ?? 0,
          versionName: body.versionName || existing.versionName || '',
          lastCheckedAt: body.lastCheckedAt || existing.lastCheckedAt || 0,
          botName: body.botName || existing.botName || 'MC Pulse Bot',
          customMsg: typeof body.customMsg === 'string' ? body.customMsg : existing.customMsg || '',
          includePlayers:
            typeof body.includePlayers === 'boolean'
              ? body.includePlayers
              : existing.includePlayers !== false,
          includeMotd:
            typeof body.includeMotd === 'boolean' ? body.includeMotd : existing.includeMotd !== false,
          editMessage:
            typeof body.editMessage === 'boolean' ? body.editMessage : existing.editMessage !== false,
          intervalSec,
          triggerMode: body.triggerMode || existing.triggerMode || 'always',
          enabled,
          nextCheckAt: enabled ? Date.now() + intervalSec * 1000 : 0,
        };

        if (idx >= 0) {
          list[idx] = updated;
        } else {
          list.unshift(updated);
        }
        saveStore();

        if (body.runImmediately) {
          await executeMonitorCheck(webhookHash, updated, true);
        }

        sendJson(res, 200, { ok: true, monitors: list.map(sanitizePublicMonitor) });
        return;
      }

      if (pathname === '/api/monitors/check-now') {
        let target = idx >= 0 ? list[idx] : null;
        if (!target) {
          target = {
            webhookUrl,
            address,
            edition,
            intervalSec: 180,
            triggerMode: 'always',
            editMessage: true,
            enabled: false,
          };
          list.unshift(target);
        }
        await executeMonitorCheck(webhookHash, target, true);
        sendJson(res, 200, { ok: true, monitors: list.map(sanitizePublicMonitor) });
        return;
      }

      sendJson(res, 404, { error: 'Unknown API endpoint' });
      return;
    } catch (err) {
      sendJson(res, 500, { error: err.message });
      return;
    }
  }

  if (req.method === 'GET' && STATIC_FILES[pathname]) {
    const entry = STATIC_FILES[pathname];
    const filePath = path.resolve(ROOT_DIR, entry.file);
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      res.writeHead(200, { 'Content-Type': entry.mime });
      res.end(content);
    });
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, HOST, () => {
  console.log(`MC Pulse server listening on http://${HOST}:${PORT}`);
});
