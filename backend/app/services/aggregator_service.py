from __future__ import annotations

from typing import Iterable, List


NEGATIVE_KEYWORDS = ["selling", "offering", "i provide", "dm me for", "my service", "hire me", "available for work"]


def merge_and_deduplicate(all_results: List[List[dict]]) -> List[dict]:
    seen = set()
    merged: List[dict] = []
    for group in all_results:
        for lead in group or []:
            url = (lead.get("post_url") or "").strip()
            username = (lead.get("username") or "").strip()
            content = f"{lead.get('post_title') or ''} {lead.get('post_content') or ''}".lower()
            if not url or url in seen:
                continue
            if not username or username.lower() in {"[deleted]", "deleted", "none", "unknown"}:
                continue
            if any(keyword in content for keyword in NEGATIVE_KEYWORDS):
                continue
            seen.add(url)
            merged.append(lead)
    return merged
