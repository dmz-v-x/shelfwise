"""Checks the login token (JWT) issued by user-service, using the shared secret."""
from dataclasses import dataclass

import jwt
from fastapi import Header, HTTPException

from . import config


@dataclass
class AuthUser:
    id: int
    name: str
    email: str


def current_user(authorization: str | None = Header(default=None)) -> AuthUser:
    """FastAPI "dependency": add `user: AuthUser = Depends(current_user)` to an
    endpoint and it only runs for signed-in users."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Please sign in first")
    if len(config.JWT_SECRET.encode()) < 32:
        raise HTTPException(status_code=500, detail="Server is missing JWT_SECRET")
    try:
        claims = jwt.decode(
            authorization[7:],
            config.JWT_SECRET,
            algorithms=["HS256"],  # never let the token choose its own algorithm
            audience=config.JWT_AUDIENCE,
            issuer=config.JWT_ISSUER,
            leeway=30,
        )
        return AuthUser(id=int(claims["sub"]), name=claims.get("name", "Reader"), email=claims.get("email", ""))
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(status_code=401, detail="Your session is invalid or has expired. Please sign in again")
