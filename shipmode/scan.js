#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const targetDir = process.argv[2] || './src';
const MAX_LINES = 600;
let failed = false;
function scanDir(dir) {
  const files = fs.readdirSync(dir, { withFileTypes: true });
  for (const file of files) {
    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      if (file.name === 'node_modules' || file.name.startsWith('.')) continue;
      scanDir(fullPath);
    } else if (file.name.endsWith('.js')) {
      const lines = fs.readFileSync(fullPath, 'utf8').split('\n').length;
      if (lines > MAX_LINES) {
        console.error(`❌ ${fullPath}: ${lines} lines > ${MAX_LINES}`);
        failed = true;
      } else {
        console.log(`✅ ${fullPath}: ${lines} lines`);
      }
    }
  }
}
console.log(`Scanning ${targetDir} for files >${MAX_LINES} lines...`);
scanDir(targetDir);
if (failed) { process.exit(1); } else { console.log('\n✅ All files within limit'); }
