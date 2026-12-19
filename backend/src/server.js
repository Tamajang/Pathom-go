import express from 'express';
import auth from './auth.js';
import social from './social.js';
import places from './places.js';
if (!process.env.JWT_SECRET) throw new Error('ไม่พบ JWT_SECRET ใน .env');
const app = express();
app.use(express.json({ limit: '300kb' }));
app.use('/api/auth', auth);
app.use('/api/social', social);
app.use('/api/places', places);
app.use((err, req, res, next) => {
  if (err.code === '23505') return res.status(409).json({ error: 'ข้อมูลนี้มีอยู่แล้ว' });
  console.error(err);
  res.status(err.status || 500).json({ error: 'เกิดข้อผิดพลาด' });
});
app.listen(process.env.PORT || 3000, () => console.log('API พร้อมใช้งาน'));
