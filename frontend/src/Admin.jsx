import { useEffect, useState } from 'react';
import { api } from './api';

const EMPTY = { name: '', category: '', description: '', opening_hours: '', lat: '', lng: '', stamp_radius: 300, image_url: '' };
const FIELDS = [['name', 'ชื่อ'], ['category', 'หมวดหมู่'], ['description', 'คำอธิบาย'], ['opening_hours', 'เวลาเปิด–ปิด'], ['lat', 'ละติจูด'], ['lng', 'ลองจิจูด'], ['stamp_radius', 'รัศมีประทับแสตมป์ (เมตร)']];

export default function Admin({ places, token, reload }) {
  const [form, setForm] = useState(EMPTY);
  const [reviews, setReviews] = useState([]);
  const [msg, setMsg] = useState('');
  const [users, setUsers] = useState([]);
  const loadUsers = () => api('/social/admin/users', { token }).then(setUsers).catch(e => setMsg(e.message));
  useEffect(() => { loadUsers(); }, []);
  const loadReviews = () => api('/social/admin/reviews', { token }).then(setReviews).catch(e => setMsg(e.message));
  useEffect(() => { loadReviews(); }, []);
  const run = async (f, ok) => { try { await f(); setMsg(ok); } catch (e) { setMsg(e.message); } };
  const set = (k, v) => setForm(x => ({ ...x, [k]: v }));

  function pick(e) {
    const file = e.target.files[0]; if (!file) return;
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'), k = Math.min(1, 640 / Math.max(im.width, im.height));
      c.width = im.width * k; c.height = im.height * k;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      set('image_url', c.toDataURL('image/jpeg', 0.75));
    };
    im.onerror = () => setMsg('เปิดไฟล์รูปนี้ไม่ได้');
    im.src = URL.createObjectURL(file);
  }
  const save = e => {
    e.preventDefault();
    run(async () => {
      await api(form.id ? '/places/' + form.id : '/places', { method: form.id ? 'PUT' : 'POST', token, body: form });
      await reload(); setForm(EMPTY);
    }, 'บันทึกแล้ว');
  };

  return <section className="panel">
    <h2>จัดการสถานที่ (ผู้ดูแล)</h2>
    {msg && <p role="status" className="alert">{msg}</p>}
    <select className="select" aria-label="เลือกสถานที่" value={form.id || ''} onChange={e => {
      const p = places.find(x => x.id === +e.target.value);
      setForm(p ? { ...p, opening_hours: p.opening_hours || '', image_url: p.image_url || '' } : EMPTY);
    }}>
      <option value="">+ เพิ่มสถานที่ใหม่</option>
      {places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
    <form onSubmit={save}>
      {FIELDS.map(([k, t]) => <label key={k} className="block">{t}
        <input className="input w-full" value={form[k]} required={k !== 'opening_hours'} onChange={e => set(k, e.target.value)} /></label>)}
      <label className="btn m-1">เลือกรูปสถานที่<input type="file" accept="image/*" onChange={pick} hidden /></label>
      {form.image_url && <img src={form.image_url} alt="ตัวอย่างรูป" width="200" />}
      <button className="btn btn-success m-1">บันทึก</button>
    </form>
    {form.id && <button className="btn btn-error btn-sm" onClick={() => confirm('ลบสถานที่นี้?') && run(async () => {
      await api('/places/' + form.id, { method: 'DELETE', token }); await reload(); setForm(EMPTY);
    }, 'ลบแล้ว')}>ลบสถานที่นี้</button>}
    <h2>จัดการสมาชิก</h2>
    {users.map(u => <p key={u.id}>{u.name} ({u.email}) {u.role}{!u.verified && ' · ยังไม่ยืนยัน'}
      {u.role !== 'admin' && <button className="btn btn-xs btn-error m-1" onClick={() => confirm('ลบบัญชีนี้?') && run(async () => {
        await api('/social/admin/users/' + u.id, { method: 'DELETE', token }); await loadUsers(); await loadReviews();
      }, 'ลบแล้ว')}>ลบ</button>}</p>)}
    <h2>ตรวจสอบรีวิว</h2>
    {!reviews.length && <p>ยังไม่มีรีวิว</p>}
    {reviews.map(r => <p key={r.user_id + '-' + r.place_id}><b>{r.place}</b>: {r.name} {r.rating}★ {r.comment}
      <button className="btn btn-xs btn-error m-1" onClick={() => confirm('ลบรีวิวนี้?') && run(async () => {
        await api(`/social/admin/reviews/${r.user_id}/${r.place_id}`, { method: 'DELETE', token }); await loadReviews();
      }, 'ลบแล้ว')}>ลบ</button></p>)}
  </section>;
}
