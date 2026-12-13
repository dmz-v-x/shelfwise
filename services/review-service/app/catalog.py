"""Calls catalog-service, e.g. to check a book exists before reviewing it."""
import logging

import httpx
from fastapi import HTTPException

from . import config

log = logging.getLogger("catalog")

# Always use timeouts when calling another service.
_client = httpx.Client(base_url=config.CATALOG_URL, timeout=httpx.Timeout(5.0, connect=2.0))


def ensure_book_exists(book_id: int) -> None:
    try:
        res = _client.get(f"/api/books/{book_id}")
    except httpx.HTTPError as e:
        log.error("catalog-service unreachable: %s", e)
        raise HTTPException(status_code=503, detail="Catalog service is unavailable, please try again")
    if res.status_code == 404:
        raise HTTPException(status_code=404, detail="Book not found")
    if res.status_code != 200:
        log.error("catalog-service returned %s", res.status_code)
        raise HTTPException(status_code=502, detail="Catalog service error")
