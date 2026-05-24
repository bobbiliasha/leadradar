import csv
import io

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from app.database import get_leads


router = APIRouter(prefix="/export", tags=["export"])


@router.get("/{search_id}")
async def export_csv(search_id: str):
    rows = await get_leads(search_id, {"page": 1, "page_size": 100, "sort_by": "score"})
    buffer = io.StringIO()
    writer = csv.DictWriter(
        buffer,
        fieldnames=[
            "platform",
            "username",
            "post_url",
            "one_line_summary",
            "overall_score",
            "buying_intent_score",
            "urgency_score",
            "budget_mentioned",
            "intent_type",
            "posted_at",
            "dm_opener",
        ],
    )
    writer.writeheader()
    for row in rows:
        writer.writerow({key: row.get(key, "") for key in writer.fieldnames})
    buffer.seek(0)
    headers = {"Content-Disposition": f'attachment; filename="leadradar_export_{search_id[:8]}.csv"'}
    return StreamingResponse(iter([buffer.getvalue()]), media_type="text/csv", headers=headers)
