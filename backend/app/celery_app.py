from __future__ import annotations

import asyncio
import logging
from typing import List

from celery import Celery

from app.config import settings
from app.database import insert_leads, update_search_status
from app.services import ai_service, aggregator_service, hackernews_service, indiehackers_service, reddit_service, twitter_service


logger = logging.getLogger(__name__)

celery_app = Celery("leadradar", broker=settings.redis_url, backend=settings.redis_url)
celery_app.conf.update(task_serializer="json", result_serializer="json", accept_content=["json"], timezone="UTC")


async def _run_platform_searches(expansion: dict, platforms: List[str]) -> list[list[dict]]:
    tasks = []
    if "reddit" in platforms:
        tasks.append(asyncio.to_thread(reddit_service.search, expansion.get("expanded_queries", []), expansion.get("target_subreddits", [])))
    if "twitter" in platforms:
        tasks.append(twitter_service.search(expansion.get("expanded_queries", []), expansion.get("twitter_hashtags", [])))
    if "hackernews" in platforms:
        tasks.append(hackernews_service.search(expansion.get("expanded_queries", []), expansion.get("target_hn_tags", [])))
    if "indiehackers" in platforms:
        tasks.append(indiehackers_service.search(expansion.get("expanded_queries", [])))
    if not tasks:
        return []
    return await asyncio.gather(*tasks, return_exceptions=False)


async def _process_search(search_id: str, query: str, platforms: list):
    await update_search_status(search_id, "processing", 0)
    expansion = await asyncio.to_thread(ai_service.expand_query, query)
    await update_search_status(search_id, "processing", 10, expanded_queries=expansion)
    all_results = await _run_platform_searches(expansion, platforms)
    await update_search_status(search_id, "processing", 60)
    merged = aggregator_service.merge_and_deduplicate(all_results)
    for lead in merged:
        lead["search_id"] = search_id
    await update_search_status(search_id, "processing", 70)
    scored = await asyncio.to_thread(ai_service.score_leads_batch, merged, query)
    await update_search_status(search_id, "processing", 90)
    final_leads = await asyncio.to_thread(ai_service.generate_dm_openers, scored)
    final_leads.sort(key=lambda item: item.get("overall_score") or 0, reverse=True)
    await insert_leads(final_leads)
    await update_search_status(search_id, "done", 100)


@celery_app.task(name="app.celery_app.process_search")
def process_search(search_id: str, query: str, platforms: list):
    try:
        asyncio.run(_process_search(search_id, query, platforms))
    except Exception:
        logger.exception("Search processing failed for %s", search_id)
        asyncio.run(update_search_status(search_id, "failed", 100))
        raise
