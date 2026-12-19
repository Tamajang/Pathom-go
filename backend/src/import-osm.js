// นำเข้าสถานที่จาก OpenStreetMap ผ่าน Overpass API
import { db } from './db.js';
const query = `[out:json][timeout:60];area["ISO3166-2"="TH-73"]->.a;
nwr["tourism"~"^(attraction|museum)$"]["name"](area.a);out center 100;`;
const res = await fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST', body: new URLSearchParams({ data: query }), headers: { 'User-Agent': 'pathom-go-student-project' } });
if (!res.ok) throw new Error('Overpass ตอบกลับ ' + res.status);
let added = 0;
for (const e of (await res.json()).elements) {
  const { lat, lon } = e.center ?? e;
  const r = await db.query('INSERT INTO places(name,category,lat,lng) VALUES($1,$2,$3,$4) ON CONFLICT(name) DO NOTHING',
    [e.tags['name:th'] || e.tags.name, e.tags.tourism === 'museum' ? 'พิพิธภัณฑ์' : 'ที่เที่ยว', lat, lon]);
  added += r.rowCount;
}
console.log(`เพิ่ม ${added} สถานที่`);
await db.end();
