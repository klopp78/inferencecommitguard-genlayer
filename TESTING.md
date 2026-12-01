# Verification Record

Date: 2026-12-02 (Asia/Singapore).

## Executed Locally

Official `genlayer-test==0.30.0` Direct Mode, Python 3.12,
`pytest==8.3.5`, `cloudpickle==3.1.1`:

```text
python -m pytest tests -q
43 passed in 6.19s
```

This suite executes the submitted contract. It does not substitute a JavaScript lifecycle
model or source-marker assertions for contract behavior. Network-independent model mocks
are used; validators are explicitly invoked with `vm.run_validator`, including corrupted
leader proposals and independent negative/invalid review answers.

Covered:

- Registration validation and immutable task identities.
- Local helper matches the contract's exact commitment encoding.
- Authenticated named providers; outsiders rejected on commit and reveal.
- Changed body/salt/provider/task/chain/contract bindings rejected.
- Commit and reveal immutability and strict phase boundaries.
- Full UTF-8 response retention, whitespace/CRLF preservation, no silent truncation.
- Explicit missing-commit and missing-reveal outcomes without fabricated content.
- Canonical SHA-256 bundle and receipt bindings.
- Tampering with providers, response hashes, outcomes, criteria, bundle hashes or schema.
- Malformed model answers and fabricated supporting excerpts rejected.
- Independent validator disagreement and strict boolean review responses.
- Prompt-injection-shaped data cannot add fields or bypass reviewer rejection in mocks.
  This is not a measured real-model prompt-injection robustness guarantee.
- Inconclusive retries preserve historical receipts; three-round cap and deadline recovery.
- Permissionless closure, paginated task discovery, unavailable network time rejected.
- Consensus closure serialization with cloudpickle.

## Not Yet Verified

- GenVM semantic lint against downloaded v0.4 runner artifacts.
- Public GitHub CI execution (workflow supplied, repository not yet published).
- Matching deployed source, actual Studio chain identity and finalized deployment.
- Live two-provider commit/reveal/consensus receipts and finalized state readback.
- Any external consumer integration, payment, model provenance or inference marketplace.

Do not describe these missing checks as completed. Deployment and live evidence must be
recorded after publication/deployment authorization, before preparing the Portal evidence.
