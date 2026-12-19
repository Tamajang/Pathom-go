import { useState } from 'react';
import { api } from './api';

export default function Profile({ token, user, onSave, onClose, onLogout }) {
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);
  const [msg, setMsg] = useState('');
  const run = async f => { try { setMsg(await f()); } catch (e) { setMsg(e.message); } };

  function pick(e) {
    const file = e.target.files[0]; if (!file) return;
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'), s = Math.min(im.width, im.height);
      c.width = c.height = 240;
      c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 240, 240);
      setAvatar(c.toDataURL('image/jpeg', 0.8));
    };
    im.onerror = () => setMsg('เปิดไฟล์รูปนี้ไม่ได้');
    im.src = URL.createObjectURL(file);
  }
  return <div className="overlay">
    <div className="gate-card" role="dialog" aria-label="โปรไฟล์">
      <h2>โปรไฟล์ของฉัน</h2>
      {msg && <p role="status" className="alert">{msg}</p>}
      <label className="avatar">{avatar ? <img src={avatar} alt="รูปโปรไฟล์" referrerPolicy="no-referrer" /> : name[0]}<span>เปลี่ยนรูป</span><input type="file" accept="image/*" onChange={pick} hidden /></label>
      <input className="input" aria-label="ชื่อ" value={name} onChange={e => setName(e.target.value)} />
      <button className="btn btn-success" onClick={() => run(async () => { onSave(await api('/auth/me', { method: 'PUT', token, body: { name, avatar } })); return 'บันทึกแล้ว'; })}>บันทึก</button>
      <form onSubmit={e => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.target)); run(async () => { await api('/auth/email', { token, body }); return 'ส่งลิงก์ยืนยันไปที่อีเมลใหม่แล้ว'; }); }}>
        <p>อีเมลปัจจุบัน: {user.email}</p>
        <input className="input" name="email" type="email" placeholder="อีเมลใหม่" required />
        <input className="input" name="password" type="password" placeholder="รหัสผ่านปัจจุบัน" required />
        <button className="btn">เปลี่ยนอีเมล</button>
      </form>
      <button className="btn" onClick={() => run(async () => { await api('/auth/forgot', { body: { email: user.email } }); return 'ส่งลิงก์เปลี่ยนรหัสผ่านไปที่อีเมลแล้ว'; })}>เปลี่ยนรหัสผ่าน</button>
      <button className="btn btn-error" onClick={onLogout}>ออกจากระบบ</button>
      <button className="link" onClick={onClose}>ปิด</button>
    </div>
  </div>;
}
