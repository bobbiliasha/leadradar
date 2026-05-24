from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=500)
    platforms: List[str] = Field(default_factory=lambda: ["reddit", "twitter", "hackernews", "indiehackers"])


class SearchResponse(BaseModel):
    search_id: str
    status: str


class StatusResponse(BaseModel):
    search_id: str
    status: str
    progress: int = Field(ge=0, le=100)
    leads_found: int


class LeadOut(BaseModel):
    id: str
    search_id: Optional[str] = None
    platform: str
    username: Optional[str] = None
    post_title: Optional[str] = None
    post_content: Optional[str] = None
    post_url: Optional[str] = None
    subreddit: Optional[str] = None
    posted_at: Optional[datetime | str] = None
    buying_intent_score: int = 0
    urgency_score: int = 0
    budget_signal_score: int = 0
    overall_score: int = 0
    intent_type: Optional[str] = None
    one_line_summary: Optional[str] = None
    budget_mentioned: Optional[str] = None
    dm_opener: Optional[str] = None


class LeadsResponse(BaseModel):
    leads: List[LeadOut]
    total: int
    platform_counts: Dict[str, int]


class SaveLeadRequest(BaseModel):
    lead_id: str
    status: str = "new"


class SavedLeadUpdate(BaseModel):
    status: str
    notes: Optional[str] = None


class SavedLeadOut(BaseModel):
    id: str
    lead_id: str
    user_id: str
    status: str
    notes: Optional[str] = None
    saved_at: Optional[datetime | str] = None
    lead: Optional[Dict[str, Any]] = None
