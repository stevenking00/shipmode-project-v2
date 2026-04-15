#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { pipeline } = require('./shipmode/pipeline');

const args = process.argv.slice(2);
const cmd = args[0];

function showHelp() {
  console.log(`Commands:
  relay build "<task>"     – Run full AI pipeline (plan → build → refactor → validate → split → commit → push → deploy)
  relay undo               – Rollback last ShipMode commit
  relay guard "<prompt>"   – Check a prompt against ShipMode rules
  relay task <role> "<desc>" [context] – Generate structured task prompt
  relay validate <file>    – Check file line count
  relay split <file>       – Split oversized file
`);
}

if (!cmd) { showHelp(); process.exit(0); }

switch(cmd) {
  case 'build':
    const task = args.slice(1).join(' ');
    if (!task) { console.error('Usage: relay build "task"'); process.exit(1); }
    pipeline(task);
    break;
  case 'undo':
    const { rollback } = require('./shipmode/rollback');
    rollback();
    break;
  case 'guard':
    // Simple guard implementation (can be expanded)
    console.log('🛡️ Guard check (placeholder) – prompt accepted');
    break;
  case 'task':
    console.log('📋 Generate task prompt (placeholder)');
    break;
  case 'validate':
    const file = args[1];
    if (!file) { console.error('Usage: relay validate <file>'); process.exit(1); }
    const fullPath = path.resolve(file);
    if (!fs.existsSync(fullPath)) { console.error('❌ File not found'); process.exit(1); }
    const lines = fs.readFileSync(fullPath, 'utf8').split('\n').length;
    console.log(lines > 600 ? `❌ ${lines} lines (exceeds 600)` : `✅ ${lines} lines`);
    break;
  case 'split':
    console.log('✂️ Split command – use node shipmode/autosplit.js .');
    break;
  default:
    console.error(`Unknown command: ${cmd}`);
    showHelp();
}
