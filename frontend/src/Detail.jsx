import { useEffect, useState } from 'react';
import { api } from './api';

export default function Detail({ place, token, stamped, onStamp, onClose }) {
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState('');
  const load = () => api('/social/reviews/' + place.id, { token }).then(setList).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, [place.id]);
  const avg = list.length && (list.reduce((s, x) => s + x.rating, 0) / list.length).toFixed(1);

  async function send(e) {
    e.preventDefault();
    const form = e.target;
    try { setMsg(''); await api('/social/reviews/' + place.id, { token, body: Object.fromEntries(new FormData(form)) }); form.reset(); await load(); }
    catch (err) { setMsg(err.message); }
  }
  return <div className="overlay">
    <div className="gate-card" role="dialog" aria-label={place.name}>
      <h2>{place.name}</h2>
      {place.image_url && <img src={place.image_url} alt={place.name} />}
      <p>{place.description}</p>
      {place.opening_hours && <p>เวลาเปิด–ปิด: {place.opening_hours}</p>}
      <p>{avg ? `★ ${avg} (${list.length} รีวิว)` : 'ยังไม่มีรีวิว'}</p>
      {msg && <p role="alert" className="alert">{msg}</p>}
      <a className="btn" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}>นำทาง</a>
      <button className="btn btn-success" disabled={stamped} onClick={async () => { setMsg('กำลังตรวจตำแหน่ง…'); try { await onStamp(place.id); setMsg('ประทับแสตมป์สำเร็จ'); } catch (e) { setMsg(e.message); } }}>{stamped ? 'ได้แสตมป์แล้ว' : 'ประทับแสตมป์ (ต้องอยู่ที่สถานที่)'}</button>
      {list.map((x, i) => <p key={i}><b>{x.name}</b> {'★'.repeat(x.rating)} {x.comment}</p>)}
      <form onSubmit={send}>
        <select className="select w-full" name="rating" aria-label="คะแนน">{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ดาว</option>)}</select>
        <input className="input" name="comment" placeholder="เขียนรีวิว" maxLength="500" required />
        <button className="btn">ส่งรีวิว</button>
      </form>
      <button className="link" onClick={onClose}>ปิด</button>
    </div>
  </div>;
}
