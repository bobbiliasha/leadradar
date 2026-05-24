from uuid import uuid4
import logging

from fastapi import APIRouter, BackgroundTasks, HTTPException

from app.celery_app import _process_search
from app.database import count_leads, create_search_row, get_search
from app.models.schemas import SearchRequest, SearchResponse, StatusResponse


router = APIRouter(prefix="/search", tags=["search"])
logger = logging.getLogger(__name__)


@router.post("", response_model=SearchResponse)
async def create_search(payload: SearchRequest, background_tasks: BackgroundTasks):
    search_id = str(uuid4())
    await create_search_row(search_id, payload.query, payload.platforms)
    background_tasks.add_task(_process_search, search_id, payload.query, payload.platforms)
    return SearchResponse(search_id=search_id, status="pending")


@router.get("/{search_id}/status", response_model=StatusResponse)
async def search_status(search_id: str):
    row = await get_search(search_id)
    if not row:
        raise HTTPException(status_code=404, detail="Search not found")
    return StatusResponse(
        search_id=search_id,
        status=row.get("status", "pending"),
        progress=row.get("progress", 0),
        leads_found=await count_leads(search_id),
    )
