export async function api(path, { body, method = body ? 'POST' : 'GET', token } = {}) {
  const res = await fetch('/api' + path, { method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) } });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
  return data;
}
