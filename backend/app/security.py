"""Пароли Argon2id, короткий JWT и отзываемая серверная сессия."""
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import secrets
from typing import Annotated

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import RefreshSession, User

password_hasher = PasswordHasher()
# Одинаковая дорогостоящая проверка для неизвестной почты и неверного пароля.
_dummy_hash = password_hasher.hash(secrets.token_urlsafe(32))
bearer = HTTPBearer(auto_error=False)


def unauthorized():
    return HTTPException(401, "Войдите в аккаунт заново.", headers={"WWW-Authenticate": "Bearer"})


def verify_password(password: str, stored: str | None) -> bool:
    try:
        valid = password_hasher.verify(stored or _dummy_hash, password)
        return valid and stored is not None
    except (VerificationError, InvalidHashError):
        return False


def token_hash(token: str) -> str:
    return sha256(token.encode()).hexdigest()


def new_session(user_id: int):
    token = secrets.token_urlsafe(48)
    session = RefreshSession(
        id=secrets.token_hex(32), user_id=user_id, token_hash=token_hash(token),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_days),
        revoked=False,
    )
    return session, token


def access_token(session: RefreshSession) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode({
        "sub": str(session.user_id), "sid": session.id, "type": "access",
        "iat": now, "exp": now + timedelta(minutes=settings.access_token_minutes),
        "iss": "bookswap", "aud": "bookswap-api",
    }, settings.jwt_secret.get_secret_value(), algorithm="HS256")


def session_active(session: RefreshSession | None) -> bool:
    if session is None or session.revoked:
        return False
    # SQLite в автономных тестах возвращает datetime без часового пояса.
    expiry = session.expires_at
    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)
    return expiry > datetime.now(timezone.utc)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if credentials is None:
        raise unauthorized()
    try:
        payload = jwt.decode(
            credentials.credentials, settings.jwt_secret.get_secret_value(),
            algorithms=["HS256"], issuer="bookswap", audience="bookswap-api",
            options={"require": ["sub", "sid", "type", "iat", "exp", "iss", "aud"]},
        )
        if payload["type"] != "access":
            raise unauthorized()
        user_id = int(payload["sub"])
        session = db.get(RefreshSession, payload["sid"])
        if not session_active(session) or session.user_id != user_id:
            raise unauthorized()
        user = db.get(User, user_id)
        if user is None:
            raise unauthorized()
        return user
    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise unauthorized()


CurrentUser = Annotated[User, Depends(get_current_user)]
