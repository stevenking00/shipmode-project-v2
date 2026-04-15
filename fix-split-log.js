const fs = require('fs');
const path = './shipmode/autosplit.js';
let code = fs.readFileSync(path, 'utf8');
const newLogBlock = ` // --- FIXED: read actual sizes after write ---
  const part1Lines = fs.readFileSync(file1, 'utf8').split('\\n').length;
  const part2Lines = fs.readFileSync(file2, 'utf8').split('\\n').length;
  const maxPart = Math.max(part1Lines, part2Lines);
  logSplit(filePath, originalLines, maxPart);`;
code = code.replace(/logSplit\([^;]+\);/, newLogBlock);
fs.writeFileSync(path, code);
console.log('✅ Fix 1 applied: split logging now uses actual file sizes');
