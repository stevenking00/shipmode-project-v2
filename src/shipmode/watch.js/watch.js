const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { countLines } = require('../utils/countLines');

const WATCH_DIR = process.argv[2] || process.cwd();
const DEBOUNCE_MS = 500;
const timers = new Map();

console.log(`👀 ShipMode v2 watching: ${WATCH_DIR}`);

function shouldWatch(filePath) {
  return filePath.endsWith('.js') &&
         !filePath.includes('node_modules') &&
         !filePath.includes('_part') &&
         !filePath.includes('autosplit');
}

function runAutoSplit() {
  exec('node shipmode/autosplit.js ./src', (error, stdout, stderr) => {
    if (error) {
      console.error(`⚠️ Auto-split error: ${error.message}`);
      return;
    }
    if (stdout) console.log(stdout);
    if (stderr) console.error(stderr);
  });
}

async function checkAndSplit(filePath) {
  try {
    const lines = await countLines(filePath);
    if (lines > 600) {
      console.log(`⚠️ ${filePath} has ${lines} lines. Triggering auto-split...`);
      runAutoSplit();
    } else {
      console.log(`✅ ${filePath}: ${lines} lines`);
    }
  } catch (err) {
    console.error(`❌ Error reading ${filePath}: ${err.message}`);
  }
}

function debouncedCheck(filePath) {
  if (timers.has(filePath)) clearTimeout(timers.get(filePath));
  timers.set(filePath, setTimeout(() => {
    timers.delete(filePath);
    checkAndSplit(filePath);
  }, DEBOUNCE_MS));
}

function walkAndWatch(dir) {
  fs.readdir(dir, { withFileTypes: true }, (err, entries) => {
    if (err) return;
    entries.forEach(entry => {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules') walkAndWatch(fullPath);
      } else if (shouldWatch(fullPath)) {
        checkAndSplit(fullPath);
        fs.watch(fullPath, () => debouncedCheck(fullPath));
      }
    });
  });
}

walkAndWatch(WATCH_DIR);
console.log(`🔍 Auto-split enabled. Monitoring for files >600 lines.`);
