const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'src');

const colorMap = {
  '#8b5cf6': 'var(--primary)',
  '#3b82f6': 'var(--info)',
  '#f59e0b': 'var(--warning)',
  '#22c55e': 'var(--success)',
  '#ef4444': 'var(--danger)',
  '#10b981': 'var(--success)',
  '#06b6d4': 'var(--info)'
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
