import fs from 'node:fs';
import { expect } from '@playwright/test';

export const PASSWORD = 'Test12345!';
const env = Object.fromEntries(fs.readFileSync('backend/.env', 'utf8').split(/\r?\n/).filter(l => l.includes('=')).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
export const ADMIN = { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD };
export const newEmail = () => `e2e${Date.now()}${Math.floor(Math.random() * 1000)}@example.com`;

// อ่านลิงก์จากอีเมลจำลองที่เซิร์ฟเวอร์ทดสอบเขียนลง e2e/mail.log
export async function mailToken(kind, email) {
  for (let i = 0; i < 50; i++) {
    const line = fs.readFileSync('e2e/mail.log', 'utf8').split('\n').filter(l => l.includes(`ถึง ${email}]`) && l.includes(`#${kind}=`)).pop();
    if (line) return line.match(/=([a-f0-9]+)\s*$/)[1];
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('ไม่พบลิงก์อีเมล');
}
export async function login(page, email, password) {
  await page.goto('/');
  await page.getByPlaceholder('อีเมล').fill(email);
  await page.getByPlaceholder('รหัสผ่าน').fill(password);
  await page.getByRole('button', { name: 'ตกลง' }).click();
  await expect(page.locator('h1')).toContainText('Nakhon Pathom');
}
export async function signup(page, email, name = 'ผู้ทดสอบ') {
  await page.goto('/');
  await page.getByRole('button', { name: 'สมัครสมาชิก' }).click();
  await page.getByPlaceholder('ชื่อ').fill(name);
  await page.getByPlaceholder('อีเมล').fill(email);
  await page.getByPlaceholder('รหัสผ่าน').fill(PASSWORD);
  await page.getByRole('button', { name: 'ตกลง' }).click();
  await expect(page.getByText('ตรวจสอบกล่องจดหมายของ')).toBeVisible();
  await page.goto('/#verify=' + await mailToken('verify', email));
  await page.getByRole('button', { name: 'กดเพื่อยืนยันอีเมล' }).click();
  await expect(page.getByText('สำเร็จแล้ว')).toBeVisible();
  await login(page, email, PASSWORD);
}
export const card = (page, name) => page.locator('article', { has: page.getByRole('heading', { name }) });
