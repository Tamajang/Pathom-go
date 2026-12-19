CREATE TABLE IF NOT EXISTS users(
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK(role IN('member','admin')),
  created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS places(
  id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL, category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '', opening_hours TEXT, image_url TEXT,
  lat DOUBLE PRECISION NOT NULL CHECK(lat BETWEEN -90 AND 90),
  lng DOUBLE PRECISION NOT NULL CHECK(lng BETWEEN -180 AND 180));
-- พิกัดเป็นค่าประมาณ ตรวจสอบก่อนใช้จริง
INSERT INTO places(name,category,description,lat,lng) SELECT * FROM (VALUES
('องค์พระปฐมเจดีย์','วัด','แลนด์มาร์กสำคัญของจังหวัด',13.8196,100.0602),
('พระราชวังสนามจันทร์','ประวัติศาสตร์','พระราชวังสมัยรัชกาลที่ 6',13.8190,100.0430),
('พุทธมณฑล','ธรรมชาติ','สวนกว้างร่มรื่น',13.7900,100.3200),
('วัดไร่ขิง','วัด','วัดริมแม่น้ำท่าจีน',13.7420,100.2210),
('ตลาดน้ำดอนหวาย','ตลาด','อาหารและของฝากริมน้ำ',13.7660,100.2850)
) v WHERE NOT EXISTS (SELECT 1 FROM places);

ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS avatar TEXT, ADD COLUMN IF NOT EXISTS google_id TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS facebook_id TEXT UNIQUE, ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mail_token TEXT, ADD COLUMN IF NOT EXISTS mail_purpose TEXT,
  ADD COLUMN IF NOT EXISTS mail_expires TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS pending_email TEXT;

CREATE TABLE IF NOT EXISTS reviews(
  user_id INT REFERENCES users(id) ON DELETE CASCADE, place_id INT REFERENCES places(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK(rating BETWEEN 1 AND 5), comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(), PRIMARY KEY(user_id,place_id));
CREATE TABLE IF NOT EXISTS stamps(
  user_id INT REFERENCES users(id) ON DELETE CASCADE, place_id INT REFERENCES places(id) ON DELETE CASCADE,
  PRIMARY KEY(user_id,place_id));

ALTER TABLE places ADD COLUMN IF NOT EXISTS stamp_radius INT NOT NULL DEFAULT 300 CHECK(stamp_radius BETWEEN 50 AND 2000);

ALTER TABLE users ADD COLUMN IF NOT EXISTS data JSONB NOT NULL DEFAULT '{}';
