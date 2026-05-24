from __future__ import annotations

from datetime import datetime, timezone
from typing import List

import praw
from prawcore.exceptions import PrawcoreException

from app.config import settings


def _reddit_client():
    if not settings.reddit_client_id or not settings.reddit_client_secret:
        return None
    return praw.Reddit(
        client_id=settings.reddit_client_id,
        client_secret=settings.reddit_client_secret,
        user_agent=settings.reddit_user_agent,
    )


def _iso(ts: float) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()


def search(expanded_queries, target_subreddits) -> List[dict]:
    reddit = _reddit_client()
    if reddit is None:
        return []
    results = []
    seen = set()
    intent_keywords = ["need", "looking for", "hire", "recommend", "budget", "urgent", "help", "anyone know"]
    try:
        for subreddit_name in (target_subreddits or ["all"])[:15]:
            subreddit = reddit.subreddit(subreddit_name)
            for query in (expanded_queries or [])[:5]:
                for submission in subreddit.search(query, sort="new", time_filter="month", limit=15):
                    url = f"https://reddit.com{submission.permalink}"
                    if url not in seen:
                        seen.add(url)
                        results.append(
                            {
                                "platform": "reddit",
                                "username": str(submission.author) if submission.author else None,
                                "post_title": submission.title,
                                "post_content": submission.selftext or submission.title,
                                "post_url": url,
                                "subreddit": str(submission.subreddit),
                                "posted_at": _iso(submission.created_utc),
                            }
                        )
                    submission.comments.replace_more(limit=0)
                    for comment in submission.comments[:10]:
                        body = getattr(comment, "body", "")
                        if any(keyword in body.lower() for keyword in intent_keywords):
                            comment_url = f"https://reddit.com{comment.permalink}"
                            if comment_url in seen:
                                continue
                            seen.add(comment_url)
                            results.append(
                                {
                                    "platform": "reddit",
                                    "username": str(comment.author) if comment.author else None,
                                    "post_title": submission.title,
                                    "post_content": body,
                                    "post_url": comment_url,
                                    "subreddit": str(submission.subreddit),
                                    "posted_at": _iso(comment.created_utc),
                                }
                            )
    except PrawcoreException:
        return results
    except Exception:
        return results
    return results
