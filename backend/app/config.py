from functools import lru_cache
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    supabase_url: str = Field("", alias="SUPABASE_URL")
    supabase_anon_key: str = Field("", alias="SUPABASE_ANON_KEY")
    supabase_service_role_key: str = Field("", alias="SUPABASE_SERVICE_ROLE_KEY")
    supabase_jwt_secret: str = Field("", alias="SUPABASE_JWT_SECRET")
    anthropic_api_key: str = Field("", alias="ANTHROPIC_API_KEY")
    reddit_client_id: str = Field("", alias="REDDIT_CLIENT_ID")
    reddit_client_secret: str = Field("", alias="REDDIT_CLIENT_SECRET")
    reddit_user_agent: str = Field("LeadRadar/1.0", alias="REDDIT_USER_AGENT")
    twitter_bearer_token: str = Field("", alias="TWITTER_BEARER_TOKEN")
    redis_url: str = Field("redis://localhost:6379/0", alias="REDIS_URL")
    frontend_url: str = Field("http://localhost:3000", alias="FRONTEND_URL")

    model_config = SettingsConfigDict(env_file=("../.env", ".env"), extra="ignore", populate_by_name=True)

    @property
    def cors_origins(self) -> List[str]:
        origins = {self.frontend_url, "http://localhost:3000", "http://127.0.0.1:3000"}
        return [origin for origin in origins if origin]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

