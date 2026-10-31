import fs from 'node:fs';

const account = '733be18f175df47f892c0b8408884d04';
const project = process.argv[2];
const token = process.env.CLOUDFLARE_PAGES_TOKEN;

async function api(path, { method = 'GET', json, body } = {}) {
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(json ? { 'content-type': 'application/json' } : {}) },
    body: json ? JSON.stringify(json) : body,
    signal: AbortSignal.timeout(60000),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    const codes = (data.errors || []).map(error => error.code).join(',');
    throw new Error(`Cloudflare ${method} ${path}: HTTP ${response.status}, error codes ${codes}`);
  }
  return data.result;
}

try {
  if (project !== 'colonrun') throw new Error('Usage: node scripts/deploy_pages.mjs colonrun (only the existing colonrun project is allowed)');
  if (!token) throw new Error('CLOUDFLARE_PAGES_TOKEN is required.');
  const worker = fs.readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
  const path = `/pages/projects/${project}`;
  const current = await api(path);
  if (current.name !== project || current.production_branch !== 'main') throw new Error('Unexpected project or production branch. Deployment stopped.');
  console.log(JSON.stringify({ project: current.name, branch: current.production_branch, domain: current.subdomain }));
  if (!current.deployment_configs?.production?.ai_bindings?.AI) {
    await api(path, { method: 'PATCH', json: { deployment_configs: { production: { ai_bindings: { AI: {} } } } } });
  }
  const form = new FormData();
  form.append('manifest', '{}');
  form.append('branch', current.production_branch);
  form.append('_worker.js', new Blob([worker], { type: 'application/javascript+module' }), '_worker.js');
  const deployed = await api(`${path}/deployments`, { method: 'POST', body: form });
  console.log(JSON.stringify({ deployment: deployed.id, url: deployed.url, stage: deployed.latest_stage }));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
