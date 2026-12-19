import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';
import { sendLink } from './mail.js';
const r = Router();
const APP = process.env.APP_URL || 'http://localhost:5173';
const wrap = f => (req, res, next) => f(req, res, next).catch(next);
const fail = (res, error, code = 400) => res.status(code).json({ error });
const hash = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const isEmail = e => typeof e === 'string' && /^\S+@\S+\.\S+$/.test(e);
const goodPw = p => typeof p === 'string' && p.length >= 8 && p.length <= 72;
const one = async (sql, args) => (await db.query(sql, args)).rows[0];
const view = u => ({ name: u.name, email: u.email, role: u.role, avatar: u.avatar });
const sign = u => jwt.sign({ id: u.id, v: u.token_version }, process.env.JWT_SECRET, { expiresIn: '1d' });

export const authed = wrap(async (req, res, next) => {
  let t;
  try { t = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET); }
  catch { return fail(res, 'กรุณาเข้าสู่ระบบ', 401); }
  const u = await one('SELECT * FROM users WHERE id=$1', [t.id]);
  if (!u || u.token_version !== t.v) return fail(res, 'กรุณาเข้าสู่ระบบ', 401);
  req.user = u; next();
});
export const adminOnly = [authed, (req, res, next) => req.user.role === 'admin' ? next() : fail(res, 'เฉพาะผู้ดูแล', 403)];

async function mailToken(u, purpose, subject, to = u.email) {
  const token = crypto.randomBytes(32).toString('hex');
  await db.query(`UPDATE users SET mail_token=$1, mail_purpose=$2, mail_expires=now()+interval '1 hour' WHERE id=$3`,
    [hash(token), purpose, u.id]);
  await sendLink(to, subject, `${APP}/#${purpose}=${token}`);
}
const byToken = (token, purpose) => one('SELECT * FROM users WHERE mail_token=$1 AND mail_purpose=$2 AND mail_expires>now()', [hash(token), purpose]);
const CLEAR = 'mail_token=NULL, mail_purpose=NULL, mail_expires=NULL';

r.post('/register', wrap(async (req, res) => {
  const { name, email, password } = req.body ?? {};
  if (!name?.trim() || !isEmail(email) || !goodPw(password)) return fail(res, 'กรอกชื่อ อีเมล และรหัสผ่าน 8 ตัวขึ้นไป');
  const u = await one('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING *',
    [name.trim().slice(0, 60), email.toLowerCase(), await bcrypt.hash(password, 10)]);
  await mailToken(u, 'verify', 'ยืนยันอีเมลของคุณ');
  res.json({ ok: true });
}));
r.post('/verify', wrap(async (req, res) => {
  const u = await byToken(req.body?.token, 'verify');
  if (!u) return fail(res, 'ลิงก์หมดอายุหรือถูกใช้แล้ว');
  await db.query(`UPDATE users SET verified=true, email=COALESCE(pending_email,email), pending_email=NULL, ${CLEAR} WHERE id=$1`, [u.id]);
  res.json({ ok: true });
}));
r.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body ?? {};
  const u = await one('SELECT * FROM users WHERE email=$1', [String(email).toLowerCase()]);
  if (!u?.password_hash || !(await bcrypt.compare(String(password), u.password_hash))) return fail(res, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง', 401);
  if (!u.verified) { await mailToken(u, 'verify', 'ยืนยันอีเมลของคุณ'); return fail(res, 'ยังไม่ได้ยืนยันอีเมล เราส่งลิงก์ให้ใหม่แล้ว', 403); }
  res.json({ token: sign(u), user: view(u) });
}));
r.post('/forgot', wrap(async (req, res) => {
  const u = await one('SELECT * FROM users WHERE email=$1', [String(req.body?.email).toLowerCase()]);
  if (u) await mailToken(u, 'reset', 'ตั้งรหัสผ่านใหม่');
  res.json({ ok: true }); // ตอบเหมือนกันเสมอ ไม่บอกว่ามีบัญชีหรือไม่
}));
r.post('/reset', wrap(async (req, res) => {
  const { token, password } = req.body ?? {};
  if (!goodPw(password)) return fail(res, 'รหัสผ่านต้องมี 8 ตัวขึ้นไป');
  const u = await byToken(token, 'reset');
  if (!u) return fail(res, 'ลิงก์หมดอายุหรือถูกใช้แล้ว');
  await db.query(`UPDATE users SET password_hash=$1, verified=true, pending_email=NULL, token_version=token_version+1, ${CLEAR} WHERE id=$2`,
    [await bcrypt.hash(password, 10), u.id]);
  res.json({ ok: true });
}));
r.get('/me', authed, (req, res) => res.json(view(req.user)));
r.put('/me', authed, wrap(async (req, res) => {
  const { name, avatar } = req.body ?? {};
  if (!name?.trim() || (avatar && !(avatar.length < 200000 && /^(data:image\/jpeg;base64,|https:\/\/)/.test(avatar))))
    return fail(res, 'ชื่อหรือรูปไม่ถูกต้อง');
  res.json(view(await one('UPDATE users SET name=$1, avatar=$2 WHERE id=$3 RETURNING *', [name.trim().slice(0, 60), avatar || null, req.user.id])));
}));
r.post('/email', authed, wrap(async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!req.user.password_hash) return fail(res, 'กรุณาตั้งรหัสผ่านผ่านเมนูลืมรหัสผ่านก่อน');
  if (!isEmail(email) || !(await bcrypt.compare(String(password), req.user.password_hash))) return fail(res, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  const next = email.toLowerCase();
  if (await one('SELECT 1 FROM users WHERE email=$1', [next])) return fail(res, 'อีเมลนี้มีผู้ใช้แล้ว', 409);
  await db.query('UPDATE users SET pending_email=$1 WHERE id=$2', [next, req.user.id]);
  await mailToken(req.user, 'verify', 'ยืนยันอีเมลใหม่', next);
  res.json({ ok: true });
}));

const PROVIDERS = {
  google: { id: process.env.GOOGLE_CLIENT_ID, secret: process.env.GOOGLE_CLIENT_SECRET, scope: 'openid email profile',
    auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token',
    me: 'https://openidconnect.googleapis.com/v1/userinfo' },
  facebook: { id: process.env.FACEBOOK_APP_ID, secret: process.env.FACEBOOK_APP_SECRET, scope: 'email,public_profile',
    auth: 'https://www.facebook.com/dialog/oauth', token: 'https://graph.facebook.com/oauth/access_token',
    me: 'https://graph.facebook.com/me?fields=id,name,email' },
};
const back = (res, msg) => res.redirect(`${APP}/#error=${encodeURIComponent(msg)}`);
const callback = name => `${APP}/api/auth/${name}/callback`;

r.get('/:p(google|facebook)', (req, res) => {
  const name = req.params.p, p = PROVIDERS[name];
  if (!p.id || !p.secret) return back(res, `ยังไม่ได้ตั้งค่า ${name} ใน backend/.env`);
  const state = crypto.randomBytes(16).toString('hex');
  res.cookie('oauth_state', state, { httpOnly: true, sameSite: 'lax', maxAge: 600000, secure: APP.startsWith('https') });
  res.redirect(`${p.auth}?${new URLSearchParams({ client_id: p.id, redirect_uri: callback(name), response_type: 'code', scope: p.scope, state })}`);
});
r.get('/:p(google|facebook)/callback', wrap(async (req, res) => {
  const name = req.params.p, p = PROVIDERS[name];
  const saved = req.headers.cookie?.match(/oauth_state=([a-f0-9]+)/)?.[1];
  if (!req.query.code || !saved || saved !== req.query.state) return back(res, 'เข้าสู่ระบบไม่สำเร็จ');
  const t = await (await fetch(p.token, { method: 'POST', body: new URLSearchParams({ client_id: p.id, client_secret: p.secret,
    code: req.query.code, redirect_uri: callback(name), grant_type: 'authorization_code' }) })).json();
  const me = await (await fetch(p.me, { headers: { Authorization: `Bearer ${t.access_token}` } })).json();
  const pid = me.sub || me.id, email = me.email?.toLowerCase(), col = `${name}_id`;
  if (!pid || !email || (name === 'google' && !me.email_verified)) return back(res, 'ไม่ได้รับอีเมลจากบัญชีนี้');
  let u = await one(`SELECT * FROM users WHERE ${col}=$1`, [pid]);
  if (!u) {
    const same = await one('SELECT * FROM users WHERE email=$1', [email]);
    if (same && name !== 'google') return back(res, 'อีเมลนี้มีบัญชีแล้ว กรุณาเข้าด้วยวิธีเดิม');
    u = same
      // บัญชีที่ยังไม่ยืนยันอาจถูกคนอื่นสมัครไว้ จึงล้างรหัสผ่านเดิม
      ? await one(`UPDATE users SET google_id=$1, password_hash=CASE WHEN verified THEN password_hash END, verified=true, ${CLEAR} WHERE id=$2 RETURNING *`, [pid, same.id])
      : await one(`INSERT INTO users(name,email,${col},verified,avatar) VALUES($1,$2,$3,true,$4) RETURNING *`, [me.name || email, email, pid, me.picture || null]);
  }
  res.redirect(`${APP}/#token=${sign(u)}`);
}));
export default r;
