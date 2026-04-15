const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Vercel project settings – set these via env or config file
const VERCEL_PROJECT_ID = process.env.VERCEL_PROJECT_ID || '';
const VERCEL_ORG_ID = process.env.VERCEL_ORG_ID || '';
const VERCEL_TOKEN = process.env.VERCEL_TOKEN || '';

function getCurrentBranch() {
  return execSync('git branch --show-current', { encoding: 'utf8' }).trim();
}

async function getPreviewUrl(branch) {
  if (!VERCEL_TOKEN || !VERCEL_PROJECT_ID) {
    console.log('⚠️ Vercel credentials missing. Set VERCEL_TOKEN, VERCEL_PROJECT_ID, VERCEL_ORG_ID');
    return null;
  }
  try {
    // Call Vercel API to get deployment list for this branch
    const url = `https://api.vercel.com/v6/deployments?projectId=${VERCEL_PROJECT_ID}&teamId=${VERCEL_ORG_ID}&state=READY&limit=1&target=preview&branch=${encodeURIComponent(branch)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${VERCEL_TOKEN}` }
    });
    const data = await res.json();
    if (data.deployments && data.deployments.length > 0) {
      return data.deployments[0].url; // e.g., shipmode-abc123.vercel.app
    }
    return null;
  } catch (err) {
    console.error('Failed to fetch preview URL:', err.message);
    return null;
  }
}

async function recordDeploy(branch, url) {
  const logPath = './shipmode/deploy.log';
  const entry = `${new Date().toISOString()}|${branch}|${url || 'pending'}`;
  fs.appendFileSync(logPath, entry + '\n');
  console.log(`📝 Deploy recorded: ${branch} → ${url || 'pending'}`);
}

async function deployAndLog() {
  const branch = getCurrentBranch();
  if (!branch.startsWith('shipmode/')) {
    console.log(`⏭️ Not a shipmode branch (${branch}), skipping auto-deploy.`);
    return;
  }
  console.log(`🚀 Triggering Vercel deployment for ${branch}...`);
  // Git push already happened – Vercel will automatically deploy if integration is set up.
  // We just wait a few seconds and fetch the URL.
  console.log('⏳ Waiting 10s for Vercel to start deployment...');
  await new Promise(r => setTimeout(r, 10000));
  let url = await getPreviewUrl(branch);
  let attempts = 0;
  while (!url && attempts < 6) {
    console.log(`⏳ Waiting for deployment to become ready (attempt ${attempts+1}/6)...`);
    await new Promise(r => setTimeout(r, 10000));
    url = await getPreviewUrl(branch);
    attempts++;
  }
  if (url) {
    console.log(`✅ Preview URL: https://${url}`);
  } else {
    console.log('⚠️ Could not retrieve preview URL – check Vercel dashboard.');
  }
  await recordDeploy(branch, url);
}

if (require.main === module) {
  deployAndLog().catch(console.error);
}

module.exports = { deployAndLog, getPreviewUrl };
