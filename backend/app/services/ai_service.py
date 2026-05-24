from __future__ import annotations

import json
import re
from typing import Any, Dict, List

import anthropic

from app.config import settings


client = anthropic.Anthropic(api_key=settings.anthropic_api_key) if settings.anthropic_api_key else None


def _extract_json(text: str) -> Any:
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"(\{.*\}|\[.*\])", text, re.DOTALL)
        if match:
            return json.loads(match.group(1))
        raise


def _fallback_expansion(query: str) -> dict:
    base = query.strip()
    templates = [
        base,
        f'"{base}"',
        f"need {base}",
        f"looking for {base}",
        f"recommend {base}",
        f"anyone know {base}",
        f"how much does {base} cost",
        f"best way to get {base}",
        f"help with {base}",
        f"urgent {base}",
        f"budget for {base}",
        f"frustrated with {base}",
        f"alternatives for {base}",
        f"who can build {base}",
        f"hiring someone for {base}",
    ]
    return {
        "expanded_queries": templates,
        "target_subreddits": ["Entrepreneur", "smallbusiness", "startups", "webdev", "forhire", "freelance", "marketing", "SaaS", "indiehackers", "AskMarketing"],
        "target_hn_tags": ["ask_hn", "show_hn"],
        "twitter_hashtags": ["startup", "smallbusiness", "buildinpublic", "webdesign", "marketing"],
        "intent_keywords": ["buy", "hire", "need", "looking for", "budget", "urgent"],
        "negative_keywords": ["selling", "offering", "I provide", "my service", "DM me"],
    }


def expand_query(query: str) -> dict:
    if client is None:
        return _fallback_expansion(query)
    system = """
You are a lead generation expert. Given a user's goal, generate search
queries to find people who implicitly or explicitly need that product/service.
Find people who:
- Are complaining about a problem your product solves
- Are asking for recommendations
- Are expressing frustration signaling need
- Are in early research phase (asking "how much does X cost")
- Mentioned budget or urgency
- Asking "anyone know a good X" or "recommend me a X"

Return ONLY valid JSON, no markdown:
{
  "expanded_queries": [],
  "target_subreddits": [],
  "target_hn_tags": [],
  "twitter_hashtags": [],
  "intent_keywords": ["buy","hire","need","looking for","budget","urgent"],
  "negative_keywords": ["selling","offering","I provide","my service","DM me"]
}
"""
    response = client.messages.create(
        model="claude-3-5-sonnet-20240620",
        max_tokens=1600,
        temperature=0.4,
        system=system,
        messages=[{"role": "user", "content": f"My goal: {query}"}],
    )
    text = "".join(block.text for block in response.content if hasattr(block, "text"))
    parsed = _extract_json(text)
    fallback = _fallback_expansion(query)
    return {**fallback, **parsed}


def _heuristic_score(lead: dict, original_query: str, index: int) -> dict:
    text = f"{lead.get('post_title') or ''} {lead.get('post_content') or ''}".lower()
    explicit_terms = ["need", "looking for", "hire", "recommend", "anyone know", "budget", "urgent", "help"]
    complaint_terms = ["frustrated", "hate", "broken", "stuck", "problem", "struggling"]
    research_terms = ["cost", "price", "worth", "best", "how do i", "how to"]
    buying = min(100, 25 + sum(term in text for term in explicit_terms) * 14 + sum(word in text for word in original_query.lower().split()[:5]) * 4)
    urgency = min(100, 20 + any(term in text for term in ["urgent", "asap", "quickly", "today", "this week"]) * 55 + any(term in text for term in complaint_terms) * 20)
    budget = min(100, 10 + any(term in text for term in ["budget", "$", "cost", "price", "paid", "pay"]) * 70)
    fit = min(100, 35 + sum(word in text for word in original_query.lower().split()[:8]) * 8)
    overall = round(buying * 0.4 + urgency * 0.2 + fit * 0.3 + budget * 0.1)
    if any(term in text for term in explicit_terms):
        intent_type = "explicit"
    elif any(term in text for term in complaint_terms):
        intent_type = "complaint"
    elif any(term in text for term in research_terms):
        intent_type = "research"
    else:
        intent_type = "implicit"
    return {
        "index": index,
        "buying_intent": buying,
        "urgency": urgency,
        "budget_signal": budget,
        "fit_score": fit,
        "overall_score": overall,
        "one_line_summary": "Potential buyer discussing a need related to your offer.",
        "budget_mentioned": None,
        "intent_type": intent_type,
    }


def score_leads_batch(leads: list, original_query: str) -> list:
    if not leads:
        return []
    if client is None:
        return [{**lead, **_heuristic_score(lead, original_query, i)} for i, lead in enumerate(leads)]
    scored: List[dict] = []
    system = """
You are a buying intent classifier. For each post/comment, return scores.
Return ONLY a valid JSON array with one object per input:
[{
  "index": 0,
  "buying_intent": 0-100,
  "urgency": 0-100,
  "budget_signal": 0-100,
  "fit_score": 0-100,
  "overall_score": 0-100,
  "one_line_summary": "what they need in plain English",
  "budget_mentioned": "string or null",
  "intent_type": "explicit|implicit|complaint|research|recommendation_request"
}]
Score 100 = definitely looking to hire/buy right now.
overall_score = (buying_intent*0.4 + urgency*0.2 + fit_score*0.3 + budget_signal*0.1)
"""
    for start in range(0, len(leads), 10):
        batch = leads[start : start + 10]
        payload = [{"index": i, "content": lead.get("post_content", "")[:500]} for i, lead in enumerate(batch)]
        try:
            response = client.messages.create(
                model="claude-3-5-sonnet-20240620",
                max_tokens=2400,
                temperature=0.1,
                system=system,
                messages=[{"role": "user", "content": f"Original goal: {original_query}\nPosts to score:\n{json.dumps(payload)}"}],
            )
            text = "".join(block.text for block in response.content if hasattr(block, "text"))
            scores = {int(item["index"]): item for item in _extract_json(text)}
        except Exception:
            scores = {i: _heuristic_score(lead, original_query, i) for i, lead in enumerate(batch)}
        for i, lead in enumerate(batch):
            scored.append({**lead, **scores.get(i, _heuristic_score(lead, original_query, i))})
    return scored


def generate_dm_openers(leads: list) -> list:
    system = """
Write a short, natural, non-salesy Reddit/Twitter DM opener.
Rules:
- Exactly 2-3 sentences
- Reference something specific they said
- Do NOT mention price or your services explicitly
- End with a genuine soft question
- Sound like a real human, not a marketing bot
- Return ONLY the message text, nothing else
"""
    updated = []
    for lead in leads:
        if int(lead.get("overall_score") or 0) <= 40:
            updated.append({**lead, "dm_opener": lead.get("dm_opener") or ""})
            continue
        if client is None:
            text = lead.get("post_content") or lead.get("post_title") or "your post"
            opener = f"I saw your post about {text[:80].strip()} and it sounded like you are trying to solve something pretty specific. What have you tried so far?"
            updated.append({**lead, "dm_opener": opener})
            continue
        try:
            response = client.messages.create(
                model="claude-3-5-sonnet-20240620",
                max_tokens=220,
                temperature=0.5,
                system=system,
                messages=[{"role": "user", "content": f"Their post: {lead.get('post_content', '')[:600]}\nPlatform: {lead.get('platform')}"}],
            )
            opener = "".join(block.text for block in response.content if hasattr(block, "text")).strip()
        except Exception:
            opener = "I saw your post and it sounds like you are weighing a few options. What would make this feel solved for you?"
        updated.append({**lead, "dm_opener": opener})
    return updated
