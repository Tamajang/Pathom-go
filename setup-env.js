const fs=require('fs'),crypto=require('crypto');
if(!fs.existsSync('backend/.env'))fs.writeFileSync('backend/.env',fs.readFileSync('backend/.env.example','utf8').replace('change-me-secret',crypto.randomBytes(32).toString('hex')));
