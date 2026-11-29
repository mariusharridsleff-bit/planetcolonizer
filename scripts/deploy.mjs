// Build, QA and deploy Planetcolonizer to the VPS. Runs on Marius's laptop (Windows) or any
// machine with ssh, scp and tar. Only ever writes inside /opt/planetcolonizer on the server.
//   npm run deploy                 full QA + deploy
//   SKIP_QA=1 npm run deploy       deploy the current dist/ without re-running QA
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const HOST = process.env.DEPLOY_HOST ?? 'hostinger-vps'; // alias from ~/.ssh/config
const REMOTE = '/opt/planetcolonizer';
const run = (cmd) => execSync(cmd, { stdio: 'inherit' });

process.chdir(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

if (!process.env.SKIP_QA) {
  run('npm run check');
  run('npm test');
  run('npm run build');
}
if (!existsSync('dist/index.html')) throw new Error('dist/ is missing, run npm run build');

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
const sha = execSync('git rev-parse --short HEAD').toString().trim();
const release = `${stamp}-${sha}`;
console.log(`Deploying release ${release} to ${HOST}:${REMOTE}`);

run(`ssh ${HOST} "mkdir -p ${REMOTE}/releases/${release} ${REMOTE}/site"`);
run(`scp -q deploy/docker-compose.yml deploy/nginx.conf ${HOST}:${REMOTE}/`);
run(`tar -C dist -cf - . | ssh ${HOST} "tar -C ${REMOTE}/releases/${release} -xf -"`);

const remoteScript = [
  'set -euo pipefail',
  `rsync -a --delete ${REMOTE}/releases/${release}/ ${REMOTE}/site/`,
  `echo ${release} > ${REMOTE}/site/release.txt`,
  `cd ${REMOTE} && docker compose up -d --remove-orphans`,
  // Keep the five newest releases for rollback.
  `ls -1dt ${REMOTE}/releases/*/ | tail -n +6 | xargs -r rm -rf`,
  'sleep 2',
  "code=$(curl -sk -o /dev/null -w '%{http_code}' --resolve planetcolonizer.com:443:127.0.0.1 https://planetcolonizer.com/)",
  'echo "Smoke test via Traefik: HTTP $code"',
  '[ "$code" = "200" ]',
].join('\n');
execSync(`ssh ${HOST} bash -s`, { input: remoteScript, stdio: ['pipe', 'inherit', 'inherit'] });

console.log(`Done: ${release} is live on https://planetcolonizer.com`);
