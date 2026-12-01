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

## Studio and Public CI

Public CI run `46692215576` passed for source commit
`09065d6a8b2c8a9f994f6e1ccf989c3f8859a6b1`.
Actual Studio deployment `0xd6bba30dbe27fa0c24083bfb09117525821bdfd427e47e3cebef9276e29be8aa`
finalized SUCCESS / Accepted. Explorer full source matches the pinned GitHub source
after CRLF/terminal-whitespace normalization. Finalized version readback passed.
See `deployments/studionet.json` for address, source and live-demo progress.

## Completed Live Workflow

Six write transactions completed FINALIZED / accepted / successful return: create task,
two named-provider commitments, two deadline-separated reveals and consensus assessment.
Assessment transaction:
`0x0829fe243078515ebf6ec0c05a491afd8ad351a44888344a3def7fcf42035948`.
Receipt:
`icr_99daeb22c690d91f8d83bdce749144337d7973263854c2e93b4cb42886548122`.

`npm run verify-live` passed against real Studionet using official genlayer-js 2.0.0.
It verifies finality/outcome/execution, transaction hash/sender/destination, exact returned
IDs, specific task and receipt readback, canonical SHA-256 commitments, complete response
hashes and phase times, result bindings, and paginated discovery. The stored outcomes are
nonconforming for the indefinite-retry response and conforming for the bounded-retry response.
Full public records are saved in `deployments/live-workflow.json` for independent reproduction.
Both wallets are controlled synthetic test actors, not independent external users.

## Not Yet Verified

- GenVM semantic lint against downloaded v0.4 runner artifacts.
- Any external consumer integration, payment, model provenance or inference marketplace.

Do not describe these missing checks as completed. Deployment and live evidence must be
recorded after publication/deployment authorization, before preparing the Portal evidence.
