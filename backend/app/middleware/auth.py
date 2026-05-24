from typing import Optional

from fastapi import Header, HTTPException
from jose import JWTError, jwt

from app.config import settings


def verify_jwt(token: str) -> dict:
    if not settings.supabase_jwt_secret:
        raise HTTPException(status_code=500, detail="SUPABASE_JWT_SECRET is not configured")
    try:
        payload = jwt.decode(
            token,
            settings.supabase_jwt_secret,
            algorithms=["HS256"],
            options={"verify_aud": False},
        )
    except JWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc
    if not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Token is missing user id")
    return payload


async def get_current_user(authorization: str = Header(...)) -> dict:
    prefix = "Bearer "
    if not authorization.startswith(prefix):
        raise HTTPException(status_code=401, detail="Authorization header must be Bearer token")
    return verify_jwt(authorization[len(prefix) :].strip())


async def get_optional_user(authorization: Optional[str] = Header(None)) -> Optional[dict]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        return verify_jwt(authorization[len("Bearer ") :].strip())
    except HTTPException:
        return None
