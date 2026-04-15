#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const targetPath = process.argv[2] || '.';
const MAX_LINES = 600;

function splitFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');

  if (lines.length <= MAX_LINES) {
    console.log(`✅ ${filePath}: ${lines.length} lines - OK`);
    return;
  }

  console.log(`🔪 Splitting ${filePath}: ${lines.length} lines > ${MAX_LINES}`);

  const basename = path.basename(filePath, '.js');
  const dirname = path.dirname(filePath);

  // Simple split: first 600 lines to part1, rest to part2
  const part1 = lines.slice(0, MAX_LINES).join('\n');
  const part2 = lines.slice(MAX_LINES).join('\n');

  const part1Path = path.join(dirname, `${basename}_part1.js`);
  const part2Path = path.join(dirname, `${basename}_part2.js`);

  fs.writeFileSync(part1Path, part1 + '\n// Auto-split part 1\n');
  fs.writeFileSync(part2Path, part2 + '\n// Auto-split part 2\n');

  // Delete original
  fs.unlinkSync(filePath);

  console.log(`✅ Created: ${part1Path} (${part1.split('\n').length} lines)`);
  console.log(`✅ Created: ${part2Path} (${part2.split('\n').length} lines)`);
  console.log(`🗑️ Deleted: ${filePath}`);
}

function scanDir(dir) {
  const files = fs.readdirSync(dir, { withFileTypes: true });

  for (const file of files) {
    const fullPath = path.join(dir, file.name);

    if (file.isDirectory()) {
      if (file.name === 'node_modules' || file.name.startsWith('.') || file.name === 'shipmode') continue;
      scanDir(fullPath);
    } else if (file.name.endsWith('.js')) {
      const lines = fs.readFileSync(fullPath, 'utf8').split('\n').length;
      if (lines > MAX_LINES) {
        splitFile(fullPath);
      }
    }
  }
}

console.log(`[INTELLIGENT SPLIT] Scanning ${targetPath}...`);
scanDir(targetPath);
console.log('Split complete.');
