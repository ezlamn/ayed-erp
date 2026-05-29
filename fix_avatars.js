import fs from 'fs';
import path from 'path';

function getAvatar(name) {
  const initials = (name || '?').split(' ').map(n => n?.[0] || '').join('').substring(0, 2).toUpperCase();
  const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#009688', '#4caf50', '#ff9800', '#ff5722'];
  const bgColor = colors[(name||'').length % colors.length];
  
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150"><rect width="150" height="150" fill="${bgColor}"/><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="64" font-weight="bold">${initials}</text></svg>`;
  
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}

const dbPath = path.join(process.cwd(), 'server', 'data', 'erp.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

db.employees.forEach(e => {
  if (e.avatar && (e.avatar.includes('utf8') || e.avatar.includes('http'))) {
    e.avatar = getAvatar(e.name);
  }
});

fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
console.log('Avatars rewritten to base64 successfully');
