"""ShelfWise review-service: reviews, ratings and recommendations.

Run locally:  uvicorn app.main:app --port 8084 --reload
API docs:     http://localhost:8084/docs  (FastAPI generates them for free)
"""
import logging
import time
from datetime import timezone

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from mysql.connector import IntegrityError, errorcode
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import catalog, config, db
from .auth import AuthUser, current_user

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s - %(message)s", datefmt="%H:%M:%S")
log = logging.getLogger("review-service")

app = FastAPI(title="ShelfWise review-service", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[config.CORS_ORIGIN],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# ---------- Cross-cutting: logging and a consistent error shape ----------

@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    ms = int((time.perf_counter() - start) * 1000)
    log.info("%s %s %s %sms", request.method, request.url.path, response.status_code, ms)
    return response


# Every ShelfWise service answers errors as {"error": "..."}; FastAPI's
# default is {"detail": ...}, so we convert. (Starlette's class also covers
# FastAPI's own 404 "no such route" and 405 errors.)
@app.exception_handler(StarletteHTTPException)
async def http_error(request: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content={"error": exc.detail})


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    first = exc.errors()[0]
    field = ".".join(str(p) for p in first["loc"] if p not in ("body", "query", "path"))
    return JSONResponse(status_code=400, content={"error": f"{field}: {first['msg']}" if field else first["msg"]})


@app.exception_handler(Exception)
async def unexpected_error(request: Request, exc: Exception):
    log.exception("Unhandled error")
    return JSONResponse(status_code=500, content={"error": "Internal server error"})


# ---------- Health ----------

@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/ready")
def ready():
    if db.ping():
        return {"status": "ready"}
    return JSONResponse(status_code=503, content={"status": "not ready", "reason": "database unreachable"})


# ---------- Reviews ----------

class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=2000)


def _review_out(row):
    return {
        "id": row["id"],
        "bookId": row["book_id"],
        "userName": row["user_name"],
        "rating": row["rating"],
        "comment": row["comment"],
        "createdAt": row["created_at"].replace(tzinfo=timezone.utc).isoformat(),  # e.g. ...T07:13:01+00:00
    }


def _summary(book_id: int):
    [row] = db.query("SELECT AVG(rating) AS avg_rating, COUNT(*) AS n FROM reviews WHERE book_id = %s", (book_id,))
    avg = round(float(row["avg_rating"]), 1) if row["avg_rating"] is not None else None
    return avg, row["n"]


@app.get("/api/books/{book_id}/reviews")
def list_reviews(book_id: int):
    rows = db.query(
        "SELECT id, book_id, user_name, rating, comment, created_at FROM reviews WHERE book_id = %s ORDER BY created_at DESC, id DESC",
        (book_id,),
    )
    avg, count = _summary(book_id)
    return {"bookId": book_id, "averageRating": avg, "reviewCount": count, "reviews": [_review_out(r) for r in rows]}


@app.post("/api/books/{book_id}/reviews", status_code=201)
def create_review(book_id: int, body: ReviewIn, user: AuthUser = Depends(current_user)):
    catalog.ensure_book_exists(book_id)
    comment = body.comment.strip() if body.comment else None
    try:
        review_id = db.execute(
            "INSERT INTO reviews (book_id, user_id, user_name, rating, comment) VALUES (%s, %s, %s, %s, %s)",
            (book_id, user.id, user.name, body.rating, comment),
        )
    except IntegrityError as e:
        if e.errno == errorcode.ER_DUP_ENTRY:
            raise HTTPException(status_code=409, detail="You have already reviewed this book")
        raise
    [row] = db.query("SELECT id, book_id, user_name, rating, comment, created_at FROM reviews WHERE id = %s", (review_id,))
    return _review_out(row)


# ---------- Ratings & recommendations ----------

def _parse_ids(raw: str) -> list[int]:
    try:
        ids = [int(x) for x in raw.split(",") if x.strip()]
    except ValueError:
        raise HTTPException(status_code=400, detail="bookIds must be a comma-separated list of numbers")
    ids = [i for i in ids if i > 0][:50]
    if not ids:
        raise HTTPException(status_code=400, detail="bookIds must contain at least one id")
    return ids


@app.get("/api/ratings")
def ratings(bookIds: str = Query(..., description="Comma-separated book ids, e.g. 1,2,3")):
    """Average rating per book, for showing stars on the store page."""
    ids = _parse_ids(bookIds)
    placeholders = ",".join(["%s"] * len(ids))
    rows = db.query(
        f"SELECT book_id, AVG(rating) AS avg_rating, COUNT(*) AS n FROM reviews WHERE book_id IN ({placeholders}) GROUP BY book_id",
        tuple(ids),
    )
    return {str(r["book_id"]): {"averageRating": round(float(r["avg_rating"]), 1), "reviewCount": r["n"]} for r in rows}


@app.get("/api/recommendations")
def recommendations(bookId: int | None = Query(default=None, gt=0), limit: int = Query(default=4, ge=1, le=12)):
    """"Readers who liked this also liked...": books rated 4+ by people who
    rated `bookId` 4+. Topped up with the best-rated books overall."""
    picks: list[dict] = []
    if bookId:
        picks = db.query(
            """
            SELECT r2.book_id, COUNT(*) AS fans, AVG(r2.rating) AS avg_rating
              FROM reviews r1
              JOIN reviews r2 ON r2.user_id = r1.user_id AND r2.book_id <> r1.book_id
             WHERE r1.book_id = %s AND r1.rating >= 4 AND r2.rating >= 4
             GROUP BY r2.book_id
             ORDER BY fans DESC, avg_rating DESC
             LIMIT %s
            """,
            (bookId, limit),
        )
    if len(picks) < limit:
        exclude = [bookId or 0] + [p["book_id"] for p in picks]
        placeholders = ",".join(["%s"] * len(exclude))
        picks += db.query(
            f"""
            SELECT book_id, COUNT(*) AS fans, AVG(rating) AS avg_rating
              FROM reviews
             WHERE book_id NOT IN ({placeholders})
             GROUP BY book_id
            HAVING AVG(rating) >= 4
             ORDER BY avg_rating DESC, fans DESC
             LIMIT %s
            """,
            (*exclude, limit - len(picks)),
        )
    return [{"bookId": p["book_id"], "averageRating": round(float(p["avg_rating"]), 1)} for p in picks]
