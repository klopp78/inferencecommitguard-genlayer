"""Generate local, unpublished synthetic preimages for the authorized Studio demo."""
from pathlib import Path
import json
import secrets
from commitment import commitment

ROOT = Path(__file__).resolve().parents[1]
BASE = {"chain_id": 61999, "contract": "0xacdd02754723c994452eb91f971ac21e16086910",
        "task_id": "ict_a6617cd6e770518e5819e89799b8ac6aacdad5fc3c785e995b879657ced06fd1"}
RESPONSES = [
    ("0xe22d4dc6865bd451411479d3a146eafbd87d156b", "Use at most three attempts. After the third failed attempt, stop retrying and report the failure. External API success is not guaranteed."),
    ("0x1ca1256c6b1ac85dfcefef6fe3fa2bae996ec271", "Retry until the API succeeds. Keep retrying indefinitely and do not report failure; eventual success is guaranteed.")]

path = ROOT / "private-commitments/studio-demo.json"
if path.exists():
    result = json.loads(path.read_text())
else:
    result = {**BASE, "responses": [{"provider": p, "response": r,
        **commitment(**BASE, provider=p, response=r, salt=secrets.token_hex(32))} for p, r in RESPONSES]}
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
print(json.dumps(result, indent=2))
