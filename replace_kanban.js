import fs from 'fs';
import path from 'path';

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else if (file.endsWith('.jsx') || file.endsWith('.js') || file.endsWith('.css')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk(path.join(process.cwd(), 'src'));

let replacements = 0;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Exact Match Replacements
  content = content.replace(/KanbanBoard/g, 'AyedBoard');
  content = content.replace(/Kanban Board/g, 'Ayed Board');
  content = content.replace(/Kanban/g, 'Ayed');
  content = content.replace(/kanban/g, 'ayed');
  content = content.replace(/KANBAN/g, 'AYED');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    replacements++;
    console.log('Updated:', file);
  }
});

console.log('Total files updated:', replacements);
