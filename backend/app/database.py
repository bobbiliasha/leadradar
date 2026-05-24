from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import uuid4

from supabase import Client, create_client

from app.config import settings


_MEMORY_SEARCHES: Dict[str, dict] = {}
_MEMORY_LEADS: Dict[str, dict] = {}
_MEMORY_SAVED: Dict[str, dict] = {}
_SUPABASE_HEALTHY = True


def _make_client() -> Optional[Client]:
    if not settings.supabase_url or not settings.supabase_service_role_key:
        return None
    try:
        return create_client(settings.supabase_url, settings.supabase_service_role_key)
    except Exception:
        return None


supabase = _make_client()


def _mark_supabase_unhealthy(exc: Exception) -> None:
    global _SUPABASE_HEALTHY
    _SUPABASE_HEALTHY = False
    print(f"Supabase unavailable, using local memory store: {exc}")


def _client() -> Optional[Client]:
    if not _SUPABASE_HEALTHY:
        return None
    return supabase


def _normalize_lead(lead: dict) -> dict:
    row = dict(lead)
    row.setdefault("id", str(uuid4()))
    row.setdefault("created_at", datetime.now(timezone.utc).isoformat())
    row["buying_intent_score"] = int(row.pop("buying_intent", row.get("buying_intent_score", 0)) or 0)
    row["urgency_score"] = int(row.pop("urgency", row.get("urgency_score", 0)) or 0)
    row["budget_signal_score"] = int(row.pop("budget_signal", row.get("budget_signal_score", 0)) or 0)
    row["overall_score"] = int(row.get("overall_score") or 0)
    return row


async def create_search_row(search_id: str, query: str, platforms: list[str]) -> dict:
    row = {
        "id": search_id,
        "original_query": query,
        "platforms": platforms,
        "status": "pending",
        "progress": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    client = _client()
    if client is not None:
        try:
            result = client.table("searches").insert(row).execute()
            return (result.data or [row])[0]
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    _MEMORY_SEARCHES[search_id] = row
    return row


async def ensure_user(user_id: str, email: str | None = None, full_name: str | None = None) -> dict:
    row = {"id": user_id, "email": email or f"{user_id}@leadradar.local", "full_name": full_name}
    client = _client()
    if client is not None:
        try:
            result = client.table("users").upsert(row, on_conflict="id").execute()
            return (result.data or [row])[0]
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    return row


async def get_search(search_id: str) -> Optional[dict]:
    client = _client()
    if client is not None:
        try:
            result = client.table("searches").select("*").eq("id", search_id).single().execute()
            return result.data
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    return _MEMORY_SEARCHES.get(search_id)


async def update_search_status(
    search_id: str,
    status: str,
    progress: int,
    expanded_queries: Optional[dict] = None,
) -> Optional[dict]:
    payload: Dict[str, Any] = {"status": status, "progress": max(0, min(progress, 100))}
    if expanded_queries is not None:
        payload["expanded_queries"] = expanded_queries
    client = _client()
    if client is not None:
        try:
            result = client.table("searches").update(payload).eq("id", search_id).execute()
            return (result.data or [None])[0]
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    row = _MEMORY_SEARCHES.setdefault(search_id, {"id": search_id, "original_query": "", "platforms": []})
    row.update(payload)
    return row


async def insert_leads(leads: List[dict]) -> List[dict]:
    if not leads:
        return []
    rows = [_normalize_lead(lead) for lead in leads]
    client = _client()
    if client is not None:
        try:
            result = client.table("leads").upsert(rows, on_conflict="post_url").execute()
            return result.data or rows
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    for row in rows:
        existing_id = None
        for lead_id, existing in _MEMORY_LEADS.items():
            if existing.get("post_url") == row.get("post_url"):
                existing_id = lead_id
                break
        if existing_id:
            row["id"] = existing_id
        _MEMORY_LEADS[row["id"]] = row
    return rows


async def count_leads(search_id: str) -> int:
    client = _client()
    if client is not None:
        try:
            result = client.table("leads").select("id", count="exact").eq("search_id", search_id).execute()
            return result.count or 0
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    return len([lead for lead in _MEMORY_LEADS.values() if lead.get("search_id") == search_id])


async def get_lead(lead_id: str) -> Optional[dict]:
    client = _client()
    if client is not None:
        try:
            result = client.table("leads").select("*").eq("id", lead_id).single().execute()
            return result.data
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    return _MEMORY_LEADS.get(lead_id)


async def get_leads(search_id: str, filters: Optional[dict] = None) -> List[dict]:
    filters = filters or {}
    client = _client()
    if client is not None:
        try:
            query = client.table("leads").select("*").eq("search_id", search_id)
            platform = filters.get("platform")
            platforms = filters.get("platforms")
            if platform:
                query = query.eq("platform", platform)
            elif platforms:
                query = query.in_("platform", platforms)
            min_score = filters.get("min_score")
            if min_score is not None:
                query = query.gte("overall_score", int(min_score))
            intent_type = filters.get("intent_type")
            if intent_type:
                if isinstance(intent_type, list):
                    query = query.in_("intent_type", intent_type)
                else:
                    query = query.eq("intent_type", intent_type)
            date_after = filters.get("date_after")
            if date_after:
                query = query.gte("posted_at", date_after)
            sort_by = filters.get("sort_by", "score")
            sort_map = {
                "score": ("overall_score", True),
                "recency": ("posted_at", True),
                "urgency": ("urgency_score", True),
                "budget": ("budget_signal_score", True),
            }
            column, desc = sort_map.get(sort_by, sort_map["score"])
            page = max(int(filters.get("page", 1)), 1)
            page_size = max(min(int(filters.get("page_size", 20)), 100), 1)
            start = (page - 1) * page_size
            result = query.order(column, desc=desc).range(start, start + page_size - 1).execute()
            return result.data or []
        except Exception as exc:
            _mark_supabase_unhealthy(exc)

    rows = [lead for lead in _MEMORY_LEADS.values() if lead.get("search_id") == search_id]
    if filters.get("platform"):
        rows = [lead for lead in rows if lead.get("platform") == filters["platform"]]
    if filters.get("min_score") is not None:
        rows = [lead for lead in rows if int(lead.get("overall_score") or 0) >= int(filters["min_score"])]
    if filters.get("intent_type"):
        rows = [lead for lead in rows if lead.get("intent_type") == filters["intent_type"]]
    sort_by = filters.get("sort_by", "score")
    sort_key = {
        "score": "overall_score",
        "urgency": "urgency_score",
        "budget": "budget_signal_score",
        "recency": "posted_at",
    }.get(sort_by, "overall_score")
    rows.sort(key=lambda lead: lead.get(sort_key) or 0, reverse=True)
    page = max(int(filters.get("page", 1)), 1)
    page_size = max(min(int(filters.get("page_size", 20)), 100), 1)
    start = (page - 1) * page_size
    return rows[start : start + page_size]


async def save_lead(user_id: str, lead_id: str, status: str = "new") -> dict:
    payload = {"id": str(uuid4()), "user_id": user_id, "lead_id": lead_id, "status": status}
    client = _client()
    if client is not None:
        try:
            result = client.table("saved_leads").upsert(payload, on_conflict="lead_id,user_id").execute()
            return (result.data or [payload])[0]
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    for saved_id, row in _MEMORY_SAVED.items():
        if row.get("lead_id") == lead_id and row.get("user_id") == user_id:
            row.update(payload)
            row["id"] = saved_id
            return row
    _MEMORY_SAVED[payload["id"]] = payload
    return payload


async def get_saved_leads(user_id: str) -> Dict[str, List[dict]]:
    grouped = {key: [] for key in ["new", "contacted", "interested", "negotiating", "closed", "ignored"]}
    client = _client()
    if client is not None:
        try:
            result = (
                client.table("saved_leads")
                .select("*, lead:leads(*)")
                .eq("user_id", user_id)
                .order("saved_at", desc=True)
                .execute()
            )
            for row in result.data or []:
                grouped.setdefault(row.get("status", "new"), []).append(row)
            return grouped
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    for row in _MEMORY_SAVED.values():
        if row.get("user_id") == user_id:
            enriched = dict(row)
            enriched["lead"] = _MEMORY_LEADS.get(row.get("lead_id"))
            grouped.setdefault(row.get("status", "new"), []).append(enriched)
    return grouped


async def update_saved_lead(saved_id: str, user_id: str, status: str, notes: str | None = None) -> dict:
    payload: Dict[str, Any] = {"status": status}
    if notes is not None:
        payload["notes"] = notes
    client = _client()
    if client is not None:
        try:
            result = client.table("saved_leads").update(payload).eq("id", saved_id).eq("user_id", user_id).execute()
            return (result.data or [payload])[0]
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    row = _MEMORY_SAVED.setdefault(saved_id, {"id": saved_id, "user_id": user_id})
    row.update(payload)
    return row


async def delete_saved_lead(saved_id: str, user_id: str) -> None:
    client = _client()
    if client is not None:
        try:
            client.table("saved_leads").delete().eq("id", saved_id).eq("user_id", user_id).execute()
            return
        except Exception as exc:
            _mark_supabase_unhealthy(exc)
    _MEMORY_SAVED.pop(saved_id, None)
