from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import List

import httpx


BASE_URL = "https://hn.algolia.com/api/v1"


def _map_hit(hit: dict) -> dict:
    object_id = hit.get("objectID")
    return {
        "platform": "hackernews",
        "username": hit.get("author"),
        "post_title": hit.get("title") or hit.get("story_title"),
        "post_content": hit.get("story_text") or hit.get("comment_text") or hit.get("title") or "",
        "post_url": hit.get("url") or f"https://news.ycombinator.com/item?id={object_id}",
        "subreddit": "HN",
        "posted_at": hit.get("created_at"),
    }


def _hn_tag_filter(tags: list[str] | None) -> str:
    tag_list = [t for t in (tags or ["ask_hn", "show_hn"]) if t]
    if not tag_list:
        return "ask_hn"
    if len(tag_list) == 1:
        return tag_list[0]
    return f"({','.join(tag_list)})"


async def search(expanded_queries, tags) -> List[dict]:
    since = int((datetime.now(timezone.utc) - timedelta(days=30)).timestamp())
    tag_filter = _hn_tag_filter(tags)
    results = []
    seen = set()
    async with httpx.AsyncClient(timeout=20) as client:
        for query in (expanded_queries or [])[:8]:
            for endpoint in ("search", "search_by_date"):
                params = {"query": query, "tags": tag_filter, "numericFilters": f"created_at_i>{since}"}
                try:
                    response = await client.get(f"{BASE_URL}/{endpoint}", params=params)
                    response.raise_for_status()
                    hits = response.json().get("hits", [])
                except httpx.HTTPError:
                    continue
                for hit in hits[:20]:
                    lead = _map_hit(hit)
                    if lead["post_url"] in seen:
                        continue
                    seen.add(lead["post_url"])
                    results.append(lead)
    return results
