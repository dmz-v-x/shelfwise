"""Tests that run WITHOUT MySQL or catalog-service.  Run:  pytest"""
import os
import time

os.environ["JWT_SECRET"] = "review-test-secret-that-is-long-enough-123"

import jwt  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import config  # noqa: E402
from app.main import app  # noqa: E402

config.JWT_SECRET = os.environ["JWT_SECRET"]
client = TestClient(app)


def make_token(secret=config.JWT_SECRET, issuer=config.JWT_ISSUER, expires_in=600):
    return jwt.encode(
        {"sub": "42", "name": "Ada", "email": "ada@example.com", "iss": issuer,
         "aud": config.JWT_AUDIENCE, "exp": int(time.time()) + expires_in},
        secret,
        algorithm="HS256",
    )


def test_health_ok_without_database():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_posting_a_review_requires_sign_in():
    res = client.post("/api/books/1/reviews", json={"rating": 5})
    assert res.status_code == 401
    assert "error" in res.json()


def test_forged_token_is_rejected():
    bad = make_token(secret="another-secret-that-is-also-long-enough-0000")
    res = client.post("/api/books/1/reviews", json={"rating": 5}, headers={"Authorization": f"Bearer {bad}"})
    assert res.status_code == 401


def test_expired_token_is_rejected():
    old = make_token(expires_in=-3600)
    res = client.post("/api/books/1/reviews", json={"rating": 5}, headers={"Authorization": f"Bearer {old}"})
    assert res.status_code == 401


def test_rating_must_be_1_to_5():
    headers = {"Authorization": f"Bearer {make_token()}"}
    for bad in (0, 6):
        res = client.post("/api/books/1/reviews", json={"rating": bad}, headers=headers)
        assert res.status_code == 400, bad
        assert "rating" in res.json()["error"]


def test_ratings_rejects_bad_ids():
    res = client.get("/api/ratings?bookIds=a,b")
    assert res.status_code == 400
