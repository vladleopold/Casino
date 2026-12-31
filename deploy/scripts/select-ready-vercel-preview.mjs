import { readFileSync } from 'node:fs';

export function selectLatestPreview(deployments, { prNumber, headSha }) {
  const matching = deployments
    .filter((deployment) =>
      deployment?.meta?.githubPrId === String(prNumber) &&
      deployment?.meta?.githubCommitSha === headSha &&
      deployment?.target == null
    )
    .sort((a, b) => Number(b.createdAt) - Number(a.createdAt));

  const latest = matching[0];
  if (!latest) return { status: 'pending' };
  if (latest.state === 'READY' && latest.id) {
    return { status: 'ready', deploymentId: latest.id };
  }
  if (['ERROR', 'CANCELED'].includes(latest.state)) {
    return { status: 'failed', state: latest.state, deploymentId: latest.id };
  }
  return { status: 'pending', state: latest.state };
}

if (process.argv[1]?.endsWith('select-ready-vercel-preview.mjs')) {
  const [prNumber, headSha] = process.argv.slice(2);
  const payload = JSON.parse(readFileSync(0, 'utf8'));
  const result = selectLatestPreview(payload.deployments ?? [], { prNumber, headSha });
  process.stdout.write(JSON.stringify(result) + '\n');
  if (result.status === 'failed') process.exitCode = 1;
}
