import { createReadStream } from 'node:fs';
import { createServer, request as requestHttp } from 'node:http';
import { execFile as execFileCallback, spawn } from 'node:child_process';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT, 'public');
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 4173);
const PUBLIC_ORIGIN = `http://${HOST}:${PORT}`;
const AUTH_DIR = path.join(os.homedir(), 'Library', 'Application Support', 'MultiKee Video Tutorial Studio');
const AUTH_FILE = path.join(AUTH_DIR, 'login-account.json');
const COOKIE_NAME = 'multikee_studio_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_FAILURES = 8;
const scrypt = promisify(scryptCallback);
const execFile = promisify(execFileCallback);
const KEYCHAIN_SERVICE = 'com.multikee.video-tutorial-studio.login';
const KEYCHAIN_ACCOUNT = 'studio-login';

let account = await loadAccount();
let activeSession = null;
let appChild = null;
let appPort = 0;
let appSecret = '';
let appStartPromise = null;
let appStopPromise = null;
const loginFailures = new Map();

function sendJson(res, status, body, headers = {}) {
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': data.length,
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(data);
}

function sessionCookie(token, maxAge = SESSION_TTL_MS / 1000) {
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.max(0, Math.floor(maxAge))}`;
}

function requestCookie(req) {
  const cookies = String(req.headers.cookie || '').split(';');
  for (const item of cookies) {
    const [name, ...value] = item.trim().split('=');
    if (name === COOKIE_NAME) return value.join('=');
  }
  return '';
}

function getSession(req) {
  const token = requestCookie(req);
  if (!activeSession || !token || token !== activeSession.token) return null;
  if (activeSession.expiresAt <= Date.now()) {
    activeSession = null;
    return null;
  }
  activeSession.expiresAt = Date.now() + SESSION_TTL_MS;
  return activeSession;
}

function validSameOrigin(req) {
  const origin = String(req.headers.origin || '');
  return origin === PUBLIC_ORIGIN || origin === `http://localhost:${PORT}`;
}

async function readJson(req, maxBytes = 8192) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > maxBytes) throw new Error('请求内容太大。');
    chunks.push(chunk);
  }
  const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('请求格式不正确。');
  return value;
}

async function readLoginForm(req, maxBytes = 8192) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > maxBytes) throw new Error('请求内容太大。');
    chunks.push(chunk);
  }
  const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
  return {
    username: form.get('username') || '',
    password: form.get('password') || '',
    confirmPassword: form.get('confirmPassword') || '',
    rememberCredentials: form.get('rememberCredentials') === 'on',
  };
}

async function saveRememberedCredentials(username, password) {
  try {
    const credentials = JSON.stringify({ username, password });
    await execFile('/usr/bin/security', [
      'add-generic-password', '-U', '-s', KEYCHAIN_SERVICE, '-a', KEYCHAIN_ACCOUNT, '-w', credentials,
    ], { timeout: 10000, maxBuffer: 1024 * 1024 });
  } catch (cause) {
    const error = new Error('无法将账号保存到这台 Mac 的钥匙串。', { cause });
    error.code = 'KEYCHAIN';
    throw error;
  }
}

async function clearRememberedCredentials() {
  try {
    await execFile('/usr/bin/security', [
      'delete-generic-password', '-s', KEYCHAIN_SERVICE, '-a', KEYCHAIN_ACCOUNT,
    ], { timeout: 10000, maxBuffer: 1024 * 1024 });
  } catch { /* The item may not exist yet. */ }
}

async function loadRememberedCredentials() {
  try {
    const { stdout } = await execFile('/usr/bin/security', [
      'find-generic-password', '-s', KEYCHAIN_SERVICE, '-a', KEYCHAIN_ACCOUNT, '-w',
    ], { timeout: 10000, maxBuffer: 1024 * 1024 });
    const credentials = JSON.parse(stdout.trim());
    if (typeof credentials.username !== 'string' || typeof credentials.password !== 'string') return null;
    return credentials;
  } catch {
    return null;
  }
}

function redirectLogin(res, error = '') {
  res.writeHead(303, {
    Location: error ? `/?error=${encodeURIComponent(error)}` : '/',
    'Cache-Control': 'no-store',
    'Content-Length': '0',
  });
  res.end();
}

async function loadAccount() {
  try {
    const saved = JSON.parse(await readFile(AUTH_FILE, 'utf8'));
    if (typeof saved.username !== 'string' || !/^[\p{L}\p{N}._-]{2,40}$/u.test(saved.username)
      || !/^[a-f0-9]{64}$/i.test(saved.salt || '') || !/^[a-f0-9]{128}$/i.test(saved.passwordHash || '')) {
      throw new Error('本机登录账户文件格式无效。');
    }
    return { username: saved.username, salt: saved.salt, passwordHash: saved.passwordHash };
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function validUsername(value) {
  const username = String(value || '').trim();
  if (!/^[\p{L}\p{N}._-]{2,40}$/u.test(username)) throw new Error('账户名需为 2–40 位字母、数字、汉字、点、下划线或短横线。');
  return username;
}

function validPassword(value) {
  const password = String(value || '');
  if (Array.from(password).length < 8 || password.length > 128) throw new Error('密码长度需要为 8–128 个字符。');
  return password;
}

async function makePasswordHash(password, saltHex) {
  const result = await scrypt(password, Buffer.from(saltHex, 'hex'), 64, { N: 1 << 14, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return Buffer.from(result).toString('hex');
}

async function createAccount(body) {
  if (account) { const error = new Error('本机账户已经设置，请直接登录。'); error.code = 'ACCOUNT_EXISTS'; throw error; }
  const username = validUsername(body.username);
  const password = validPassword(body.password);
  if (password !== String(body.confirmPassword || '')) throw new Error('两次输入的密码不一致。');
  const salt = randomBytes(32).toString('hex');
  const passwordHash = await makePasswordHash(password, salt);
  await mkdir(AUTH_DIR, { recursive: true, mode: 0o700 });
  await chmod(AUTH_DIR, 0o700).catch(() => {});
  try {
    await writeFile(AUTH_FILE, JSON.stringify({ username, salt, passwordHash, version: 1 }), { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    await chmod(AUTH_FILE, 0o600).catch(() => {});
  } catch (error) {
    if (error.code === 'EEXIST') {
      account = await loadAccount();
      const alreadyExists = new Error('本机账户已经设置，请直接登录。');
      alreadyExists.code = 'ACCOUNT_EXISTS';
      throw alreadyExists;
    }
    throw error;
  }
  account = { username, salt, passwordHash };
}

function loginRateLimited(req) {
  const key = req.socket.remoteAddress || 'local';
  const now = Date.now();
  const current = loginFailures.get(key);
  if (!current || now - current.startedAt >= LOGIN_WINDOW_MS) {
    loginFailures.set(key, { startedAt: now, failures: 0 });
    return false;
  }
  return current.failures >= MAX_LOGIN_FAILURES;
}

function noteFailedLogin(req) {
  const key = req.socket.remoteAddress || 'local';
  const now = Date.now();
  const current = loginFailures.get(key);
  if (!current || now - current.startedAt >= LOGIN_WINDOW_MS) loginFailures.set(key, { startedAt: now, failures: 1 });
  else current.failures += 1;
}

async function verifyAccount(usernameValue, passwordValue) {
  const username = String(usernameValue || '').trim();
  const password = String(passwordValue || '');
  if (!account || username !== account.username || password.length > 128) return false;
  const candidate = Buffer.from(await makePasswordHash(password, account.salt), 'hex');
  const expected = Buffer.from(account.passwordHash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function startApplication() {
  if (appChild && appPort && appChild.exitCode == null) return Promise.resolve(appPort);
  if (appStartPromise) return appStartPromise;
  if (appStopPromise) return appStopPromise.then(() => startApplication());
  appStartPromise = new Promise((resolve, reject) => {
    const secret = randomBytes(32).toString('hex');
    const child = spawn(process.execPath, [path.join(ROOT, 'server.mjs')], {
      cwd: ROOT,
      env: {
        ...process.env,
        HOST,
        PORT: '0',
        PUBLIC_APP_ORIGINS: `${PUBLIC_ORIGIN},http://localhost:${PORT}`,
        LOCAL_GATEWAY_SECRET: secret,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    appChild = child;
    appSecret = secret;
    let output = '';
    let settled = false;
    const timeout = setTimeout(() => finish(new Error('视频制作服务启动超时。')), 30000);
    const finish = (error, port = 0) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (error) {
        if (appChild === child) { appChild = null; appPort = 0; appSecret = ''; }
        if (child.exitCode == null && child.signalCode == null) child.kill('SIGTERM');
        reject(error);
      }
      else { appPort = port; resolve(port); }
    };
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      output = (output + chunk).slice(-8000);
      const match = output.match(/Tutorial Studio listening at http:\/\/[^:\s]+:(\d+)/);
      if (match) finish(null, Number(match[1]));
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => { console.error(`[video-service] ${String(chunk).slice(-3000)}`); });
    child.once('error', error => finish(error));
    child.once('exit', code => {
      if (appChild === child) { appChild = null; appPort = 0; appSecret = ''; }
      if (!settled) finish(new Error(`视频制作服务未能启动（退出码 ${code ?? '未知'}）。`));
    });
  }).finally(() => { appStartPromise = null; });
  return appStartPromise;
}

async function stopApplication() {
  if (appStopPromise) return appStopPromise;
  appStopPromise = (async () => {
    if (appStartPromise) await appStartPromise.catch(() => {});
    const child = appChild;
    if (!child) { appPort = 0; appSecret = ''; return; }
    if (child.exitCode == null && child.signalCode == null) {
      const exited = new Promise(resolve => child.once('exit', resolve));
      child.kill('SIGTERM');
      const graceful = await Promise.race([exited.then(() => true), new Promise(resolve => setTimeout(() => resolve(false), 8000))]);
      if (!graceful && child.exitCode == null && child.signalCode == null) {
        child.kill('SIGKILL');
        await exited;
      }
    }
    if (appChild === child) { appChild = null; appPort = 0; appSecret = ''; }
  })().finally(() => { appStopPromise = null; });
  return appStopPromise;
}

function loginPage(res) {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  createReadStream(path.join(PUBLIC_DIR, 'login.html')).pipe(res);
}

function serveLoginAsset(res, filename) {
  const types = { 'login.css': 'text/css; charset=utf-8', 'login.js': 'text/javascript; charset=utf-8' };
  res.writeHead(200, { 'Content-Type': types[filename], 'Cache-Control': 'no-store' });
  createReadStream(path.join(PUBLIC_DIR, filename)).pipe(res);
}

function proxyApplication(req, res, session) {
  return startApplication().then(() => new Promise(resolve => {
    const headers = { ...req.headers, host: `${HOST}:${appPort}`, 'x-video-studio-gateway-secret': appSecret };
    const upstream = requestHttp({ hostname: HOST, port: appPort, method: req.method, path: req.url, headers }, upstreamRes => {
      if (req.url?.split('?')[0] === '/runtime-config.js' && req.method === 'GET') {
        const chunks = [];
        upstreamRes.on('data', chunk => chunks.push(chunk));
        upstreamRes.on('end', () => {
          const source = Buffer.concat(chunks).toString('utf8');
          const config = /localLifecycleAuth\s*:\s*(?:true|false)/.test(source)
            ? source.replace(/localLifecycleAuth\s*:\s*(?:true|false)/, 'localLifecycleAuth: true')
            : source.replace(/requireAccessCode\s*:\s*false/, 'requireAccessCode: false, localLifecycleAuth: true');
          const body = Buffer.from(config);
          res.writeHead(upstreamRes.statusCode || 200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-store', 'Set-Cookie': sessionCookie(session.token) });
          res.end(body);
          resolve();
        });
        return;
      }
      res.writeHead(upstreamRes.statusCode || 502, { ...upstreamRes.headers, 'Set-Cookie': sessionCookie(session.token) });
      upstreamRes.pipe(res);
      upstreamRes.once('end', resolve);
    });
    upstream.once('error', error => {
      if (!res.headersSent) sendJson(res, 503, { error: '视频制作服务暂时不可用，请重新登录启动。' });
      else res.destroy(error);
      resolve();
    });
    req.pipe(upstream);
    res.once('close', () => { if (!res.writableEnded) upstream.destroy(); });
  }));
}

async function handleRequest(req, res) {
  const url = new URL(req.url || '/', PUBLIC_ORIGIN);
  if (req.headers.host !== `${HOST}:${PORT}` && req.headers.host !== `localhost:${PORT}`) return sendJson(res, 403, { error: '请求地址无效。' });

  if (req.method === 'GET' && url.pathname === '/auth/remembered-credentials') {
    const sameOriginFetch = req.headers['sec-fetch-site'] === 'same-origin';
    if (!sameOriginFetch || !String(req.headers.accept || '').includes('application/json')) return sendJson(res, 403, { error: '跨站请求已拒绝。' });
    return sendJson(res, 200, { credentials: await loadRememberedCredentials() });
  }
  if (req.method === 'GET' && url.pathname === '/auth/status') return sendJson(res, 200, { setupRequired: !account, username: account?.username || '' });
  if ((url.pathname === '/auth/setup' || url.pathname === '/auth/login' || url.pathname === '/auth/logout') && req.method !== 'POST') {
    res.writeHead(405, { Allow: 'POST', 'Cache-Control': 'no-store' });
    return res.end();
  }
  if (['/auth/setup', '/auth/login', '/auth/logout'].includes(url.pathname) && !validSameOrigin(req)) return sendJson(res, 403, { error: '跨站请求已拒绝。' });

  if (req.method === 'POST' && url.pathname === '/auth/setup') {
    if (account) return redirectLogin(res, 'account');
    let body;
    try {
      body = await readLoginForm(req);
      validUsername(body.username);
      validPassword(body.password);
      if (body.password !== String(body.confirmPassword || '')) throw new Error('两次输入的密码不一致。');
      if (body.rememberCredentials) await saveRememberedCredentials(body.username, body.password);
      await createAccount(body);
    } catch (error) {
      return redirectLogin(res, error.code === 'ACCOUNT_EXISTS' ? 'account' : error.code === 'KEYCHAIN' ? 'remember' : 'setup');
    }
    try {
      await startApplication();
      activeSession = { token: randomBytes(32).toString('hex'), expiresAt: Date.now() + SESSION_TTL_MS };
      res.writeHead(303, { Location: '/', 'Cache-Control': 'no-store', 'Content-Length': '0', 'Set-Cookie': sessionCookie(activeSession.token) });
      return res.end();
    } catch { return redirectLogin(res, 'service'); }
  }
  if (req.method === 'POST' && url.pathname === '/auth/login') {
    if (!account) return redirectLogin(res, 'setup');
    if (loginRateLimited(req)) return redirectLogin(res, 'rate');
    try {
      const body = await readLoginForm(req);
      if (!await verifyAccount(body.username, body.password)) {
        noteFailedLogin(req);
        return redirectLogin(res, 'credentials');
      }
      if (body.rememberCredentials) await saveRememberedCredentials(body.username.trim(), body.password);
      else await clearRememberedCredentials();
      loginFailures.delete(req.socket.remoteAddress || 'local');
      await startApplication();
      activeSession = { token: randomBytes(32).toString('hex'), expiresAt: Date.now() + SESSION_TTL_MS };
      res.writeHead(303, { Location: '/', 'Cache-Control': 'no-store', 'Content-Length': '0', 'Set-Cookie': sessionCookie(activeSession.token) });
      return res.end();
    } catch (error) {
      console.error(`[login-gateway] login service start failed: ${error.message || 'unknown error'}`);
      return redirectLogin(res, error.code === 'KEYCHAIN' ? 'remember' : 'service');
    }
  }
  if (req.method === 'POST' && url.pathname === '/auth/logout') {
    const session = getSession(req);
    activeSession = null;
    await stopApplication();
    return sendJson(res, 200, { ok: true, stopped: true }, { 'Set-Cookie': sessionCookie(session?.token || '', 0) });
  }

  const session = getSession(req);
  if (!session) {
    if (req.method === 'GET' && url.pathname === '/') return loginPage(res);
    if (req.method === 'GET' && url.pathname === '/login.css') return serveLoginAsset(res, 'login.css');
    if (req.method === 'GET' && url.pathname === '/login.js') return serveLoginAsset(res, 'login.js');
    return sendJson(res, 401, { error: '请先登录。' });
  }
  return proxyApplication(req, res, session);
}

const gateway = createServer((req, res) => {
  void handleRequest(req, res).catch(error => {
    if (!res.headersSent) sendJson(res, 500, { error: '登录服务发生错误，请稍后重试。' });
    else res.destroy(error);
    console.error(`[login-gateway] ${error.message || 'request failed'}`);
  });
});
gateway.requestTimeout = 0;
gateway.headersTimeout = 120000;
gateway.listen(PORT, HOST, () => console.log(`Video Studio login gateway listening at ${PUBLIC_ORIGIN}`));

const sessionExpiryTimer = setInterval(() => {
  if (!activeSession || activeSession.expiresAt > Date.now()) return;
  activeSession = null;
  void stopApplication();
}, 60000);
sessionExpiryTimer.unref?.();

async function shutdownGateway() {
  clearInterval(sessionExpiryTimer);
  activeSession = null;
  await stopApplication();
  gateway.close(() => process.exit(0));
  gateway.closeAllConnections?.();
  setTimeout(() => process.exit(0), 5000).unref?.();
}
process.once('SIGTERM', () => { void shutdownGateway(); });
process.once('SIGINT', () => { void shutdownGateway(); });
