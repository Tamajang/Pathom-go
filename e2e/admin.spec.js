import { test, expect } from '@playwright/test';
import { ADMIN, login, card } from './helpers.js';

test('ผู้ดูแลเพิ่มและลบสถานที่ได้', async ({ page }) => {
  await login(page, ADMIN.email, ADMIN.password);
  const name = 'สถานที่ทดสอบ' + Date.now();
  const panel = page.locator('section', { has: page.getByRole('heading', { name: 'จัดการสถานที่ (ผู้ดูแล)' }) });
  await panel.getByLabel('ชื่อ', { exact: true }).fill(name);
  await panel.getByLabel('หมวดหมู่').fill('ทดสอบ');
  await panel.getByLabel('คำอธิบาย').fill('เพิ่มโดยการทดสอบอัตโนมัติ');
  await panel.getByLabel('ละติจูด').fill('13.82');
  await panel.getByLabel('ลองจิจูด').fill('100.06');
  await panel.getByRole('button', { name: 'บันทึก' }).click();
  await expect(card(page, name)).toBeVisible();
  await page.screenshot({ path: 'test-results/admin.png' });
  await panel.getByLabel('เลือกสถานที่').selectOption({ label: name });
  page.once('dialog', d => d.accept());
  await panel.getByRole('button', { name: 'ลบสถานที่นี้' }).click();
  await expect(card(page, name)).toHaveCount(0);
});
