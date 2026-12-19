// ทดสอบ API อัตโนมัติ: npm run test:api
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const BASE = 'http://localhost:3200/api';
const env = Object.fromEntries(fs.readFileSync('backend/.env', 'utf8').split(/\r?\n/).filter(l => l.includes('=')).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
let server, log = '', n = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));

before(async () => {
  server = spawn(process.execPath, ['--env-file=backend/.env', 'backend/src/server.js'],
    { env: { ...process.env, PORT: '3200', SMTP_USER: '', SMTP_PASS: '' } });
  server.stdout.on('data', d => { log += d; });
  server.stderr.on('data', d => { log += d; });
  for (let i = 0; i < 50 && !log.includes('API พร้อมใช้งาน'); i++) await sleep(100);
  assert.ok(log.includes('API พร้อมใช้งาน'), 'เซิร์ฟเวอร์ไม่เริ่มทำงาน: ' + log);
});
after(() => server.kill());

async function call(path, { method, body, token } = {}) {
  const res = await fetch(BASE + path, { method: method || (body ? 'POST' : 'GET'), body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) } });
  return [res.status, await res.json().catch(() => null)];
}
async function mailToken(kind, email) {
  for (let i = 0; i < 30; i++) {
    const line = log.split('\n').filter(l => l.includes(`ถึง ${email}]`) && l.includes(`#${kind}=`)).pop();
    if (line) return line.match(/=([a-f0-9]+)\s*$/)[1];
    await sleep(100);
  }
  throw new Error('ไม่พบลิงก์อีเมลของ ' + email);
}
async function member(password = '12345678') {
  const email = `api${Date.now()}${n++}@example.com`;
  assert.equal((await call('/auth/register', { body: { name: 'ทดสอบ', email, password } }))[0], 200);
  assert.equal((await call('/auth/verify', { body: { token: await mailToken('verify', email) } }))[0], 200);
  const [, d] = await call('/auth/login', { body: { email, password } });
  return { email, token: d.token, password };
}
const admin = async () => (await call('/auth/login', { body: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD } }))[1].token;
const place = (name, extra = {}) => ({ name, category: 'ทดสอบ', description: 'รายการทดสอบ', lat: 13.8, lng: 100.06, ...extra });

test('สมัครสมาชิก: ข้อมูลไม่ถูกต้องถูกปฏิเสธ', async () => {
  assert.equal((await call('/auth/register', { body: { name: '', email: 'x', password: '1' } }))[0], 400);
  assert.equal((await call('/auth/register', { body: { name: 'a', email: 'a@b.co', password: '123' } }))[0], 400);
});
test('ต้องยืนยันอีเมลก่อนจึงล็อกอินได้', async () => {
  const email = `api${Date.now()}u@example.com`;
  await call('/auth/register', { body: { name: 'a', email, password: '12345678' } });
  assert.equal((await call('/auth/login', { body: { email, password: '12345678' } }))[0], 403);
  assert.equal((await call('/auth/register', { body: { name: 'a', email, password: '12345678' } }))[0], 409, 'อีเมลซ้ำต้องไม่ผ่าน');
});
test('ลิงก์ยืนยันอีเมลใช้ได้ครั้งเดียว และโทเคนมั่วใช้ไม่ได้', async () => {
  const m = await member();
  assert.equal((await call('/auth/verify', { body: { token: await mailToken('verify', m.email) } }))[0], 400);
  assert.equal((await call('/auth/verify', { body: { token: 'abc' } }))[0], 400);
});
test('ล็อกอินรหัสผ่านผิดได้ 401', async () => {
  const m = await member();
  assert.equal((await call('/auth/login', { body: { email: m.email, password: 'wrongpass1' } }))[0], 401);
});
test('ต้องมี token จึงดูสถานที่ได้', async () => {
  assert.equal((await call('/places'))[0], 401);
  assert.equal((await call('/places', { token: 'bad.token.x' }))[0], 401);
  const m = await member();
  const [s, rows] = await call('/places', { token: m.token });
  assert.equal(s, 200); assert.ok(rows.length > 0);
});
test('สมาชิกทั่วไปเพิ่ม แก้ ลบสถานที่ไม่ได้', async () => {
  const m = await member();
  assert.equal((await call('/places', { body: place('x' + Date.now()), token: m.token }))[0], 403);
  assert.equal((await call('/places/1', { method: 'DELETE', token: m.token }))[0], 403);
  assert.equal((await call('/social/admin/users', { token: m.token }))[0], 403);
});
test('ผู้ดูแล: เพิ่ม แก้ไข ลบสถานที่ และตรวจข้อมูลที่ส่งมา', async () => {
  const t = await admin(), name = 'ทดสอบ' + Date.now();
  const [s, p] = await call('/places', { body: place(name), token: t });
  assert.equal(s, 201);
  assert.equal((await call('/places', { body: place('y' + Date.now(), { lat: 999 }), token: t }))[0], 400, 'พิกัดเกินช่วง');
  assert.equal((await call('/places', { body: place('z' + Date.now(), { stamp_radius: 5 }), token: t }))[0], 400, 'รัศมีน้อยเกิน');
  const [e, edited] = await call('/places/' + p.id, { method: 'PUT', body: place(name, { opening_hours: '08:00-17:00' }), token: t });
  assert.equal(e, 200); assert.equal(edited.opening_hours, '08:00-17:00');
  assert.equal((await call('/places/' + p.id, { method: 'DELETE', token: t }))[0], 204);
});
test('ผู้ดูแลลบบัญชีตัวเองไม่ได้', async () => {
  const t = await admin();
  const me = (await call('/social/admin/users', { token: t }))[1].find(u => u.email === env.ADMIN_EMAIL.toLowerCase());
  assert.equal((await call('/social/admin/users/' + me.id, { method: 'DELETE', token: t }))[0], 400);
});
test('ลืมรหัสผ่าน: ตอบเหมือนกันทั้งอีเมลที่มีและไม่มีในระบบ', async () => {
  const m = await member();
  const a = await call('/auth/forgot', { body: { email: m.email } });
  const b = await call('/auth/forgot', { body: { email: 'nobody' + Date.now() + '@example.com' } });
  assert.deepEqual(a, b);
});
test('รีเซ็ตรหัสผ่าน: ใช้ได้ครั้งเดียว และ session เก่าใช้ไม่ได้', async () => {
  const m = await member();
  await call('/auth/forgot', { body: { email: m.email } });
  const token = await mailToken('reset', m.email);
  assert.equal((await call('/auth/reset', { body: { token, password: 'short' } }))[0], 400);
  assert.equal((await call('/auth/reset', { body: { token, password: 'newpass123' } }))[0], 200);
  assert.equal((await call('/auth/reset', { body: { token, password: 'newpass123' } }))[0], 400, 'ใช้ซ้ำไม่ได้');
  assert.equal((await call('/auth/me', { token: m.token }))[0], 401, 'โทเคนเก่าต้องหมดอายุ');
  assert.equal((await call('/auth/login', { body: { email: m.email, password: m.password } }))[0], 401);
  assert.equal((await call('/auth/login', { body: { email: m.email, password: 'newpass123' } }))[0], 200);
});
test('โปรไฟล์: อัปเดตชื่อและรูป และปฏิเสธรูปที่ไม่ปลอดภัย', async () => {
  const m = await member();
  assert.equal((await call('/auth/me', { method: 'PUT', token: m.token, body: { name: 'ชื่อใหม่', avatar: 'javascript:alert(1)' } }))[0], 400);
  const [s, d] = await call('/auth/me', { method: 'PUT', token: m.token, body: { name: 'ชื่อใหม่', avatar: 'data:image/jpeg;base64,AAAA' } });
  assert.equal(s, 200); assert.equal(d.name, 'ชื่อใหม่');
});
test('รีวิว: ให้คะแนน 1-5 เท่านั้น และรีวิวซ้ำคือแก้ของเดิม', async () => {
  const m = await member();
  const id = (await call('/places', { token: m.token }))[1][0].id;
  assert.equal((await call('/social/reviews/' + id, { body: { rating: 6, comment: 'x' }, token: m.token }))[0], 400);
  assert.equal((await call('/social/reviews/' + id, { body: { rating: 5, comment: '' }, token: m.token }))[0], 400);
  await call('/social/reviews/' + id, { body: { rating: 5, comment: 'ดีมาก' }, token: m.token });
  await call('/social/reviews/' + id, { body: { rating: 4, comment: 'แก้ไขแล้ว' }, token: m.token });
  const mine = (await call('/social/reviews/' + id, { token: m.token }))[1].filter(r => r.name === 'ทดสอบ' && r.comment === 'แก้ไขแล้ว');
  assert.equal(mine.length, 1);
});
test('แสตมป์: ต้องอยู่ในรัศมีและ GPS แม่นพอ', async () => {
  const m = await member();
  const p = (await call('/places', { token: m.token }))[1][0];
  const stamp = body => call('/social/stamps/' + p.id, { body, token: m.token });
  assert.equal((await stamp({}))[0], 400, 'ไม่มีพิกัด');
  assert.equal((await stamp({ lat: 0, lng: 0, accuracy: 10 }))[0], 400, 'อยู่ไกล');
  assert.equal((await stamp({ lat: p.lat, lng: p.lng, accuracy: 900 }))[0], 400, 'GPS ไม่แม่น');
  assert.equal((await stamp({ lat: p.lat, lng: p.lng, accuracy: 10 }))[0], 200);
  assert.ok((await call('/social/stamps', { token: m.token }))[1].includes(p.id));
});
test('รายการโปรดและทริปบันทึกกับบัญชี', async () => {
  const m = await member();
  assert.equal((await call('/social/mine', { method: 'PUT', token: m.token, body: { fav: [1, 1, 'x'], trip: [2, 1] } }))[0], 200);
  assert.deepEqual((await call('/social/mine', { token: m.token }))[1], { fav: [1], trip: [2, 1] });
});
