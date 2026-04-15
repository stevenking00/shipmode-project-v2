const fs = require('fs');
const readline = require('readline');
const { once } = require('events');

async function countLines(filePath) {
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath),
    crlfDelay: Infinity
  });
  let lineCount = 0;
  rl.on('line', () => lineCount++);
  await once(rl, 'close');
  return lineCount;
}
module.exports = { countLines };
