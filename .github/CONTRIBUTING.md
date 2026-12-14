# Contributing to ShelfWise

## Workflow (GitHub Flow)

1. Create a branch from `main`: `git switch -c feat/short-description`
2. Make small, focused commits.
3. Push the branch and open a pull request into `main`.
4. Fill in the pull request template. CODEOWNERS review is required.
5. After approval and passing checks, squash-merge and delete the branch.

`main` is protected: nobody pushes to it directly.

## Branch names

| Prefix   | Use for            |
| -------- | ------------------ |
| `feat/`  | New features       |
| `fix/`   | Bug fixes          |
| `docs/`  | Documentation only |
| `chore/` | Tooling and config |
| `ci/`    | Pipelines          |

## Commit messages (Conventional Commits)

`<type>: <short summary in the present tense>`

Examples:

- `feat: add genre filter to the store page`
- `fix: release stock when saving an order fails`
- `docs: explain how to run the e2e tests`

## Before opening a pull request

- The app runs locally (see `README.md`)
- Tests pass for the services you changed
- No `.env` files, passwords or tokens are committed
