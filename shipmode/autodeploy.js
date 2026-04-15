const fs = require("fs");
const https = require("https");

function loadEnv() {
  const envPath = './shipmode/.env';
  if (fs.existsSync(envPath)) {
    const env = fs.readFileSync(envPath, 'utf8');
    env.split('\n').forEach(line => {
      const [key, val] = line.split('=');
      if (key && val && !key.startsWith('#')) {
        process.env[key.trim()] = val.trim();
      }
    });
  }
}

async function getLatestDeploymentUrl(branch) {
  loadEnv();
  const { VERCEL_TOKEN, VERCEL_PROJECT_ID } = process.env;
  
  if (!VERCEL_TOKEN || !VERCEL_PROJECT_ID) {
    return "Setup needed: add VERCEL_TOKEN and
cd /storage/emulated/0/shipmprojectv2
cat > shipmode/autodeploy.js << 'EOF'
const fs = require("fs");
const https = require("https");

function loadEnv() {
  const envPath = './shipmode/.env';
  if (fs.existsSync(envPath)) {
    const env = fs.readFileSync(envPath, 'utf8');
    env.split('\n').forEach(line => {
      const [key, val] = line.split('=');
      if (key && val && !key.startsWith('#')) {
        process.env[key.trim()] = val.trim();
      }
    });
  }
}

async function getLatestDeploymentUrl(branch) {
  loadEnv();
  const { VERCEL_TOKEN, VERCEL_PROJECT_ID } = process.env;
  
  if (!VERCEL_TOKEN || !VERCEL_PROJECT_ID) {
    return "Setup needed: add VERCEL_TOKEN and VERCEL_PROJECT_ID to shipmode/.env";
  }

  return new Promise((resolve) => {
    const options = {
      hostname: 'api.vercel.com',
      path: `/v6/deployments?projectId=${VERCEL_PROJECT_ID}&limit=10`,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${VERCEL_TOKEN}` }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const deps = JSON.parse(data).deployments;
          const match = deps.find(d => d.gitSource && d.gitSource.ref === branch && d.readyState === 'READY');
          if (match) {
            resolve(`https://${match.url}`);
          } else {
            resolve("Deploying... wait 30s and run shipmode-dash");
          }
        } catch (e) {
          resolve("Vercel API parse error");
        }
      });
    });
    
    req.on('error', () => resolve("Vercel API error"));
    req.setTimeout(5000, () => {
      req.destroy();
      resolve("Vercel API timeout");
    });
    req.end();
  });
}

async function autoDeploy(remoteBranch) {
  console.log("\n[AUTO-DEPLOY ENGINE]");
  console.log(`Checking Vercel for branch: ${remoteBranch}`);
  
  const url = await getLatestDeploymentUrl(remoteBranch);
  console.log(`Preview URL: ${url}`);
  
  // Log for dashboard
  const logLine = `${new Date().toISOString()}|${remoteBranch}|${url}`;
  fs.appendFileSync('./shipmode/deploy.log', logLine + '\n');
  
  return { deployed: true, url, branch: remoteBranch };
}

module.exports = { autoDeploy };
