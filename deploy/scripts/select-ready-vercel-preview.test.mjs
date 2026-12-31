import test from 'node:test';
import assert from 'node:assert/strict';
import { selectLatestPreview } from './select-ready-vercel-preview.mjs';

const deployment = (id, createdAt, state = 'READY', target = null, pr = '36', sha = 'abc123') => ({
  id, createdAt, state, target,
  meta: { githubPrId: pr, githubCommitSha: sha },
});

test('selects the newest READY Preview for the exact merged PR head', () => {
  const result = selectLatestPreview([
    deployment('older-ready', 10),
    deployment('production', 30, 'READY', 'production'),
    deployment('other-sha', 40, 'READY', null, '36', 'different'),
    deployment('newest-ready', 20),
  ], { prNumber: 36, headSha: 'abc123' });
  assert.deepEqual(result, { status: 'ready', deploymentId: 'newest-ready' });
});

test('waits rather than promoting an older READY Preview when a newer build is running', () => {
  const result = selectLatestPreview([
    deployment('older-ready', 10),
    deployment('newer-building', 20, 'BUILDING'),
  ], { prNumber: 36, headSha: 'abc123' });
  assert.deepEqual(result, { status: 'pending', state: 'BUILDING' });
});

test('fails when the newest matching Preview failed', () => {
  const result = selectLatestPreview([
    deployment('older-ready', 10),
    deployment('newer-error', 20, 'ERROR'),
  ], { prNumber: 36, headSha: 'abc123' });
  assert.deepEqual(result, { status: 'failed', state: 'ERROR', deploymentId: 'newer-error' });
});

test('returns pending when no matching Preview exists', () => {
  const result = selectLatestPreview([], { prNumber: 36, headSha: 'abc123' });
  assert.deepEqual(result, { status: 'pending' });
});
