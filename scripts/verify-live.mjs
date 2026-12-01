// Read-only official SDK verification; no wallet, secret, signing or write endpoint.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createClient, abi } from 'genlayer-js';
import { studionet } from 'genlayer-js/chains';
import { TransactionHashVariant } from 'genlayer-js/types';
import { getAddress } from 'viem';

const sort = x => Array.isArray(x) ? x.map(sort) : x && typeof x === 'object'
  ? Object.fromEntries(Object.keys(x).sort().map(k => [k, sort(x[k])])) : x;
const canonical = x => JSON.stringify(sort(x)).replace(/[\u007f-\uffff]/g,
  c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const sha = s => createHash('sha256').update(s, 'utf8').digest('hex');
const deployment = JSON.parse(await readFile(new URL('../deployments/studionet.json', import.meta.url)));
const steps = JSON.parse(await readFile(new URL('../deployments/transactions.json', import.meta.url)));
assert.equal(studionet.id, deployment.chain_id);
const client = createClient({ chain: studionet });
const read = (functionName, args = []) => client.readContract({address: getAddress(deployment.contract),
  functionName, args, transactionHashVariant: TransactionHashVariant.LATEST_FINAL});
assert.equal(await read('get_version'), 'inferencecommitguard.v1');
const task = JSON.parse(await read('get_task', [deployment.demo_task]));
assert.equal(task.id, deployment.demo_task);
assert.equal(task.id, 'ict_' + sha(canonical(task.config)));
assert.equal(task.config.contract, deployment.contract.toLowerCase());
assert.equal(task.config.chain_id, deployment.chain_id);
assert.equal(task.state, 'assessed');
assert.equal(Object.keys(task.commits).length, 2);
assert.equal(Object.keys(task.reveals).length, 2);
assert.equal(task.receipt_ids.length, 1);
const receipt = JSON.parse(await read('get_receipt', [task.receipt_id]));
const {id, ...body} = receipt;
assert.equal(id, task.receipt_id);
assert.equal(id, 'icr_' + sha(canonical(body)));
assert.equal(receipt.task_id, task.id);
for (const key of ['config', 'commits', 'reveals']) assert.deepEqual(receipt.bundle[key], task[key]);
assert.equal(receipt.bundle.task_id, task.id);
assert.equal(receipt.assessment.bundle_hash, sha(canonical(receipt.bundle)));
assert(receipt.assessed_at >= task.config.reveal_deadline);
assert(receipt.assessed_at < task.config.assessment_deadline);
for (const provider of task.config.providers) {
  const r = task.reveals[provider], c = task.commits[provider];
  assert(c.committed_at < task.config.commit_deadline);
  assert(r.revealed_at >= task.config.commit_deadline && r.revealed_at < task.config.reveal_deadline);
  assert.equal(r.response_sha256, sha(r.body));
  assert.equal(r.commitment, c.commitment);
  assert.equal(r.commitment, sha(canonical({domain: task.config.schema + '/response-commitment',
    chain_id: task.config.chain_id, contract: task.config.contract, task_id: task.id,
    provider, response_sha256: r.response_sha256, salt: r.salt})));
  const row = receipt.assessment.results.find(x => x.provider === provider);
  assert(row);
  assert.equal(row.response_sha256, r.response_sha256);
  assert.equal(row.criteria.length, task.config.criteria.length);
  for (const item of row.criteria) {
    assert(['meets','does_not_meet','inconclusive'].includes(item.verdict));
    if (item.quote) assert(r.body.includes(item.quote));
    if (item.verdict === 'meets') assert(item.quote.length >= 6);
  }
  const outcome = row.criteria.some(x => x.verdict === 'does_not_meet') ? 'nonconforming'
    : row.criteria.some(x => x.verdict === 'inconclusive') ? 'inconclusive' : 'conforming';
  assert.equal(row.outcome, outcome);
}
assert.deepEqual(receipt.assessment.results.map(x => x.provider), task.config.providers);
assert.deepEqual(receipt.assessment.results.map(x => x.outcome), ['nonconforming', 'conforming']);
assert(JSON.parse(await read('list_tasks', [0, 50])).includes(task.id));
const verified = [];
for (const step of steps) {
  const tx = await client.waitForTransactionReceipt({hash: step.hash, waitUntil: 'finalized',
    fullTransaction: true, retries: 3, interval: 2000});
  assert.equal(tx.statusName, 'FINALIZED');
  assert.equal(tx.lifecycle?.state, 'finalized');
  assert.equal(tx.lifecycle?.outcome, 'accepted');
  assert.equal(tx.txExecutionResultName, 'FINISHED_WITH_RETURN');
  assert.equal((tx.hash || tx.txId).toLowerCase(), step.hash.toLowerCase());
  assert.equal((tx.to_address || tx.recipient).toLowerCase(), task.config.contract);
  assert.equal((tx.from_address || tx.sender).toLowerCase(), step.sender);
  let leaders = tx.consensus_data.leader_receipt.filter(r => r.mode === 'leader');
  if (tx.last_leader) leaders = leaders.filter(r => r.node_config.address.toLowerCase() === tx.last_leader.toLowerCase());
  assert.equal(leaders.length, 1);
  const leader = leaders[0];
  assert.equal(leader.execution_result, 'SUCCESS');
  let payload;
  if (leader.result?.status === 'return') payload = Uint8Array.from(leader.result.payload.raw);
  else {
    const encoded = Buffer.from(leader.result, 'base64');
    assert.equal(encoded[0], 0);
    payload = encoded.subarray(1);
  }
  const actual = abi.calldata.decode(payload);
  let expected;
  if (step.method === 'create_task') expected = task.id;
  else if (step.method === 'commit_response') expected = 'icc_' + sha(canonical({task_id: task.id,
    provider: step.sender, ...task.commits[step.sender]}));
  else if (step.method === 'reveal_response') expected = 'icv_' + sha(canonical({task_id: task.id,
    provider: step.sender, ...task.reveals[step.sender]}));
  else if (step.method === 'assess_task') expected = receipt.id;
  else throw Error('Unexpected demo method');
  assert.equal(actual, expected);
  verified.push({...step, return_value: actual, status: 'FINALIZED', outcome: 'accepted'});
  console.log(`${step.method}: finalized successful execution and exact return verified`);
}
assert.equal(verified.length, 6);
await writeFile(new URL('../deployments/live-workflow.json', import.meta.url),
  JSON.stringify({network: 'Studionet', chain_id: deployment.chain_id, contract: deployment.contract,
    checked_at: new Date().toISOString(), synthetic_test: true, transactions: verified, task, receipt}, null, 2) + '\n');
console.log(JSON.stringify({task: task.id, receipt: receipt.id, outcomes: receipt.assessment.results.map(x => x.outcome)}));
