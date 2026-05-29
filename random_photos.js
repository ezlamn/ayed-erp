import fs from 'fs';
import path from 'path';

async function fetchPhotos() {
  const dbPath = path.join(process.cwd(), 'server', 'data', 'erp.json');
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

  console.log('Fetching random profile pictures...');
  const res = await fetch(`https://randomuser.me/api/?inc=picture&results=${db.employees.length}`);
  const data = await res.json();
  const pictures = data.results.map(r => r.picture.medium); // 72x72 is perfect for avatars

  console.log('Downloading and converting to Base64...');
  for (let i = 0; i < db.employees.length; i++) {
    const picUrl = pictures[i];
    if (picUrl) {
      try {
        const imgRes = await fetch(picUrl);
        const buffer = await imgRes.arrayBuffer();
        const b64 = Buffer.from(buffer).toString('base64');
        db.employees[i].avatar = `data:image/jpeg;base64,${b64}`;
      } catch (e) {
        console.error('Failed for index', i);
      }
    }
  }

  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
  console.log('Random photos assigned to all employees as base64 successfully!');
}

fetchPhotos();
