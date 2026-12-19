import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const SLIDES = [
  ['/s1.jpg', 'center 25%', 'องค์พระปฐมเจดีย์', 'แลนด์มาร์กสำคัญของนครปฐม'],
  ['/s2.jpg', 'center', 'ริมน้ำยามเย็น', 'ตลาดและวิถีชุมชนริมแม่น้ำ'],
  ['/s3.jpg', 'center', 'ธรรมชาติและกิจกรรม', 'ดอกบัว ปั่นจักรยาน และคาเฟ่'],
  ['/chedi.jpg', 'center', 'ศาสนสถานและสวน', 'วัดและสวนร่มรื่นหลายแห่ง'],
];
const WORDS = ['วัด', 'ตลาด', 'คาเฟ่', 'ธรรมชาติ', 'กิจกรรม'];

function Count({ to }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf, t0;
    const step = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 1000); setN(Math.round(to * k)); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return n;
}

export default function Hero({ q, setQ, places, cats, stamps, onRandom }) {
  const calm = useReducedMotion();
  const [i, setI] = useState(0);
  const [w, setW] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (calm || hold) return;
    const t = setInterval(() => setI(x => (x + 1) % SLIDES.length), 5000);
    return () => clearInterval(t);
  }, [calm, hold]);
  useEffect(() => {
    if (calm) return;
    const t = setInterval(() => setW(x => (x + 1) % WORDS.length), 2200);
    return () => clearInterval(t);
  }, [calm]);
  const go = d => setI(x => (x + d + SLIDES.length) % SLIDES.length);
  const [src, pos, title, sub] = SLIDES[i];

  return <section id="home" className="hero2" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
    onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
    <AnimatePresence>
      <motion.div key={src} className="slide" style={{ backgroundImage: `url(${src})`, backgroundPosition: pos }}
        initial={{ opacity: 0, scale: calm ? 1 : 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: 1.2 }} />
    </AnimatePresence>
    <div className="shade" />
    <div className="hero-in">
      <motion.div className="intro" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
        <span className="tag">เที่ยว นครปฐม… มากกว่าที่คุณคิด ♥</span>
        <h1>Nakhon Pathom<br /><em>Explore</em> More</h1>
        <p className="rot">ค้นพบ <AnimatePresence mode="wait"><motion.b key={w} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>{WORDS[w]}</motion.b></AnimatePresence> ในจังหวัดนครปฐม ได้ที่นี่!</p>
        <form className="search" onSubmit={e => { e.preventDefault(); location.hash = 'places'; }}>
          <input aria-label="ค้นหาสถานที่" placeholder="ค้นหาสถานที่ เช่น วัด ตลาด…" value={q} onChange={e => setQ(e.target.value)} />
          <button>ค้นหา</button>
        </form>
        <div className="quick">
          <button type="button" onClick={onRandom}>🎲 วันนี้ไปไหนดี? สุ่มให้เลย</button>
          <span><b><Count to={places} /></b> สถานที่</span>
          <span><b><Count to={cats} /></b> หมวดหมู่</span>
          <span><b><Count to={stamps} /></b> แสตมป์ของคุณ</span>
        </div>
      </motion.div>
      <motion.img className="mascot" src="/cat.jpg" alt="" animate={calm ? {} : { y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 3 }} />
    </div>
    <div className="ctrl">
      <div><b>{title}</b><span>{sub}</span></div>
      <button aria-label="ภาพก่อนหน้า" onClick={() => go(-1)}>‹</button>
      {SLIDES.map((s, k) => <button key={s[0]} aria-label={'ภาพที่ ' + (k + 1)} aria-current={k === i} className="dot" onClick={() => setI(k)} />)}
      <button aria-label="ภาพถัดไป" onClick={() => go(1)}>›</button>
    </div>
  </section>;
}
