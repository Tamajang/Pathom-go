import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { motion } from 'framer-motion';
import Hero from './Hero';
import Admin from './Admin';
import Detail from './Detail';
import MapView from './MapView';

const CATS = [['วัด','วัด'],['ร้านอาหาร','ร้านอาหาร'],['คาเฟ่','คาเฟ่'],['ธรรมชาติ','ธรรมชาติ'],['ตลาด','ตลาด'],['กิจกรรม','กิจกรรม']];
const IMG = { 'องค์พระปฐมเจดีย์': '/p1.jpg', 'วัดไร่ขิง': '/p2.jpg' };
const PINS = [[59,30],[29,7],[90,10],[90,31],[9,40],[86,57],[22,62],[52,64],[39,77],[51,15]];

export default function App({ auth, onProfile }) {
  const [places, setPlaces] = useState([]);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const [cat, setCat] = useState('');
  const [pick, setPick] = useState(null);
  const [fav, setFav] = useState([]);
  const [trip, setTrip] = useState([]);
  const [ready, setReady] = useState(false);
  const [drag, setDrag] = useState(null);
  useEffect(() => { api('/social/mine', { token: auth.token }).then(d => { setFav(d.fav); setTrip(d.trip); setReady(true); }).catch(e => setMsg(e.message)); }, []);
  useEffect(() => { if (ready) api('/social/mine', { method: 'PUT', token: auth.token, body: { fav, trip } }).catch(e => setMsg(e.message)); }, [fav, trip, ready]);
  const [detail, setDetail] = useState(null);
  const [stamps, setStamps] = useState([]);
  useEffect(() => { api('/social/stamps', { token: auth.token }).then(setStamps).catch(e => setMsg(e.message)); }, []);
  const stamp = async id => {
    const pos = await new Promise((ok, no) => navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(ok, () => no(new Error('กรุณาอนุญาตให้เข้าถึงตำแหน่ง')), { enableHighAccuracy: true, timeout: 15000 })
      : no(new Error('อุปกรณ์นี้ไม่รองรับ GPS')));
    const { latitude: lat, longitude: lng, accuracy } = pos.coords;
    await api('/social/stamps/' + id, { token: auth.token, body: { lat, lng, accuracy } });
    setStamps(s => [...s, id]);
  };
  const load = () => api('/places', { token: auth.token }).then(setPlaces).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  const shown = useMemo(() => places.filter(p => (p.name + p.category).includes(q.trim()) && (!cat || p.category === cat)), [places, q, cat]);
  const admin = auth?.user.role === 'admin';

  async function submit(e, run) {
    e.preventDefault();
    const form = e.target;
    try { setMsg(''); await run(Object.fromEntries(new FormData(form))); form.reset(); }
    catch (err) { setMsg(err.message); }
  }
  const remove = async id => {
    if (!confirm('ลบสถานที่นี้?')) return;
    try { await api('/places/' + id, { method: 'DELETE', token: auth.token }); await load(); }
    catch (err) { setMsg(err.message); }
  };

  const toggle = (set, id) => set(l => l.includes(id) ? l.filter(x => x !== id) : [...l, id]);
  const stops = trip.map(id => places.find(p => p.id === id)).filter(Boolean);
  const img = p => IMG[p.name] || '/map.jpg';

  return <>
    <nav>
      <a href="#home" className="logo"><b>NAKHON PATHOM</b><i>Explore More</i></a>
      {[['home','Home'],['map','Map'],['places','Places'],['trip','Trip Planner'],['events','Activities'],['about','About']].map(([h, t]) => <a key={h} href={'#' + h}>{t}</a>)}
      <button className="user" onClick={onProfile}>{auth.user.avatar && <img src={auth.user.avatar} alt="" referrerPolicy="no-referrer" />}{auth.user.name}</button>
    </nav>
    <Hero q={q} setQ={setQ} places={places.length} cats={new Set(places.map(p => p.category)).size} stamps={stamps.length}
      onRandom={() => shown.length && setDetail(shown[Math.floor(Math.random() * shown.length)])} />
    <main>
      {msg && <p role="alert" className="alert alert-warning">{msg}</p>}
      <div className="cats">{CATS.map(([v, t], i) => <button key={v} aria-pressed={cat === v} onClick={() => setCat(cat === v ? '' : v)}>
        <img src={`/c${i}.jpg`} alt="" />{t}</button>)}</div>
      <div className="layout">
        <div className="left">
          <section id="map" className="panel"><h2>แผนที่จำลองนครปฐม</h2>
            <div className="art">{shown.slice(0, PINS.length).map((p, i) => <button key={p.id} title={p.name} aria-label={p.name}
              style={{ left: PINS[i][0] + '%', top: PINS[i][1] + '%' }} onClick={() => setPick(p)}>{i + 1}</button>)}</div>
            {pick && <p><b>{pick.name}</b> {pick.description} <button className="btn btn-xs btn-success" onClick={() => !trip.includes(pick.id) && toggle(setTrip, pick.id)}>เพิ่มในทริป</button></p>}
          </section>
          <section id="places"><h2>สถานที่แนะนำ</h2>
            {!shown.length && <p>ไม่พบสถานที่ในหมวดหรือคำค้นนี้</p>}
            <div className="cards">{shown.map(p => <motion.article layout whileHover={{ y: -4 }} key={p.id}>
              <img src={p.image_url || img(p)} alt={'ภาพประกอบ ' + p.name} />
              <button className="heart" aria-pressed={fav.includes(p.id)} aria-label="รายการโปรด" onClick={() => toggle(setFav, p.id)}>♥</button>
              <h3>{p.name}</h3><small>{p.category}</small>
              <div><button className="btn btn-xs" onClick={() => setDetail(p)}>รายละเอียดและรีวิว</button></div>
              <div><button className="btn btn-xs btn-success" onClick={() => toggle(setTrip, p.id)}>{trip.includes(p.id) ? 'ออกจากทริป' : 'เพิ่มในทริป'}</button>
              {admin && <button className="btn btn-xs" onClick={() => remove(p.id)}>ลบ</button>}</div>
            </motion.article>)}</div>
          </section>
        </div>
        <aside>
          <section className="panel"><h2>แผนที่จริง</h2><MapView places={shown} /></section>
          <section id="trip" className="panel green"><h2>แพลนทริปของคุณ</h2>
            {!stops.length && <p>กด “เพิ่มในทริป” ที่สถานที่ที่สนใจ</p>}
            <ol>{stops.map((p, i) => <li key={p.id} draggable onDragStart={e => { e.dataTransfer.setData('text', p.id); setDrag(p.id); }} onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); const n = stops.map(x => x.id).filter(x => x !== drag); if (drag && drag !== p.id) { n.splice(i, 0, drag); setTrip(n); } setDrag(null); }}><span>{i + 1}. {p.name}</span>
              <button aria-label="เลื่อนขึ้น" disabled={!i} onClick={() => { const n = stops.map(x => x.id); [n[i-1], n[i]] = [n[i], n[i-1]]; setTrip(n); }}>↑</button>
              <button aria-label="ลบ" onClick={() => toggle(setTrip, p.id)}>✕</button></li>)}</ol>
            {stops.length > 0 && <a className="btn btn-sm btn-success" target="_blank" rel="noreferrer" href={'https://www.google.com/maps/dir/' + stops.map(p => p.lat + ',' + p.lng).join('/')}>เปิดเส้นทางทั้งทริป</a>}
          </section>
          <section className="panel"><h2>รายการโปรด</h2>
            {!fav.length && <p>กดรูปหัวใจเพื่อบันทึก</p>}
            {places.filter(p => fav.includes(p.id)).map(p => <button key={p.id} className="link block" onClick={() => setDetail(p)}>{p.name}</button>)}</section>
          <section className="panel green"><h2>สมุดแสตมป์ {places.filter(p => stamps.includes(p.id)).length}/{places.length}</h2>
            <progress className="progress progress-success" aria-label="ความคืบหน้าแสตมป์" value={places.filter(p => stamps.includes(p.id)).length} max={places.length || 1} /></section>
          <section id="events" className="panel pink"><h2>กิจกรรมใกล้คุณ</h2><img src="/event.jpg" alt="" /><p>งานนมัสการองค์พระปฐมเจดีย์<br /><small>ตัวอย่าง ตรวจสอบวันจัดงานก่อนเดินทาง</small></p></section>
        </aside>
      </div>
      {admin && <Admin places={places} token={auth.token} reload={load} />}
    </main>
    {detail && <Detail place={detail} token={auth.token} stamped={stamps.includes(detail.id)} onStamp={stamp} onClose={() => setDetail(null)} />}
    <section id="about" className="about">
      <div className="about-in">
        <h2>เกี่ยวกับ PATHOM GO!</h2>
        <p className="lead">ค้นพบ – เข้าใจ – เดินทาง – สะสมประสบการณ์ ได้ในเว็บเดียว</p>
        <p>นครปฐมมีทั้งประวัติศาสตร์ วัฒนธรรม ธรรมชาติ ตลาด และคาเฟ่ แต่ข้อมูลกระจายอยู่หลายเว็บและหลายแอป PATHOM GO! รวบรวมไว้ในที่เดียว ตั้งแต่ค้นหา ดูแผนที่ วางแผนทริป ไปจนถึงสะสมแสตมป์เมื่อไปถึงสถานที่จริง</p>
        <h3>ผลสำรวจผู้ใช้ 37 คน</h3>
        <div className="stats">{[['86.5%', 'เคยเที่ยวนครปฐมแล้ว'], ['70.3%', 'เคยเจอปัญหาตอนค้นหาที่เที่ยว'], ['73%', 'สนใจเว็บที่รวมที่เที่ยวไว้ในที่เดียว'],
          ['94.6%', 'อยากใช้งานบนมือถือ'], ['83.8%', 'ชอบหน้าตาเรียบง่าย ใช้ง่าย'], ['94.6%', 'เห็นว่าระบบรีวิวมีประโยชน์']].map(([n, t], i) =>
          <div key={t} className={'stat s' + (i % 3)}><b>{n}</b><span>{t}</span></div>)}</div>
        <h3>ทำอะไรได้บ้าง</h3>
        <div className="feats">{[['ค้นพบ', 'ค้นหาและกรองสถานที่ตามหมวดหมู่'], ['เข้าใจ', 'ดูรายละเอียด รูปภาพ เวลาเปิด–ปิด และรีวิว'], ['เดินทาง', 'แผนที่จริงและลิงก์นำทางไป Google Maps'],
          ['จัดทริป', 'วางแผนเที่ยว 1 วัน ลากสลับลำดับได้'], ['สะสมแสตมป์', 'ประทับเมื่ออยู่ที่สถานที่จริง ตรวจด้วย GPS'], ['สมาชิก', 'สมัครด้วยอีเมล Google หรือ Facebook']].map(([t, d]) =>
          <div key={t} className="feat"><h4>{t}</h4><p>{d}</p></div>)}</div>
        <h3>ทีมผู้จัดทำ</h3>
        <div className="team">{[['วิลาสินี จันทนะโสตถิ์', 'UX/UI Designer, Front-End'], ['นภัสสร ตัวแก้ว', 'Back-End Developer'], ['ชญานนท์ อารีย์', 'Full-Stack Developer'], ['นันธชัย กุลฉวะ', 'Tester']].map(([n, r]) =>
          <div key={n} className="member"><i>{n[0]}</i><b>{n}</b><span>{r}</span></div>)}</div>
        <h3>เทคโนโลยี</h3>
        <p className="chips">{['React', 'Vite', 'Tailwind CSS', 'daisyUI', 'Framer Motion', 'Node.js', 'Express', 'PostgreSQL', 'Leaflet', 'OpenStreetMap', 'Docker', 'Vercel', 'Render'].map(t => <span key={t}>{t}</span>)}</p>
        <h3>แหล่งข้อมูลอ้างอิง</h3>
        <p className="chips">{[['การท่องเที่ยวแห่งประเทศไทย', 'https://www.tourismthailand.org'], ['สำนักงานจังหวัดนครปฐม', 'https://www.nakhonpathom.go.th'], ['OpenStreetMap', 'https://www.openstreetmap.org']].map(([t, u]) =>
          <a key={t} href={u} target="_blank" rel="noreferrer">{t}</a>)}</p>
      </div>
    </section>
    <footer>PATHOM GO! โครงงานเว็บไซต์ท่องเที่ยวจังหวัดนครปฐม</footer>
  </>;
}
