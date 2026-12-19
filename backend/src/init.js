import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import { db } from './db.js';
await db.query(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const { ADMIN_EMAIL: email, ADMIN_PASSWORD: pw } = process.env;
await db.query(`INSERT INTO users(name,email,password_hash,role) VALUES('Admin',$1,$2,'admin') ON CONFLICT(email) DO NOTHING`,
  [email.toLowerCase(), await bcrypt.hash(pw, 10)]);
await db.query('UPDATE users SET verified=true WHERE email=$1', [email.toLowerCase()]);
console.log('สร้างฐานข้อมูลเรียบร้อย');
await db.end();
