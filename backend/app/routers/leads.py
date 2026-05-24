from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.database import get_lead, get_leads
from app.models.schemas import LeadOut, LeadsResponse


router = APIRouter(tags=["leads"])


@router.get("/search/{search_id}/leads", response_model=LeadsResponse)
async def list_leads(
    search_id: str,
    platform: Optional[str] = None,
    min_score: int = Query(0, ge=0, le=100),
    intent_type: Optional[str] = None,
    sort_by: str = "score",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    date_range: str = "all",
):
    date_after = None
    now = datetime.now(timezone.utc)
    if date_range == "24h":
        date_after = (now - timedelta(days=1)).isoformat()
    elif date_range == "week":
        date_after = (now - timedelta(days=7)).isoformat()
    elif date_range == "month":
        date_after = (now - timedelta(days=30)).isoformat()
    rows = await get_leads(
        search_id,
        {
            "platform": platform,
            "min_score": min_score,
            "intent_type": intent_type,
            "sort_by": sort_by,
            "page": page,
            "page_size": page_size,
            "date_after": date_after,
        },
    )
    counts = Counter(row.get("platform") for row in rows)
    return LeadsResponse(leads=[LeadOut(**row) for row in rows], total=len(rows), platform_counts=dict(counts))


@router.get("/leads/{lead_id}", response_model=LeadOut)
async def single_lead(lead_id: str):
    row = await get_lead(lead_id)
    if not row:
        raise HTTPException(status_code=404, detail="Lead not found")
    return LeadOut(**row)
