const { logSplit } = require("./dashboard.js");
const fs = require("fs");
const path = require("path");

const MAX_LINES = 600;

function findFunctionBoundaries(content) {
  const lines = content.split("\n");
  const boundaries = [];
  let braceDepth = 0;
  let inFunction = false;
  let functionStart = -1;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Detect function start (simplified)
    if (/^\s*(async\s+)?function\s+\w+\s*\(/.test(line) || 
        /^\s*(const|let|var)\s+\w+\s*=\s*(async\s+)?function/.test(line) ||
        /^\s*\w+\s*\([^)]*\)\s*\{/.test(line)) {
      inFunction = true;
      functionStart = i;
    }
    // Count braces
    for (let ch of line) {
      if (ch === '{') braceDepth++;
      if (ch === '}') braceDepth--;
    }
    if (inFunction && braceDepth === 0 && functionStart !== -1) {
      boundaries.push({ start: functionStart, end: i });
      inFunction = false;
      functionStart = -1;
    }
  }
  return boundaries;
}

function splitFileIntelligently(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split("\n");
  if (lines.length <= MAX_LINES) return false;

  console.log(`\n🧠 INTELLIGENT SPLIT (regex): ${filePath} (${lines.length} lines)`);

  const functions = findFunctionBoundaries(content);
  if (functions.length === 0) {
    // Fallback: split near middle at a blank line
    let splitAt = Math.floor(lines.length / 2);
    for (let i = splitAt; i < lines.length && i < splitAt + 50; i++) {
      if (lines[i].trim() === "") { splitAt = i; break; }
    }
    const part1 = lines.slice(0, splitAt);
    const part2 = lines.slice(splitAt);
    const dir = path.dirname(filePath);
    const base = path.basename(filePath, ".js");
    fs.writeFileSync(path.join(dir, `${base}_part1.js`), part1.join("\n"));
    fs.writeFileSync(path.join(dir, `${base}_part2.js`), part2.join("\n"));
    fs.unlinkSync(filePath);
    console.log(`✅ Fallback split (blank line) completed.`);
    return true;
  }

  // Find split point after a function that ends near the middle
  const midLine = lines.length / 2;
  let bestSplit = -1;
  let minDist = Infinity;
  for (const fn of functions) {
    const dist = Math.abs(fn.end - midLine);
    if (dist < minDist && fn.end > 10 && fn.end < lines.length - 10) {
      minDist = dist;
      bestSplit = fn.end + 1;
    }
  }
  if (bestSplit === -1) bestSplit = Math.floor(lines.length / 2);

  const part1 = lines.slice(0, bestSplit);
  const part2 = lines.slice(bestSplit);
  const dir = path.dirname(filePath);
  const base = path.basename(filePath, ".js");
  const file1 = path.join(dir, `${base}_core.js`);
  const file2 = path.join(dir, `${base}_extras.js`);
  fs.writeFileSync(file1, part1.join("\n"));
  fs.writeFileSync(file2, part2.join("\n"));
  fs.unlinkSync(filePath);
  // Create index re-exporter
  const indexContent = `// Intelligent split by ShipMode v2 (regex)\nexport * from './${base}_core.js';\nexport * from './${base}_extras.js';\n`;
  fs.writeFileSync(path.join(dir, `${base}.js`), indexContent);
  console.log(`✅ Split complete (function-aware):\n   ${file1} (${part1.length} lines)\n   ${file2} (${part2.length} lines)`);
  logSplit(filePath, lines.length, part1.length + part2.length);
  return true;
}

function walk(dir) {
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      if (item !== "node_modules") walk(full);
    } else if (full.endsWith(".js") && !full.includes("_core") && !full.includes("_extras") && !full.includes("_part")) {
      splitFileIntelligently(full);
    }
  }
}

if (require.main === module) {
  const target = process.argv[2] || "./src";
  console.log(`🧠 Scanning ${target} for files > ${MAX_LINES} lines (regex intelligent split)...`);
  walk(target);
  console.log("🏁 Intelligent split complete.");
}
