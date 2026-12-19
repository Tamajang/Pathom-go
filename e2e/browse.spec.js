import { test, expect } from '@playwright/test';
import { newEmail, signup, card } from './helpers.js';

test.beforeEach(async ({ page }) => { await signup(page, newEmail()); });

test('หน้าแรก: สไลด์เลื่อนได้ ปุ่มสุ่มเปิดการ์ดสถานที่', async ({ page }) => {
  const title = page.locator('.ctrl b');
  const first = await title.textContent();
  await page.getByRole('button', { name: 'ภาพถัดไป' }).click();
  await expect(title).not.toHaveText(first);
  await page.getByRole('button', { name: /สุ่มให้เลย/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('ค้นหาและกรองหมวดหมู่', async ({ page }) => {
  await page.getByLabel('ค้นหาสถานที่').fill('พุทธ');
  await expect(card(page, 'พุทธมณฑล')).toBeVisible();
  await expect(card(page, 'วัดไร่ขิง')).toHaveCount(0);
  await page.getByLabel('ค้นหาสถานที่').fill('');
  await page.getByRole('button', { name: 'วัด', exact: true }).click();
  await expect(card(page, 'วัดไร่ขิง')).toBeVisible();
  await expect(card(page, 'พุทธมณฑล')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/filter.png' });
});

test('รายการโปรดและทริปถูกบันทึกกับบัญชี (โหลดหน้าใหม่แล้วยังอยู่)', async ({ page }) => {
  const c = card(page, 'พุทธมณฑล');
  const saved = () => page.waitForResponse(r => r.url().includes('/social/mine') && r.request().method() === 'PUT');
  let w = saved();
  await c.getByRole('button', { name: 'รายการโปรด' }).click();
  await w;
  w = saved();
  await c.getByRole('button', { name: 'เพิ่มในทริป' }).click();
  await w;
  await expect(page.getByText('1. พุทธมณฑล')).toBeVisible();
  await expect(page.getByRole('link', { name: 'เปิดเส้นทางทั้งทริป' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('1. พุทธมณฑล')).toBeVisible();
  await expect(card(page, 'พุทธมณฑล').getByRole('button', { name: 'รายการโปรด' })).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: 'test-results/trip.png' });
});

test('เขียนรีวิวและดูคะแนนเฉลี่ย', async ({ page }) => {
  await card(page, 'วัดไร่ขิง').getByRole('button', { name: 'รายละเอียดและรีวิว' }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('คะแนน').selectOption('4');
  await d.getByPlaceholder('เขียนรีวิว').fill('บรรยากาศดีมาก');
  await d.getByRole('button', { name: 'ส่งรีวิว' }).click();
  await expect(d.getByText('บรรยากาศดีมาก')).toBeVisible();
  await expect(d.getByText('★ 4.0 (1 รีวิว)')).toBeVisible();
});

test('แสตมป์: ไกลจากสถานที่ถูกปฏิเสธ อยู่ที่สถานที่ประทับได้', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  const p = await page.evaluate(async () => {
    const r = await fetch('/api/places', { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } });
    return (await r.json()).find(x => x.name === 'วัดไร่ขิง');
  });
  await card(page, 'วัดไร่ขิง').getByRole('button', { name: 'รายละเอียดและรีวิว' }).click();
  const d = page.getByRole('dialog');
  await context.setGeolocation({ latitude: 0, longitude: 0 });
  await d.getByRole('button', { name: /ประทับแสตมป์/ }).click();
  await expect(d.getByText(/อยู่ห่างประมาณ/)).toBeVisible();
  await context.setGeolocation({ latitude: p.lat, longitude: p.lng });
  await d.getByRole('button', { name: /ประทับแสตมป์/ }).click();
  await expect(d.getByText('ประทับแสตมป์สำเร็จ')).toBeVisible();
});

test('สมาชิกทั่วไปไม่เห็นหน้าจัดการของผู้ดูแล', async ({ page }) => {
  await expect(page.getByText('จัดการสถานที่ (ผู้ดูแล)')).toHaveCount(0);
});
