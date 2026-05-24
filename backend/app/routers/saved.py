from fastapi import APIRouter, Depends

from app.database import delete_saved_lead, ensure_user, get_saved_leads, save_lead, update_saved_lead
from app.middleware.auth import get_current_user
from app.models.schemas import SaveLeadRequest, SavedLeadUpdate


router = APIRouter(prefix="/saved", tags=["saved"])


@router.post("")
async def create_saved_lead(payload: SaveLeadRequest, user: dict = Depends(get_current_user)):
    await ensure_user(user["sub"], user.get("email"), user.get("user_metadata", {}).get("full_name"))
    return await save_lead(user["sub"], payload.lead_id, payload.status)


@router.put("/{saved_id}")
async def update_saved(saved_id: str, payload: SavedLeadUpdate, user: dict = Depends(get_current_user)):
    return await update_saved_lead(saved_id, user["sub"], payload.status, payload.notes)


@router.get("")
async def list_saved(user: dict = Depends(get_current_user)):
    await ensure_user(user["sub"], user.get("email"), user.get("user_metadata", {}).get("full_name"))
    return await get_saved_leads(user["sub"])


@router.delete("/{saved_id}")
async def delete_saved(saved_id: str, user: dict = Depends(get_current_user)):
    await delete_saved_lead(saved_id, user["sub"])
    return {"success": True}
