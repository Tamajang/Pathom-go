# PATHOM GO!
ต้องมี Node.js 20.6+ และ Docker Desktop

## ติดตั้งและรัน
    npm run setup
    docker compose up -d --wait
    npm run db:init
    npm run dev
เปิด http://localhost:5173 (ฐานข้อมูลใช้พอร์ต 15432)
บัญชีผู้ดูแลอยู่ใน `backend/.env` ที่ ADMIN_EMAIL และ ADMIN_PASSWORD

## ตั้งค่าใน backend/.env
- SMTP_USER, SMTP_PASS: Gmail + App Password (ถ้าว่าง ลิงก์ยืนยันจะแสดงใน Terminal)
- GOOGLE_CLIENT_ID/SECRET: redirect = APP_URL/api/auth/google/callback
- FACEBOOK_APP_ID/SECRET: redirect = APP_URL/api/auth/facebook/callback
- ดึงสถานที่จาก OpenStreetMap: `npm run import:osm --prefix backend`

## โครงสร้างโค้ด (ใช้ตอบกรรมการ)
- backend/schema.sql: ตาราง users, places, reviews, stamps
- backend/src/auth.js: สมัคร ยืนยันอีเมล ล็อกอิน (bcrypt + JWT) รีเซ็ตรหัส OAuth
- backend/src/places.js: API สถานที่ (แก้ไขได้เฉพาะผู้ดูแล)
- backend/src/social.js: แสตมป์ (คำนวณระยะแบบ Haversine) รีวิว ทริป สมาชิก
- frontend/src/Root.jsx: บังคับล็อกอินก่อนเข้าเว็บ
- frontend/src/App.jsx: หน้าหลัก / Admin.jsx: หลังบ้าน

## Deploy
- Render: New > Blueprint (render.yaml) กรอกตัวแปรที่ถาม โดย APP_URL คือ URL ของ Vercel
- Vercel: Root Directory = frontend และแก้ URL ใน vercel.json ให้ตรงกับ Render
- แผนฟรีของ Render อาจบล็อกการส่งอีเมลผ่าน SMTP ควรทดสอบก่อนวันนำเสนอ

## ข้อจำกัด
กิจกรรมเป็นข้อมูลตัวอย่าง ไม่มีระบบรายงานรีวิว และ GPS จากเบราว์เซอร์ปลอมได้

## การทดสอบอัตโนมัติ
ครั้งแรกให้ติดตั้งเบราว์เซอร์สำหรับทดสอบ: `npx playwright install chromium`
(ต้องเปิด Docker และรัน `npm run db:init` แล้ว)

- `npm run test:api` ทดสอบ API 14 ข้อ (สมัคร ยืนยันอีเมล รีเซ็ตรหัส สิทธิ์ผู้ดูแล รีวิว แสตมป์ GPS ฯลฯ)
- `npm run test:e2e` ทดสอบกดจริงในเบราว์เซอร์ 13 ข้อ พร้อมภาพหน้าจอ
- `npx playwright show-report` เปิดรายงานผลเป็นหน้าเว็บ (ใช้แนบรายงานได้)
- ชุดทดสอบใช้พอร์ต 3100/3200/5174 จึงเปิด `npm run dev` ค้างไว้พร้อมกันได้
- ทดสอบใช้ฐานข้อมูลเดียวกับตอนพัฒนา โดยสร้างบัญชีอีเมล `e2e...@example.com` เพิ่มทุกครั้ง
