from __future__ import annotations

from html.parser import HTMLParser
from urllib.parse import quote_plus, urljoin

import httpx


class IndieHackersParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self._current_href = None
        self._capture = False
        self._text = []

    def handle_starttag(self, tag, attrs):
        attrs_dict = dict(attrs)
        href = attrs_dict.get("href", "")
        if tag == "a" and ("/post/" in href or "/product/" in href or "/people/" in href):
            self._current_href = href
            self._capture = True
            self._text = []

    def handle_data(self, data):
        if self._capture:
            clean = data.strip()
            if clean:
                self._text.append(clean)

    def handle_endtag(self, tag):
        if tag == "a" and self._capture:
            text = " ".join(self._text).strip()
            if text and self._current_href:
                self.links.append((text, self._current_href))
            self._current_href = None
            self._capture = False
            self._text = []


async def search(expanded_queries) -> list[dict]:
    headers = {
        "User-Agent": "Mozilla/5.0 LeadRadar/1.0",
        "Accept": "text/html,application/xhtml+xml",
    }
    results = []
    seen = set()
    async with httpx.AsyncClient(timeout=20, headers=headers, follow_redirects=True) as client:
        for query in (expanded_queries or [])[:3]:
            try:
                response = await client.get(f"https://www.indiehackers.com/search?q={quote_plus(query)}")
                response.raise_for_status()
            except httpx.HTTPError:
                continue
            parser = IndieHackersParser()
            parser.feed(response.text)
            for text, href in parser.links[:20]:
                url = urljoin("https://www.indiehackers.com", href)
                if url in seen:
                    continue
                seen.add(url)
                parts = text.split()
                username = "indiehackers"
                if parts and parts[0].startswith("@"):
                    username = parts[0].lstrip("@")
                results.append(
                    {
                        "platform": "indiehackers",
                        "username": username,
                        "post_title": text[:140],
                        "post_content": text,
                        "post_url": url,
                        "subreddit": "IndieHackers",
                        "posted_at": None,
                    }
                )
    return results
