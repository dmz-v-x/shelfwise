# Changelog

All notable changes to ShelfWise are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] - 2026-12-14

### Added

- Catalog service (Node.js, Express): books, authors, genres, search and paging,
  internal stock reserve/release API protected by a service token
- User service (.NET 8): registration, login, JWT tokens (HS256)
- Order service (Java 17, Spring Boot): cart checkout with a stock-reservation saga
  and compensating release on failure
- Review service (Python, FastAPI): star ratings and reviews per book
- Frontend (HTML, CSS, JavaScript): store with 50 books on 5 pages, book details,
  cart, orders, login
- MySQL: one database and one least-privilege user per service, seed data
  for 50 public-domain classics by 28 authors
- Health (`/health`) and readiness (`/ready`) endpoints on every service
- Unit tests per service and an end-to-end test suite (27 checks)
- Repository standards: pull request and issue templates, CODEOWNERS,
  contributing guide, MIT license, protected `main` branch

[Unreleased]: https://github.com/dmz-v-x/shelfwise/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/dmz-v-x/shelfwise/releases/tag/v1.0.0
