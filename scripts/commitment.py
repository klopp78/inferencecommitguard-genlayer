"""Local-only commitment helper. Keep salt and response private until the reveal phase."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import secrets

VERSION = "inferencecommitguard.v1"


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True)


def commitment(chain_id, contract, task_id, provider, response, salt):
    if type(chain_id) is not int or chain_id <= 0:
        raise ValueError("invalid chain ID")
    if any(not re.fullmatch(r"0x[0-9a-fA-F]{40}", v) or int(v[2:], 16) == 0 for v in (contract, provider)):
        raise ValueError("invalid address")
    if not re.fullmatch(r"ict_[0-9a-f]{64}", task_id) or not re.fullmatch(r"[0-9a-f]{64}", salt):
        raise ValueError("invalid task ID or 32-byte salt")
    body = response.encode("utf-8")
    if not response.strip() or not 16 <= len(body) <= 8000:
        raise ValueError("response must be 16..8000 UTF-8 bytes")
    response_hash = hashlib.sha256(body).hexdigest()
    preimage = {"domain": VERSION + "/response-commitment", "chain_id": chain_id,
                "contract": contract.lower(), "task_id": task_id, "provider": provider.lower(),
                "response_sha256": response_hash, "salt": salt}
    return {"response_sha256": response_hash, "salt": salt,
            "commitment": hashlib.sha256(canonical(preimage).encode()).hexdigest()}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--chain-id", type=int, required=True)
    p.add_argument("--contract", required=True)
    p.add_argument("--task-id", required=True)
    p.add_argument("--provider", required=True)
    p.add_argument("--response-file", type=Path, required=True)
    p.add_argument("--salt", help="64 lowercase hex; omit to generate 32 random bytes")
    a = p.parse_args()
    response = a.response_file.read_bytes().decode("utf-8")
    print(json.dumps(commitment(a.chain_id, a.contract, a.task_id, a.provider, response,
                               a.salt or secrets.token_hex(32)), indent=2))


if __name__ == "__main__":
    main()
