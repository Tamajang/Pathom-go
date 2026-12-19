import { defineConfig } from '@playwright/test';

// เซิร์ฟเวอร์สำหรับทดสอบแยกพอร์ต (3100 / 5174) จึงเปิด npm run dev ค้างไว้พร้อมกันได้
// ปิด SMTP เพื่อให้ลิงก์ยืนยันอีเมลถูกเขียนลง e2e/mail.log แทนการส่งอีเมลจริง
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5174',
    screenshot: 'on',
    trace: 'retain-on-failure',
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: [
    { command: 'node --env-file=backend/.env backend/src/server.js > e2e/mail.log 2>&1', port: 3100,
      env: { PORT: '3100', SMTP_USER: '', SMTP_PASS: '' } },
    { command: 'npm run dev --prefix frontend -- --port 5174 --strictPort', port: 5174,
      env: { API_URL: 'http://localhost:3100' } },
  ],
});
