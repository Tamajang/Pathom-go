import { Router } from 'express';
import { db } from './db.js';
import { authed, adminOnly } from './auth.js';
const r = Router();
const wrap = f => (req, res, next) => f(req, res, next).catch(next);
const fields = ['name','category','description','lat','lng'];
function values(req, res) {
  const v = fields.map(k => req.body?.[k]);
  const ok = v.slice(0,3).every(x => typeof x === 'string' && x.trim()) &&
    v.slice(3).every(x => x !== '' && x != null && Number.isFinite(+x)) && Math.abs(v[3]) <= 90 && Math.abs(v[4]) <= 180;
  if (!ok) res.status(400).json({ error: 'ข้อมูลไม่ครบหรือพิกัดไม่ถูกต้อง' });
  if (!ok) return false;
  const radius = Number(req.body.stamp_radius || 300), image = req.body.image_url || null;
  if (!Number.isInteger(radius) || radius < 50 || radius > 2000 ||
      (image && !(image.length < 250000 && /^(data:image\/jpeg;base64,|https:\/\/)/.test(image)))) {
    res.status(400).json({ error: 'รัศมีหรือรูปไม่ถูกต้อง' }); return false;
  }
  return [...v, String(req.body.opening_hours || '').slice(0, 100), image, radius];
}
r.get('/', authed, wrap(async (req, res) => res.json((await db.query('SELECT * FROM places ORDER BY id')).rows)));
r.post('/', adminOnly, wrap(async (req, res) => {
  const v = values(req, res); if (!v) return;
  const q = await db.query('INSERT INTO places(name,category,description,lat,lng,opening_hours,image_url,stamp_radius) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *', v);
  res.status(201).json(q.rows[0]);
}));
r.put('/:id', adminOnly, wrap(async (req, res) => {
  const v = values(req, res); if (!v) return;
  const q = await db.query('UPDATE places SET name=$1,category=$2,description=$3,lat=$4,lng=$5,opening_hours=$6,image_url=$7,stamp_radius=$8 WHERE id=$9 RETURNING *',
    [...v, Number(req.params.id) || 0]);
  q.rows[0] ? res.json(q.rows[0]) : res.sendStatus(404);
}));
r.delete('/:id', adminOnly, wrap(async (req, res) => {
  await db.query('DELETE FROM places WHERE id=$1', [Number(req.params.id) || 0]);
  res.sendStatus(204);
}));
export default r;
