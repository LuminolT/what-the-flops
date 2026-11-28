"""Validate field-level sources and build the self-contained calculator."""
import json
from datetime import date
from html import escape
from math import isfinite
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
TENSOR_METRICS = {"bf16", "fp16", "fp8", "fp4"}
METRICS = TENSOR_METRICS | {"mem", "bw", "link", "power"}


def validate_evidence(record, sources, as_of, location):
    evidence = record.get("evidence", {})
    if not isinstance(evidence, dict) or not evidence:
        raise ValueError(f"{location}: expected field-level evidence")
    for ref, locator in evidence.items():
        if ref not in sources:
            raise ValueError(f"{location}: unknown source {ref}")
        if not isinstance(locator, dict) or not all(
            isinstance(locator.get(lang), str) and locator[lang].strip() for lang in ("zh", "en")
        ):
            raise ValueError(f"{location}: expected Chinese and English evidence for {ref}")
    try:
        checked = date.fromisoformat(record.get("checked_on", ""))
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{location}: expected an ISO review date (YYYY-MM-DD)") from exc
    if checked > as_of:
        raise ValueError(f"{location}: review date is later than the snapshot")


def validate(data):
    sources = data["sources"]
    as_of = date.fromisoformat(data["as_of"])
    for source_id, source in sources.items():
        url = urlsplit(source["url"])
        if url.scheme not in {"http", "https"} or not url.hostname or not source["title"].strip():
            raise ValueError(f"{source_id}: provide a document title and a web URL")

    ids = set()
    for card in data["cards"]:
        if card["id"] in ids:
            raise ValueError(f"Duplicate card ID: {card['id']}")
        ids.add(card["id"])
        for metric, field in card["fields"].items():
            location = f"{card['id']}.{metric}"
            if metric not in METRICS:
                raise ValueError(f"{location}: unknown metric")
            if field is None:
                continue
            value = field["value"]
            if type(value) not in (int, float) or not isfinite(value) or value <= 0:
                raise ValueError(f"{location}: expected a finite positive number")
            if field["status"] not in {"official", "derived", "estimate"}:
                raise ValueError(f"{location}: unknown evidence status")
            if "density_unconfirmed" in field:
                flag = field["density_unconfirmed"]
                if type(flag) is not bool or (flag and (metric not in TENSOR_METRICS or field["status"] != "estimate")):
                    raise ValueError(f"{location}: density_unconfirmed must be a boolean and may only flag a tensor estimate")
            refs = field.get("sources", [])
            evidence = field.get("evidence", {})
            if not refs or len(refs) != len(set(refs)) or set(refs) != set(evidence):
                raise ValueError(f"{location}: each cited source needs a matching evidence entry")
            validate_evidence(field, sources, as_of, location)
        for metric, reason in card.get("withheld", {}).items():
            location = f"{card['id']}.{metric}"
            if metric not in METRICS or card["fields"].get(metric) is not None or not reason["note"].strip():
                raise ValueError(f"{location}: a withheld metric must have a reason and no numeric value")
            validate_evidence(reason, sources, as_of, location)


def build():
    data = json.loads((ROOT / "data/accelerators.json").read_text(encoding="utf-8"))
    validate(data)
    src = ROOT / "src"
    html = (src / "index.html").read_text(encoding="utf-8")
    replacements = {
        "{{VERSION}}": escape(data["version"]),
        "{{AS_OF}}": escape(data["as_of"]),
        "{{CARD_COUNT}}": str(len(data["cards"])),
        "{{METRIC_COUNT}}": f"{len(METRICS):02d}",
        "{{VENDOR_COUNT}}": f"{len({card['vendor'] for card in data['cards']}):02d}",
        "/*__CSS__*/": (src / "style.css").read_text(encoding="utf-8"),
        "/*__I18N__*/": (src / "i18n.js").read_text(encoding="utf-8"),
        "/*__JS__*/": (src / "app.js").read_text(encoding="utf-8"),
        "/*__DATA__*/": json.dumps(data, ensure_ascii=False, allow_nan=False).replace("</", "<\\/"),
    }
    for placeholder, content in replacements.items():
        html = html.replace(placeholder, content)
    (ROOT / "index.html").write_text(html, encoding="utf-8")
    print(f"Built index.html with {len(data['cards'])} accelerator models")


if __name__ == "__main__":
    build()
