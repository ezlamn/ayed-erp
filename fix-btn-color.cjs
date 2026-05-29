const fs = require('fs');
const path = require('path');
function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.jsx')) {
      let c = fs.readFileSync(p, 'utf8');
      if (c.includes("color: 'var(--bg-card)'")) {
        c = c.replace(/color:\s*'var\(--bg-card\)'/g, "color: '#ffffff'");
        fs.writeFileSync(p, c);
        console.log('Fixed', p);
      }
    }
  }
}
walk('./src');
