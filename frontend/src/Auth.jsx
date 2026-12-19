import { useState } from 'react';
import { api } from './api';

const TITLE = { login: 'เข้าสู่ระบบ', register: 'สมัครสมาชิก', forgot: 'ลืมรหัสผ่าน', reset: 'ตั้งรหัสผ่านใหม่', verify: 'ยืนยันอีเมล' };
const GoogleIcon = () => <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>;
const FacebookIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#1877F2" d="M24 12a12 12 0 10-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0024 12z"/><path fill="#fff" d="M16.7 15.5l.5-3.5h-3.4V9.8c0-1 .5-1.9 2-1.9h1.5v-3s-1.4-.2-2.7-.2c-2.7 0-4.5 1.7-4.5 4.7V12h-3v3.5h3v8.4a12 12 0 003.7 0v-8.4h2.9z"/></svg>;
const inbox = e => /@(outlook|hotmail|live)\./i.test(e) ? 'https://outlook.live.com/mail/' : 'https://mail.google.com/';

export default function Auth({ link, onDone, onLogin }) {
  const [page, setPage] = useState('login');
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState('');
  const mode = link && link[1] !== 'error' ? link[1] : page;
  const go = p => { setPage(p); setMsg(''); setSent(''); };

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    try {
      setMsg('');
      if (mode === 'login') return onLogin((await api('/auth/login', { body })).token);
      if (mode === 'register' || mode === 'forgot') { await api('/auth/' + mode, { body }); return setSent(body.email); }
      await api('/auth/' + mode, { body: { ...body, token: link[2] } });
      onDone(); go('login'); setMsg('สำเร็จแล้ว เข้าสู่ระบบได้เลย');
    } catch (err) { setMsg(err.message); }
  }
  const note = msg || (link?.[1] === 'error' ? decodeURIComponent(link[2]) : '');

  return <div className="gate">
    <div className="gate-card">
      <h1>PATHOM <em>GO!</em></h1><h2>{TITLE[mode]}</h2>
      {note && <p role="status" className="alert">{note}</p>}
      {sent && !link ? <>
        <p>ตรวจสอบกล่องจดหมายของ {sent} (รวมถึงจดหมายขยะ) แล้วกดลิงก์ในอีเมล</p>
        <a className="btn btn-success" href={inbox(sent)} target="_blank" rel="noreferrer">เปิดอีเมล</a>
      </> : <form onSubmit={submit} key={mode}>
        {mode === 'register' && <input className="input" name="name" placeholder="ชื่อ" required />}
        {['login', 'register', 'forgot'].includes(mode) && <input className="input" name="email" type="email" placeholder="อีเมล" required />}
        {['login', 'register', 'reset'].includes(mode) && <input className="input" name="password" type="password" minLength={mode === 'login' ? undefined : 8} placeholder={mode === 'reset' ? 'รหัสผ่านใหม่' : 'รหัสผ่าน'} required />}
        <button className="btn btn-success">{mode === 'verify' ? 'กดเพื่อยืนยันอีเมล' : 'ตกลง'}</button>
      </form>}
      {(mode === 'login' || mode === 'register') && !(sent && !link) && <>
        <a className="btn social" href="/api/auth/google"><GoogleIcon />ดำเนินการต่อด้วย Google</a>
        <a className="btn social" href="/api/auth/facebook"><FacebookIcon />ดำเนินการต่อด้วย Facebook</a>
      </>}
      {link && link[1] !== 'error' ? <button className="link" onClick={() => { onDone(); go('login'); }}>กลับหน้าเข้าสู่ระบบ</button> :
        mode === 'login' ? <p><button className="link" onClick={() => go('register')}>สมัครสมาชิก</button> | <button className="link" onClick={() => go('forgot')}>ลืมรหัสผ่าน</button></p> :
        <button className="link" onClick={() => go('login')}>กลับหน้าเข้าสู่ระบบ</button>}
    </div>
  </div>;
}
