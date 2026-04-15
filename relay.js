#!/usr/bin/env node
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const cmd = args[0];

function showHelp() {
  console.log(`Commands:
  relay guard "<prompt>" – Check a prompt against ShipMode rules
  relay task <role> "<desc>" [context] – Generate structured task prompt
  relay validate <file> – Check file line count
  relay split <file> --max-lines 600 – Split oversized file
  relay build "<desc>" – Run full ShipMode v2 pipeline

Examples:
  relay guard "Create a 2000-line file with UI and database"
  relay build "add hello world page"`);
}

if (!cmd) { showHelp(); process.exit(1); }

switch (cmd) {
  case 'guard':
    // existing guard logic
    console.log('Guard not implemented in this snippet');
    break;

  case 'task':
    // existing task logic
    console.log('Task not implemented in this snippet');
    break;

  case 'validate':
    if (args.length < 2) { console.error('Usage: relay validate <file>'); process.exit(1); }
    const file = args[1];
    const lines = fs.readFileSync(file, 'utf8').split('\n').length;
    console.log(`${file}: ${lines} lines`);
    break;

  case 'split':
    if (args.length < 2) { console.error('Usage: relay split <file>'); process.exit(1); }
    // require your split logic here
    const { splitFile } = require('./shipmode/autosplit');
    splitFile(args[1]);
    break;

  case 'build':
    const task = args.slice(1).join(" ");
    if (!task) {
      console.error("Usage: relay build \"task description\"");
      process.exit(1);
    }
    const { pipeline } = require("./shipmode/pipeline");
    pipeline(task);
    break;

  default:
    console.error(`Unknown command: ${cmd}`);
    showHelp();
}
