# Project 01 — ShelfWise Application (foundation)

ShelfWise is an online bookstore built from four small services in four languages.
**It's the provided foundation, not a resume project:** you don't need to be a Java,
.NET or Python developer. Every project from 02 onward is DevOps work *on* this app:
version control, servers, containers, pipelines, Kubernetes, cloud, monitoring.

What you need to be able to do with it: **run it, configure it, read its logs, and
know what each piece talks to.** This README covers all four.

## Architecture

```
                          ┌──────────────────────────────────────────────┐
 Browser ── frontend ────►│ catalog-service   Node.js     :8081  catalog_db│◄─┐ reserve/release stock
 (HTML/CSS/JS)  :8080     │ user-service      .NET 8      :8082  user_db   │  │ (X-Internal-Token)
                          │ order-service     Java 17     :8083  order_db  │──┘
                          │ review-service    Python      :8084  review_db │──► catalog: "does book exist?"
                          └──────────────────────────────────────────────┘
                                         all four ──► MySQL 8 (one database each)
```

| Service | Language / framework | What it does |
|---|---|---|
| `frontend/` | HTML, CSS, vanilla JS | Store, book page, cart, checkout, order history, sign-in |
| `services/catalog-service` | Node.js 20+ · Express | Books, search, genres, **stock** |
| `services/user-service` | .NET 8 · ASP.NET Core minimal API | Sign-up, login, issues **JWT** login tokens |
| `services/order-service` | Java 17 · Spring Boot 4 | Checkout, order history |
| `services/review-service` | Python 3.11+ · FastAPI | Reviews, star ratings, recommendations |

### How the pieces cooperate

- **Login:** user-service checks the password (stored as a bcrypt hash) and returns a signed
  **JWT**. The browser sends it as `Authorization: Bearer <token>`. Order and review services
  hold the same `JWT_SECRET`, so they verify the token themselves, without calling user-service.
- **Checkout** (order-service) is a mini **saga** across two services:
  1. ask catalog-service to reserve stock for every line (all or nothing, prices come from the catalog)
  2. save the order in `order_db`
  3. if step 2 fails, tell catalog-service to release the stock again (a *compensating action*)
- **Internal calls** (`/api/internal/*` on catalog) need a shared `X-Internal-Token`, so the browser can't reserve stock.
- **Graceful degradation:** if review-service is down, the store still works, just without stars.

## Run it locally (Windows)

### 0. Install once

You have MySQL 8, Node, Java 17 and Python already. Add the .NET 8 SDK:

```powershell
winget install Microsoft.DotNet.SDK.8
```

### 1. Create the databases

From this folder (`01-shelfwise-app`), run each script as MySQL root. You'll be asked for your root password each time.

```powershell
Get-Content database\01-schemas-and-users.sql | mysql -u root -p
```

```powershell
Get-Content database\02-tables.sql | mysql -u root -p
```

```powershell
Get-Content database\03-seed-catalog.sql | mysql -u root -p
```

Starting over: run `database\00-reset.sql` first (deletes all ShelfWise data), then 01–03.
**If you ran these scripts before this version**, do a reset: `books` gained a `cover_image`
column and `reviews` gained a `user_name` column.

The seed loads **50 public-domain classics by 28 authors** in 7 genres. The store shows
**10 per page**, as two full rows of 5 (2 columns on phones), so the 50 books fill exactly 5 pages.
To just refresh the catalog, re-run `03-seed-catalog.sql` on its own. It empties and reloads
the books, so existing orders and reviews still point at the same book ids (1–13 haven't changed).

### 2. Start the four services: one terminal each

In each service folder, first copy the example settings: `Copy-Item .env.example .env`.
The defaults already match each other and the database scripts.

| Terminal | Folder | First time | Start |
|---|---|---|---|
| 1 | `services\catalog-service` | `npm install` | `npm run dev` |
| 2 | `services\user-service` | – | `dotnet run --project src\UserService` |
| 3 | `services\order-service` | – | `.\mvnw.cmd spring-boot:run` |
| 4 | `services\review-service` | `python -m venv .venv` then `.venv\Scripts\pip install -r requirements-dev.txt` | `.venv\Scripts\python -m uvicorn app.main:app --port 8084 --reload` |

First runs are slow: `mvnw` downloads Maven and Java libraries, and `dotnet` downloads NuGet packages.

Check them all are healthy (each should print `{"status":"ready"}`):

```powershell
8081..8084 | ForEach-Object { "$_ " + (Invoke-WebRequest "http://localhost:$_/ready" -UseBasicParsing).Content }
```

### 3. Start the frontend: a fifth terminal

```powershell
cd frontend; python -m http.server 8080
```

Open http://localhost:8080, create an account, add books to the cart, check out, leave a review.

> Five terminals is annoying. Fixing exactly that is the point of **Project 06 (Docker Compose)**:
> one command starts the whole stack.

## Run the tests

### Unit tests: one service at a time, no database needed

None of these need MySQL or the other services, so a CI pipeline (Project 10) can run them anywhere.

| Service | Command (from the service folder) | Tests |
|---|---|---|
| catalog | `npm test` | 6 |
| user | `dotnet test` | 11 |
| order | `.\mvnw.cmd test` | 9 |
| review | `.venv\Scripts\python -m pytest` | 6 |

### End-to-end test: the whole running system

With all four services and the frontend running, from this folder:

```powershell
node --test "tests/e2e/*.test.mjs"
```

27 checks across every service, from the outside, the way a user's browser would use them:
health, search and filters, every cover image served, sign-up and login, checkout reducing stock,
all-or-nothing orders, users not seeing each other's orders, reviews and recommendations, CORS,
and the shared login token working across services. It signs up fresh users each run, so it's
safe to run repeatedly. Point it at another environment with `FRONTEND_URL`, `CATALOG_URL`,
`USER_URL`, `ORDER_URL` and `REVIEW_URL`: in Project 10 this becomes the "smoke test after deploy" stage.

## Book covers

Each book shows a **real published-edition cover** (`frontend/images/covers/<slug>.jpg`),
downloaded from the [Open Library Covers API](https://openlibrary.org/dev/docs/api/covers).
The Open Library cover ID used for each book is recorded in `tools/openlibrary-cover-ids.json`,
so you can see (and re-fetch) exactly where each image came from:
`https://covers.openlibrary.org/b/id/<id>-L.jpg`.

> **Copyright note:** the books are public domain, but these edition covers are artwork
> owned by their publishers or artists. They are used here only to illustrate a
> non-commercial demo store. Cover images courtesy of Open Library (openlibrary.org).

Every book also has **original generated art** (`<slug>.svg`, drawn by
`tools/generate_covers.py`) that is used automatically as a fallback. The page tries, in order:

1. the real cover, e.g. `dracula.jpg` (the file name stored in the `cover_image` column)
2. the generated art with the same name, e.g. `dracula.svg`
3. a coloured tile with the title

To add a book's cover: save it as `frontend/images/covers/<slug>.jpg`, put that file name in
the book's `cover_image` column, and (optionally) add the book to `BOOKS` in
`tools/generate_covers.py` and run it to get fallback art.

- The database stores only the **file name**; the frontend adds the folder from `IMAGES_BASE` in
  `frontend/js/config.js`. Moving images to S3 + a CDN later (Projects 07, 21) is a one-line change.
- Covers have slightly different shapes; CSS crops them all to 2:3 (`object-fit: cover`).
- Images load lazily (only when scrolled into view).

## Configuration (environment variables)

Every service reads the same style of settings. `.env` files are for local development only; real
environment variables always win (that's how Docker and Kubernetes will configure them).

| Variable | Used by | Meaning |
|---|---|---|
| `PORT` | all | Port to listen on |
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` | all | MySQL connection (each service has its own user + database) |
| `CORS_ORIGIN` | all | The frontend's address, allowed to call the API from the browser |
| `JWT_SECRET` | user, order, review | Signs/verifies login tokens. **Must be identical** in all three, ≥ 32 characters |
| `INTERNAL_API_TOKEN` | catalog, order | Shared secret for catalog's internal stock API. **Must match** |
| `CATALOG_URL` | order, review | Where catalog-service is |
| `DB_SSL` | catalog | `false` only if your MySQL has TLS switched off (see below) |

All passwords and secrets in the `.env.example` files are **dev-only**. Later projects move
them into proper secret stores (Ansible Vault, pipeline secrets, HashiCorp Vault).

## API reference

Every service has `GET /health` (process alive, no DB) and `GET /ready` (DB reachable, else 503),
and every error looks like `{"error": "message"}`.

**catalog-service :8081**

| Method | Path | Notes |
|---|---|---|
| GET | `/api/books` | `search`, `genre`, `ids=1,2,3`, `page`, `limit` (≤ 50). Each book includes `coverImage` |
| GET | `/api/books/:id` | 400 bad id, 404 missing |
| GET | `/api/genres` | |
| POST | `/api/internal/stock/reserve` | `{items:[{bookId,quantity}]}`, needs `X-Internal-Token`. 409 not enough stock |
| POST | `/api/internal/stock/release` | same body, gives stock back |

**user-service :8082**

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register` | `{email, password (8–72 chars), fullName}` → `{token, user}`; 409 email taken |
| POST | `/api/auth/login` | `{email, password}` → `{token, user}`; 401 on bad credentials |
| GET | `/api/users/me` | needs token |

**order-service :8083** (all need a token)

| Method | Path | Notes |
|---|---|---|
| POST | `/api/orders` | `{items:[{bookId, quantity 1–10}]}` → 201 order; 409 out of stock |
| GET | `/api/orders` | your orders, newest first |
| GET | `/api/orders/:id` | 404 if it isn't yours |

**review-service :8084** (interactive docs at http://localhost:8084/docs)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/books/:id/reviews` | reviews + average + count |
| POST | `/api/books/:id/reviews` | needs token. `{rating 1–5, comment?}`; 409 if you already reviewed it |
| GET | `/api/ratings?bookIds=1,2` | average per book |
| GET | `/api/recommendations?bookId=3&limit=4` | "readers who liked this also liked…" |

## DevOps habits already built in

| Habit | Pays off in |
|---|---|
| Config only from env vars, same names in every language | Docker (06), K8s ConfigMaps/Secrets (12) |
| `/health` vs `/ready` on every service | K8s liveness/readiness probes (12), monitoring (16) |
| Graceful shutdown on SIGTERM | Zero-downtime deploys (12, 14) |
| One log line per request | Log collection with Loki (16) |
| Unit tests that need no database + a configurable end-to-end suite | CI pipelines and post-deploy smoke tests (10) |
| Images referenced by file name + one base URL | S3/CDN for static assets (07, 21) |
| Pinned dependency versions, no known vulnerabilities at time of writing | DevSecOps scanning (11) |
| Least-privilege DB user per service | Vault dynamic credentials (17) |
| Timeouts on every service-to-service call | Resilience, service mesh (17) |
| Parameterized SQL; frontend never injects HTML from data | Security scans (11) |

## Lessons the build already taught (worth knowing for interviews)

- **MySQL 8 + Node:** MySQL 8's default login plugin (`caching_sha2_password`) needs a TLS connection the
  first time a user logs in. The Java/.NET/Python drivers use TLS automatically; Node's `mysql2` doesn't,
  so the catalog turns it on (`src/db.js`). The symptom was a service that passed every test but
  couldn't log in to a fresh database.
- **Time zones:** the order service once showed order times hours off, because the JVM and MySQL were in
  different time zones. All services now read and write UTC, and the browser converts to local time.
  On a laptop everything shares one zone and the bug hides; in containers and the cloud it shows up.

## Where to look when something breaks

| Symptom | Likely cause |
|---|---|
| `/ready` says `database unreachable` | MySQL not running, wrong `DB_*` values, or scripts 01–02 not run |
| Store shows "Can't reach the catalog service" | catalog-service not running on 8081 |
| Login works but checkout says "session is invalid" | `JWT_SECRET` differs between user-service and order-service |
| Checkout says "Catalog service error" / 502 | `INTERNAL_API_TOKEN` differs between order-service and catalog |
| Browser console shows a CORS error | `CORS_ORIGIN` doesn't match the frontend address exactly |
| Stars missing on the store | review-service is down (the store keeps working, by design) |
| Generated art or coloured tiles instead of real covers | `cover_image` still ends in `.svg` or is empty (re-run 03-seed), or the `.jpg` isn't in `frontend/images/covers/` |
| CSS/JS changes don't show up | The browser cached the old file: hard-refresh with Ctrl+F5 |
