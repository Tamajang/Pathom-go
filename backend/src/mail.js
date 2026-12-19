import nodemailer from 'nodemailer';
const { SMTP_USER: user, SMTP_PASS: pass } = process.env;
const smtp = user && pass && nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
export async function sendLink(to, subject, link) {
  // ยังไม่ตั้งค่า SMTP: แสดงลิงก์ใน Terminal (ใช้ตอนพัฒนาเท่านั้น)
  if (!smtp) {
    if (process.env.NODE_ENV === 'production') throw new Error('ยังไม่ได้ตั้งค่า SMTP');
    return console.log(`[อีเมลจำลองถึง ${to}] ${subject}: ${link}`);
  }
  await smtp.sendMail({ from: `PATHOM GO! <${user}>`, to, subject,
    text: `${subject}\n${link}\n\nลิงก์ใช้ได้ 1 ชั่วโมง หากคุณไม่ได้ขอ ให้เพิกเฉยอีเมลนี้` });
}
