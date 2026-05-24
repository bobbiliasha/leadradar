from __future__ import annotations

from typing import List

import httpx

from app.config import settings


BASE_URL = "https://api.twitter.com/2/tweets/search/recent"


async def search(expanded_queries, hashtags) -> List[dict]:
    if not settings.twitter_bearer_token:
        return []
    headers = {"Authorization": f"Bearer {settings.twitter_bearer_token}"}
    queries = list(expanded_queries or [])[:5] + [f"#{tag.lstrip('#')}" for tag in (hashtags or [])[:5]]
    results = []
    async with httpx.AsyncClient(timeout=20, headers=headers) as client:
        for query in queries[:8]:
            params = {
                "query": f"{query} -is:retweet lang:en",
                "max_results": 20,
                "tweet.fields": "created_at,author_id,text,public_metrics",
                "expansions": "author_id",
                "user.fields": "username",
            }
            try:
                response = await client.get(BASE_URL, params=params)
                if response.status_code == 429:
                    break
                response.raise_for_status()
                payload = response.json()
            except httpx.HTTPError:
                continue
            users = {user["id"]: user for user in payload.get("includes", {}).get("users", [])}
            for tweet in payload.get("data", []):
                user = users.get(tweet.get("author_id"), {})
                results.append(
                    {
                        "platform": "twitter",
                        "username": user.get("username") or tweet.get("author_id"),
                        "post_title": None,
                        "post_content": tweet.get("text", ""),
                        "post_url": f"https://twitter.com/i/web/status/{tweet['id']}",
                        "subreddit": None,
                        "posted_at": tweet.get("created_at"),
                    }
                )
    return results
