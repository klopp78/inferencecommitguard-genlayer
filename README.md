# InferenceCommitGuard

Commit-reveal admission and consensus-checked response-conformance receipts for GenLayer.

## Status

Verified Studio deployment: [0xAcDd02754723C994452EB91F971AC21e16086910](https://explorer-studio.genlayer.com/address/0xAcDd02754723C994452EB91F971AC21e16086910),
Studionet chain 61999, Normal Full Consensus. Deployment finalized successfully and the
complete Explorer source matches GitHub commit `09065d6a8b2c8a9f994f6e1ccf989c3f8859a6b1`
after CRLF/terminal-whitespace normalization. See `deployments/studionet.json` for proof
and the latest live workflow checkpoint. No production integration is claimed.
This is an Intelligent Contract building block, not a procurement, payment or staking app.

## Why this needs GenLayer

Hash commitments prove that a revealed response matches the earlier commitment, but cannot
establish whether its meaning satisfies a task. GenLayer validators independently evaluate
the complete revealed text against frozen instructions, context and ordered acceptance criteria.
The receipt binds that semantic judgment to the exact evidence bundle and its SHA-256 hash.

The semantic assessment is deliberately narrow: conformance to supplied materials, not proof
of external truth, authorship, inference execution, model identity or provider affiliation.
This project does not integrate with or claim endorsement by an inference marketplace.

## Lifecycle

1. `create_task`: freeze prompt, context, one to five criteria, two to four provider wallets,
   commit and reveal deadlines. The returned `ict_*` ID binds all configuration fields,
   the chain, this contract instance, creator and sequence. Use this returned ID, not a
   global latest-record lookup.
2. Each named provider computes a commitment **locally** and calls `commit_response` with
   only the digest. Commitments cannot be replaced. The submitting wallet must be named.
3. After the entire commit phase ends, each provider calls `reveal_response` with the exact
   original response and salt. The contract re-derives its commitment. One reveal per provider.
4. After the reveal deadline, anyone can call `assess_task`. Full responses are preserved
   without truncation, together with their salts, commitments and timestamps. A custom
   nondeterministic block constructs and independently reviews every consequential result.
5. Read the returned `icr_*` receipt and the task's `receipt_ids`. Providers are explicitly
   classified as conforming, nonconforming, inconclusive, not committed or not revealed.
6. Inconclusive assessments may be retried, preserving prior receipts, up to three accepted
   rounds. Any caller can close unresolved tasks after the assessment deadline (24 hours
   after reveal) or after three accepted inconclusive rounds. No assets are escrowed.

The commit window is 120 seconds to 24 hours; the reveal window is 120 seconds to 24 hours.
Choose windows comfortably longer than network finality and manual signing time. Even if
all providers commit early, revealing stays disabled until the original commit deadline.
Uncommitted or unrevealed providers cannot block assessment of other providers.

## Commitment Encoding

SHA-256 of UTF-8 JSON with sorted keys, compact separators and ASCII escaping:

```json
{"chain_id":61999,"contract":"0x...","domain":"inferencecommitguard.v1/response-commitment","provider":"0x...","response_sha256":"64 lowercase hex","salt":"64 lowercase hex","task_id":"ict_..."}
```

Addresses are lowercase. Use actual chain and contract values from `get_task(id).config`;
61999 above is illustrative, not a default. Response hashes cover the exact UTF-8 bytes,
including spaces and line endings. Do not normalize the text between commitment and reveal.

```sh
python scripts/commitment.py --chain-id CHAIN_ID --contract CONTRACT_ADDRESS \
  --task-id ict_TASK_HASH --provider PROVIDER_ADDRESS --response-file response.txt
```

The helper generates a random 32-byte salt when omitted and never calls a network service.
Keep its output locally in an ignored `private-commitments/` directory until reveal.
Never send the response or salt to a public RPC commitment-computation method. There is no
such view method in this contract. Do not publish real preimages in GitHub or CI logs early.

## Consensus Integrity

- Validators recompute the task, response and commitment bindings from their frozen local
  bundle, not from leader-supplied hashes.
- Every provider, response hash, outcome and criterion finding must match the derived schema.
- Positive findings require exact supporting response excerpts. Missing externally verifiable
  information is inconclusive; malformed inference fails rather than silently accepting it.
- Independent validators review all verdicts, excerpts and explanations. They may reject a
  well-formed but unsupported answer; string formatting alone is not the consensus rule.
- Receipt IDs bind the complete immutable round bundle, assessment and assessment time.
- Historical receipts remain unchanged; task IDs are discoverable with bounded pagination.

## Trust and Limitations

Wallet authentication proves who submitted, not which model generated a response. Providers
may collude or copy before commitment; commit-reveal does not prove independent generation.
High-entropy salts reduce dictionary attacks; the contract validates format, not entropy.
All reveals, salts, prompt and context become public. Never submit secrets or personal data.
Response bodies are accepted whole at 16..8000 UTF-8 bytes; oversized responses are rejected,
not truncated. Responses and context are untrusted model input. Instructions isolate that
data and validators independently review findings, but no prompt-injection immunity is claimed.
Assessments are probabilistic semantic judgments, not mathematically proven facts.

Malformed output or consensus disagreement may fail a transaction and incur test-network
fees. Failed attempts do not create receipts. An unresolved task can still be closed after
its deadline. Closing cannot return funds because this contract accepts or holds none.
Integration consumers must verify successful consensus finality and read back the specific
task/receipt on the expected chain and contract before relying on an assessment.

## Tests

```sh
python -m pip install -r requirements-test.txt
python -m pytest tests -q
```

Tests execute the submitted Python contract using official GenLayer Direct Mode. Model
answers are mocked, including disagreement and malformed results; they are not live-network
consensus or production semantic-accuracy evidence. The [public CI run](https://github.com/klopp78/inferencecommitguard-genlayer/actions/runs/46692215576)
passed all 43 tests. Live transaction evidence is recorded separately in `deployments/`.

Read-only reproduction of the synthetic Studio demonstration (no wallet or key needed):

```sh
npm ci --ignore-scripts
npm run verify-live
```

This checks finalized accepted execution, exact returned IDs, sending wallets and destination,
then independently recomputes the task, response, commitment, bundle and receipt hashes from
finalized state. It also verifies both phase timestamps, historical discovery and the intended
conforming/nonconforming distinction. It does not prove independent authorship or model origin.
