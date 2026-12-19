import { test, expect } from '@playwright/test';
import { ADMIN, login } from './helpers.js';

for (const [name, size] of [['มือถือ', { width: 390, height: 844 }], ['แท็บเล็ต', { width: 820, height: 1180 }]]) {
  test(`${name}: ไม่มีเนื้อหาล้นจอแนวนอน และเห็นส่วนหลักครบ`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await login(page, ADMIN.email, ADMIN.password);
    await expect(page.locator('.search')).toBeVisible();
    await expect(page.locator('.ctrl')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: `test-results/responsive-${size.width}.png`, fullPage: true });
  });
}
