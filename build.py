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


def model_prices():
    prices = json.loads((ROOT / "data/model-prices.json").read_text(encoding="utf-8"))
    ids = [price["id"] for price in prices]
    if not ids or len(ids) != len(set(ids)) or "custom" in ids:
        raise ValueError("Expected a nonempty catalog with unique model tier IDs")
    for price in prices:
        unpublished = price.get("pricing_status") == "unpublished"
        for key in ("cached", "uncached", "output"):
            value = price[key]
            if unpublished:
                if value is not None:
                    raise ValueError(f"{price['id']}.{key}: unpublished prices must be null")
                continue
            if type(value) not in (int, float) or not isfinite(value) or value < 0:
                raise ValueError(f"{price['id']}.{key}: expected a nonnegative CNY price per million tokens")
        if not all(price["scope"].get(locale, "").strip() for locale in ("zh", "en")):
            raise ValueError(f"{price['id']}: missing bilingual pricing scope")
        if urlsplit(price["url"]).scheme != "https" or not urlsplit(price["url"]).hostname:
            raise ValueError(f"{price['id']}: expected an official pricing URL")
        date.fromisoformat(price["checked_on"])
    return prices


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
        "<!--__COST_HTML__-->": (src / "cost.html").read_text(encoding="utf-8"),
        "/*__CSS__*/": "\n".join((src / name).read_text(encoding="utf-8")
                                 for name in ("style.css", "cost.css")),
        "/*__I18N__*/": "\n".join((src / name).read_text(encoding="utf-8")
                                  for name in ("i18n.js", "cost-i18n.js")),
        "/*__JS__*/": "\n".join((src / name).read_text(encoding="utf-8")
                                for name in ("cost.js", "app.js")),
        "/*__PRICES__*/": json.dumps(model_prices(), ensure_ascii=False, allow_nan=False).replace("</", "<\\/"),
        "/*__DATA__*/": json.dumps(data, ensure_ascii=False, allow_nan=False).replace("</", "<\\/"),
    }
    for placeholder, content in replacements.items():
        html = html.replace(placeholder, content)
    (ROOT / "index.html").write_text(html, encoding="utf-8")
    print(f"Built index.html with {len(data['cards'])} accelerator models")


if __name__ == "__main__":
    build()
