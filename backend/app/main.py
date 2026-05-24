import logging

import redis
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import export, leads, saved, search


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("leadradar")

app = FastAPI(title="LeadRadar API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(search.router, prefix="/api")
app.include_router(leads.router, prefix="/api")
app.include_router(saved.router, prefix="/api")
app.include_router(export.router, prefix="/api")


@app.get("/")
async def health_check():
    return {"status": "ok", "service": "LeadRadar API"}


@app.on_event("startup")
async def startup_event():
    try:
        redis.Redis.from_url(settings.redis_url).ping()
        logger.info("LeadRadar API ready. Redis connection verified.")
    except Exception as exc:
        logger.warning("LeadRadar API started, but Redis is not reachable: %s", exc)
