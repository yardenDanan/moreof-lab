"""Discovery only. Never fetch or execute linked content."""

import json
import re
from urllib.parse import urlencode
from urllib.request import urlopen

QUERY = 'TITLE_ABS:"YouTube" AND TITLE_ABS:"recommendations" AND (TITLE_ABS:"audit" OR TITLE_ABS:"experiment" OR TITLE_ABS:"algorithm")'


def shortlist(data):
    found = {}
    for item in data["resultList"]["result"][:100]:
        title = " ".join(str(item.get("title", "")).split())[:240]
        doi = str(item.get("doi", "")).lower()
        if not re.fullmatch(r"10\.\d{4,9}/[a-z0-9._-]{1,160}", doi):
            continue
        if doi in {"10.1093/pnasnexus/pgae518", "10.21203/rs.3.rs-3349905/v1"}:
            continue
        t = title.lower()
        if "youtube" not in t or not ("algorithm" in t or "recommend" in t):
            continue
        score = sum(
            word in t
            for word in ("causal", "impact", "audit", "experiment", "counterfactual")
        )
        found[doi] = (score, title)
    ranked = sorted(found, key=lambda k: (-found[k][0], k))
    return [{"doi": k, "title": found[k][1]} for k in ranked[:5]]


def fetch():
    url = "https://www.ebi.ac.uk/europepmc/webservices/rest/search?"
    with urlopen(
        url + urlencode({"query": QUERY, "format": "json", "pageSize": 100}), timeout=15
    ) as response:
        return json.loads(response.read(2_000_000))
