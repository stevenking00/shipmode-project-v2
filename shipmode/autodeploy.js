const fs = require("fs");
const https = require("https");

function loadEnv() {
  const envPath = './shipmode/.env';
  if (fs.existsSync(envPath)) {
    const env = fs.readFileSync(envPath, 'utf8');
    env.split('\n').forEach(line => {
      const [key, val] = line.split('=');
      if (key && val) process.env[key.trim()] = val.trim();
    });
  }
}

function getLatestDeploymentUrl(branch) {
  loadEnv();
  const { VERCEL_TOKEN, VERCEL_PROJECT_ID } = process.env;
  if (!VERCEL_TOKEN || !VERCEL_PROJECT_ID) {
    return Promise.resolve("Setup needed: add VERCEL_TOKEN and VERCEL_PROJECT_ID to shipmode/.env");
  }
  return new Promise((resolve) => {
    const options = {
      hostname: 'api.vercel.com',
      path: `/v6/deployments?projectId=${VERCEL_PROJECT_ID}&limit=5`,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${VERCEL_TOKEN}` }
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const deps = JSON.parse(data).deployments || [];
          const match = deps.find(d => d.gitSource && d.gitSource.ref === branch);
          resolve(match ? `https://${match.url}` : "Deploying... check Vercel dashboard");
        } catch {
          resolve("Error parsing Vercel response");
        }
      });
    });
    req.on('error', () => resolve("Vercel API error"));
    req.end();
  });
}

async function autoDeploy(remoteBranch) {
  console.log("\n[AUTO-DEPLOY ENGINE]");
  const url = await getLatestDeploymentUrl(remoteBranch);
  console.log(`Preview URL: ${url}`);
  const logLine = `${new Date().toISOString()}|${remoteBranch}|${url}`;
  fs.appendFileSync('./shipmode/deploy.log', logLine + '\n');
  return { deployed: true, url, branch: remoteBranch };
}

module.exports = { autoDeploy };
