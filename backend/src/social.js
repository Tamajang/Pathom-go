import { Router } from 'express';
import { db } from './db.js';
import { authed, adminOnly } from './auth.js';
const r = Router();
const wrap = f => (req, res, next) => f(req, res, next).catch(next);
r.use(authed);
r.get('/stamps', wrap(async (req, res) =>
  res.json((await db.query('SELECT place_id FROM stamps WHERE user_id=$1', [req.user.id])).rows.map(x => x.place_id))));
// ระยะทางระหว่างพิกัดสองจุด (Haversine) หน่วยเมตร
function distance(lat1, lng1, lat2, lng2) {
  const rad = d => d * Math.PI / 180;
  const h = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
r.post('/stamps/:id', wrap(async (req, res) => {
  const { lat, lng, accuracy } = req.body ?? {};
  const fail = error => res.status(400).json({ error });
  if (![lat, lng, accuracy].every(Number.isFinite)) return fail('ไม่พบตำแหน่ง GPS');
  if (accuracy > 500) return fail('สัญญาณ GPS ไม่แม่นยำพอ ลองใช้มือถือในที่โล่ง');
  const p = (await db.query('SELECT * FROM places WHERE id=$1', [Number(req.params.id) || 0])).rows[0];
  if (!p) return res.sendStatus(404);
  const d = distance(lat, lng, p.lat, p.lng);
  if (d > p.stamp_radius) return fail(`คุณอยู่ห่างประมาณ ${Math.round(d)} เมตร ต้องอยู่ในระยะ ${p.stamp_radius} เมตร`);
  await db.query('INSERT INTO stamps VALUES($1,$2) ON CONFLICT DO NOTHING', [req.user.id, p.id]);
  res.json({ ok: true });
}));
r.get('/reviews/:id', wrap(async (req, res) => res.json((await db.query(
  'SELECT u.name, r.rating, r.comment FROM reviews r JOIN users u ON u.id=r.user_id WHERE place_id=$1 ORDER BY r.created_at DESC',
  [Number(req.params.id) || 0])).rows)));
r.post('/reviews/:id', wrap(async (req, res) => {
  const rating = Number(req.body?.rating), comment = String(req.body?.comment ?? '').trim().slice(0, 500);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) return res.status(400).json({ error: 'กรุณาให้คะแนนและเขียนความเห็น' });
  await db.query(`INSERT INTO reviews(user_id,place_id,rating,comment) SELECT $1,id,$3,$4 FROM places WHERE id=$2
    ON CONFLICT(user_id,place_id) DO UPDATE SET rating=$3, comment=$4, created_at=now()`, [req.user.id, Number(req.params.id) || 0, rating, comment]);
  res.json({ ok: true });
}));
r.get('/admin/reviews', adminOnly, wrap(async (req, res) => res.json((await db.query(
  `SELECT r.user_id, r.place_id, r.rating, r.comment, u.name, p.name AS place FROM reviews r
   JOIN users u ON u.id=r.user_id JOIN places p ON p.id=r.place_id ORDER BY r.created_at DESC LIMIT 100`)).rows)));
r.delete('/admin/reviews/:u/:p', adminOnly, wrap(async (req, res) => {
  await db.query('DELETE FROM reviews WHERE user_id=$1 AND place_id=$2', [Number(req.params.u) || 0, Number(req.params.p) || 0]);
  res.sendStatus(204);
}));
// รายการโปรดและแพลนทริปของสมาชิก
r.get('/mine', (req, res) => res.json({ fav: req.user.data.fav || [], trip: req.user.data.trip || [] }));
r.put('/mine', wrap(async (req, res) => {
  const clean = a => Array.isArray(a) ? [...new Set(a.filter(Number.isInteger))].slice(0, 200) : [];
  await db.query('UPDATE users SET data=$1 WHERE id=$2', [{ fav: clean(req.body?.fav), trip: clean(req.body?.trip) }, req.user.id]);
  res.json({ ok: true });
}));
r.get('/admin/users', adminOnly, wrap(async (req, res) =>
  res.json((await db.query('SELECT id,name,email,role,verified FROM users ORDER BY id')).rows)));
r.delete('/admin/users/:id', adminOnly, wrap(async (req, res) => {
  const id = Number(req.params.id) || 0;
  if (id === req.user.id) return res.status(400).json({ error: 'ลบบัญชีตัวเองไม่ได้' });
  await db.query('DELETE FROM users WHERE id=$1', [id]);
  res.sendStatus(204);
}));
export default r;
