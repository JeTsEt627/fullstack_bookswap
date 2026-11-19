"""Обновление существующей PostgreSQL без удаления данных: python -m app.migrate_auth."""
from sqlalchemy import text
from app.database import engine
from app.models import Base


def main():
    try:
        with engine.begin() as connection:
            # Новая БД сразу получает полную схему; старая — недостающие столбцы.
            Base.metadata.create_all(connection)
            connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)"))
            connection.execute(text("ALTER TABLE reservations ADD COLUMN IF NOT EXISTS comment TEXT NOT NULL DEFAULT ''"))
        print("Схема аутентификации готова. Существующие записи сохранены.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
