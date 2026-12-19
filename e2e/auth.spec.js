import { test, expect } from '@playwright/test';
import { PASSWORD, newEmail, signup, login, mailToken } from './helpers.js';

test('ยังไม่ล็อกอินต้องเห็นหน้าเข้าสู่ระบบ พร้อมปุ่ม Google และ Facebook', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'เข้าสู่ระบบ' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Google/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Facebook/ })).toBeVisible();
  await expect(page.locator('nav')).toHaveCount(0);
});

test('ล็อกอินด้วยรหัสผ่านผิดต้องขึ้นข้อความเตือน', async ({ page }) => {
  await page.goto('/');
  await page.getByPlaceholder('อีเมล').fill('nobody@example.com');
  await page.getByPlaceholder('รหัสผ่าน').fill('wrongpass123');
  await page.getByRole('button', { name: 'ตกลง' }).click();
  await expect(page.getByText('อีเมลหรือรหัสผ่านไม่ถูกต้อง')).toBeVisible();
});

test('สมัคร ยืนยันอีเมล ล็อกอิน แก้โปรไฟล์ และออกจากระบบ', async ({ page }) => {
  await signup(page, newEmail(), 'สมาชิกเดิม');
  await page.locator('nav .user').click();
  await page.getByLabel('ชื่อ', { exact: true }).fill('ชื่อใหม่');
  await page.getByRole('button', { name: 'บันทึก', exact: true }).click();
  await expect(page.getByText('บันทึกแล้ว')).toBeVisible();
  await page.screenshot({ path: 'test-results/profile.png' });
  await page.getByRole('button', { name: 'ปิด' }).click();
  await expect(page.locator('nav .user')).toContainText('ชื่อใหม่');
  await page.locator('nav .user').click();
  await page.getByRole('button', { name: 'ออกจากระบบ' }).click();
  await expect(page.getByRole('heading', { name: 'เข้าสู่ระบบ' })).toBeVisible();
});

test('ลืมรหัสผ่าน: ได้ลิงก์ ตั้งรหัสใหม่ แล้วล็อกอินด้วยรหัสใหม่', async ({ page }) => {
  const email = newEmail();
  await signup(page, email);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.getByRole('button', { name: 'ลืมรหัสผ่าน' }).click();
  await page.getByPlaceholder('อีเมล').fill(email);
  await page.getByRole('button', { name: 'ตกลง' }).click();
  await expect(page.getByRole('link', { name: 'เปิดอีเมล' })).toBeVisible();
  await page.goto('/#reset=' + await mailToken('reset', email));
  await page.getByPlaceholder('รหัสผ่านใหม่').fill('NewPass12345');
  await page.getByRole('button', { name: 'ตกลง' }).click();
  await expect(page.getByText('สำเร็จแล้ว')).toBeVisible();
  await login(page, email, 'NewPass12345');
});
