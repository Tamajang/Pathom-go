import { useEffect, useState } from 'react';
import { api } from './api';
import App from './App';
import Auth from './Auth';
import Profile from './Profile';

export default function Root() {
  const [token, setToken] = useState(() => {
    const t = location.hash.match(/^#token=(.+)/)?.[1];
    if (t) { localStorage.setItem('token', t); history.replaceState(null, '', '/'); }
    return localStorage.getItem('token');
  });
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState(() => location.hash.match(/^#(verify|reset|error)=(.+)/));
  const login = t => { localStorage.setItem('token', t); setToken(t); };
  const logout = () => { localStorage.removeItem('token'); setToken(null); setUser(null); setOpen(false); };
  useEffect(() => { if (token) api('/auth/me', { token }).then(setUser).catch(logout); }, [token]);
  useEffect(() => {
    const f = () => setLink(location.hash.match(/^#(verify|reset|error)=(.+)/));
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f);
  }, []);
  const done = () => { history.replaceState(null, '', '/'); setLink(null); logout(); };

  if (link || !token) return <Auth link={link} onDone={done} onLogin={login} />;
  if (!user) return <p className="p-8 text-center">กำลังโหลด…</p>;
  return <>
    <App auth={{ token, user }} onProfile={() => setOpen(true)} />
    {open && <Profile token={token} user={user} onSave={setUser} onClose={() => setOpen(false)} onLogout={logout} />}
  </>;
}
