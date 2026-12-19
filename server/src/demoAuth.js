import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import express from 'express';

const lifetime = 8 * 60 * 60;
const digest = (value) => createHash('sha256').update(value).digest();

function loginPage(error = '') {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CostLog demo sign in</title><style>
  *{box-sizing:border-box}body{margin:0;background:#0b1020;color:#e5e7eb;font:16px system-ui,sans-serif;display:grid;min-height:100vh;place-items:center;padding:24px}main{width:min(100%,400px);padding:32px;background:#151d30;border:1px solid #334155;border-radius:16px}h1{margin:0 0 8px;font-size:28px}p{color:#aab8cc}label{display:block;margin-top:18px}input,button{width:100%;padding:12px;border-radius:8px;font:inherit;margin-top:6px}input{color:#fff;background:#0b1020;border:1px solid #475569}button{background:#60a5fa;color:#0b1020;font-weight:700;border:0;margin-top:24px;cursor:pointer}.error{color:#fca5a5}
  </style></head><body><main><h1>CostLog</h1><p>Sign in to the access-controlled demo.</p>${error ? `<p class="error" role="alert">${error}</p>` : ''}<form method="post" action="/login"><label>Username<input name="username" value="reviewer" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required autofocus></label><button type="submit">Sign in</button></form></main></body></html>`;
}

export function demoAuth(password, { secure = true } = {}) {
  if (!password || password.length < 24) throw new Error('A demo password of at least 24 characters is required.');
  const router = express.Router();
  const cookie = secure ? '__Host-costlog_session' : 'costlog_session';
  const expected = digest(`reviewer:${password}`);
  const sign = (expiry) => createHmac('sha256', password).update(`costlog-session:${expiry}`).digest('hex');
  let failures = 0;
  let windowEnd = Date.now() + 60000;

  function authenticated(request) {
    const value = (request.get('cookie') ?? '').split(';').map((part) => part.trim()).find((part) => part.startsWith(`${cookie}=`))?.slice(cookie.length + 1);
    const match = /^(\d{10})\.([a-f0-9]{64})$/.exec(value ?? '');
    if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
    return timingSafeEqual(Buffer.from(match[2], 'hex'), Buffer.from(sign(match[1]), 'hex'));
  }

  router.use((_request, response, next) => {
    response.set('Cache-Control', 'private, no-store');
    response.set('X-Content-Type-Options', 'nosniff');
    response.set('Referrer-Policy', 'same-origin');
    next();
  });
  router.get('/login', (request, response) => authenticated(request) ? response.redirect('/') : response.type('html').send(loginPage()));
  router.post('/login', express.urlencoded({ extended: false, limit: '2kb' }), (request, response) => {
    let origin;
    try { origin = new URL(request.get('origin')); } catch { return response.sendStatus(403); }
    if (origin.host !== request.get('host') || (secure && origin.protocol !== 'https:')) return response.sendStatus(403);
    if (Date.now() >= windowEnd) { failures = 0; windowEnd = Date.now() + 60000; }
    if (failures >= 20) return response.status(429).type('html').send(loginPage('Too many attempts. Try again in a minute.'));
    const { username, password: supplied } = request.body ?? {};
    const candidate = digest(`${typeof username === 'string' ? username : ''}:${typeof supplied === 'string' ? supplied : ''}`);
    if (!timingSafeEqual(candidate, expected)) {
      failures += 1;
      return response.status(401).type('html').send(loginPage('Incorrect username or password.'));
    }
    const expiry = String(Math.floor(Date.now() / 1000) + lifetime);
    response.cookie(cookie, `${expiry}.${sign(expiry)}`, { httpOnly: true, secure, sameSite: 'strict', path: '/', maxAge: lifetime * 1000 });
    return response.redirect(303, '/');
  });
  router.use((request, response, next) => {
    if (authenticated(request)) return next();
    if (request.path === '/api' || request.path.startsWith('/api/')) return response.status(401).json({ error: 'Sign in required' });
    if (request.method === 'GET' || request.method === 'HEAD') return response.redirect('/login');
    return response.sendStatus(401);
  });
  return router;
}
