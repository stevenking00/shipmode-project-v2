const fs = require("fs");
const path = require("path");

const MAX = 600;

function walk(dir, files = []) {
  fs.readdirSync(dir).forEach(f => {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) walk(full, files);
    else files.push(full);
  });
  return files;
}

function check(file) {
  const lines = fs.readFileSync(file, "utf8").split("\n").length;
  return { file, lines, status: lines > MAX ? "VIOLATION" : "OK" };
}

const files = walk("./src").map(check);

const bad = files.filter(f => f.status === "VIOLATION");

if (bad.length) {
  console.log("\nSHIPMODE ALERT\n");
  console.table(bad);
  process.exit(1);
}

console.log("ShipMode OK");