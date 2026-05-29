const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'src');

const colorMap = {
  '#fff': 'var(--bg-card)',
  '#ffffff': 'var(--bg-card)',
  '#0f172a': 'var(--text-1)',
  '#475569': 'var(--text-2)',
  '#64748b': 'var(--text-2)',
  '#94a3b8': 'var(--text-3)',
  '#e2e8f0': 'var(--border)',
  '#f1f5f9': 'var(--bg-tertiary)',
  '#f8fafc': 'var(--bg-primary)',
  '#cbd5e1': 'var(--border)',
};

function processDir(currentDir) {
  const files = fs.readdirSync(currentDir);
  for (const file of files) {
    const fullPath = path.join(currentDir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.jsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let modified = false;
      
      for (const [hex, cssVar] of Object.entries(colorMap)) {
        // Case insensitive replacement for hex
        const regex = new RegExp(hex + '(?![a-fA-F0-9])', 'gi');
        if (regex.test(content)) {
          content = content.replace(regex, cssVar);
          modified = true;
        }
      }
      
      if (modified) {
        fs.writeFileSync(fullPath, content);
        console.log('Updated', fullPath);
      }
    }
  }
}

processDir(dir);
console.log('Done!');
