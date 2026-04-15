#!/data/data/com.termux/files/usr/bin/node

const fs = require('fs');
const path = require('path');
const { pipeline } = require("./shipmode/pipeline");

const RULES = `- No file above 600 lines\n- One responsibility per file\n- Split before expansion\n- No mixed layers (UI/logic/data)`;
const ROLES = {
  brain: 'ChatGPT – system rules, validation, task assignment',
  builder: 'DeepSeek – raw implementation, fast feature generation',
  refactor: 'Claude – clean large files, split modules, improve architecture'
};

// Guard rules (simplified for brevity)
const GUARD_RULES = [
  { name: 'line_count_violation', pattern: /\b(?:file|class|function|module)\s+\w+\s*\{[^}]{800,}/s, message: 'Code block exceeding 600 lines', severity: 'block' },
  { name: 'mixed_layers', pattern: /(?:UI|DOM|render).*(?:API|fetch|database)/i, message: 'Mixed UI and data layers', severity: 'block' },
  { name: 'dangerous_pattern', pattern: /\b(?:eval|Function\(|while\s*\(\s*true\s*\))/, message: 'Dangerous pattern detected', severity: 'block' }
];

function guardCheck(promptText) {
  const violations = [];
  for (const rule of GUARD_RULES) {
    if (rule.pattern.test(promptText)) violations.push({ ...rule, severity: rule.severity });
  }
  if (/\b(?:600|over\s+600)\s+lines?\b/i.test(promptText) && /(?:create|write|generate)/i.test(promptText)) {
    violations.push({ name: 'explicit_line_limit', message: 'Request may exceed 600 lines', severity: 'block' });
  }
  return violations;
}

function formatGuardReport(violations) {
  if (!violations.length) return null;
  const blocked = violations.filter(v => v.severity === 'block');
  let report = '🛡️ GUARD LAYER INTERCEPTED\n';
  blocked.forEach(v => report += `❌ ${v.message}\n`);
  report += '\n💡 Restructure to follow ShipMode v2 rules.\n';
  return report;
}

function showHelp() {
  console.log(`
ShipMode v2 Relay CLI

Commands:
  relay build "<task>"     – Run full AI pipeline (plan → build → refactor → validate → split → commit → push)
  relay undo               – Rollback last ShipMode v2 commit
  relay guard "<prompt>"   – Check a prompt against ShipMode rules
  relay task <role> "<desc>" [context] – Generate structured task prompt
  relay validate <file>    – Check file line count
  relay split <file>       – Split oversized file
`);
}

function validateFile(filePath) {
  const full = path.resolve(filePath);
  if (!fs.existsSync(full)) { console.error(`❌ Not found: ${full}`); return false; }
  const lines = fs.readFileSync(full, 'utf8').split('\n').length;
  if (lines > 600) { console.error(`❌ ${full}: ${lines} lines (exceeds 600)`); return false; }
  console.log(`✅ ${full}: ${lines} lines`);
  return true;
}

function splitFile(filePath) {
  const full = path.resolve(filePath);
  if (!fs.existsSync(full)) { console.error(`❌ Not found: ${full}`); return; }
  const lines = fs.readFileSync(full, 'utf8').split('\n');
  if (lines.length <= 600) { console.log(`✅ ${full} within limit`); return; }
  let splitAt = Math.floor(lines.length / 2);
  for (let i = splitAt; i < splitAt+50 && i < lines.length; i++) {
    if (lines[i].trim() === '' || lines[i].trim().endsWith('}')) { splitAt = i+1; break; }
  }
  const part1 = lines.slice(0, splitAt), part2 = lines.slice(splitAt);
  const dir = path.dirname(full), base = path.basename(full, '.js');
  fs.writeFileSync(path.join(dir, `${base}_part1.js`), part1.join('\n'));
  fs.writeFileSync(path.join(dir, `${base}_part2.js`), part2.join('\n'));
  fs.unlinkSync(full);
  console.log(`✅ Split: ${base}_part1.js (${part1.length} lines), ${base}_part2.js (${part2.length} lines)`);
}

function createTaskPrompt(role, taskDesc, contextPath) {
  let context = '';
  if (contextPath && fs.existsSync(contextPath)) context = fs.readFileSync(contextPath, 'utf8');
  console.log(`\n[SHIPMODE RELAY TASK]\nROLE: ${role.toUpperCase()}\nTASK: ${taskDesc}\nCONTEXT: ${context || 'none'}\nRULES:\n${RULES}\nOUTPUT: 1.Risk Check 2.Structure Plan 3.Code\n`);
}

const args = process.argv.slice(2);
if (!args.length) { showHelp(); process.exit(0); }

const cmd = args[0];
switch (cmd) {
  case 'build':
    const task = args.slice(1).join(' ');
    if (!task) { console.error('Usage: relay build "task"'); process.exit(1); }
    pipeline(task);
    break;
  case 'undo':
    const { rollback } = require("./shipmode/rollback");
    rollback();
    break;
  case 'guard':
    if (args.length < 2) { console.error('Usage: relay guard "prompt"'); process.exit(1); }
    const violations = guardCheck(args.slice(1).join(' '));
    const report = formatGuardReport(violations);
    if (report) { console.log(report); if (violations.some(v=>v.severity==='block')) process.exit(1); }
    else console.log('✅ Guard: no violations');
    break;
  case 'task':
    if (args.length < 3) { console.error('Usage: relay task <role> "desc" [context]'); process.exit(1); }
    createTaskPrompt(args[1], args[2], args[3]);
    break;
  case 'validate':
    if (args.length < 2) { console.error('Usage: relay validate <file>'); process.exit(1); }
    validateFile(args[1]);
    break;
  case 'split':
    if (args.length < 2) { console.error('Usage: relay split <file>'); process.exit(1); }
    splitFile(args[1]);
    break;
  default:
    console.error(`Unknown command: ${cmd}`);
    showHelp();
}
