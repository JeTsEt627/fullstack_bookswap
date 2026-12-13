"""Обновление существующей PostgreSQL без удаления данных: python -m app.migrate_auth."""
from sqlalchemy import text
from app.database import engine
from app.models import Base


def main():
    try:
        with engine.begin() as connection:
            Base.metadata.create_all(connection)
            connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)"))
            connection.execute(text("ALTER TABLE reservations ADD COLUMN IF NOT EXISTS comment TEXT NOT NULL DEFAULT ''"))
            connection.execute(text(
                "ALTER TABLE books ADD COLUMN IF NOT EXISTS owner_id INTEGER "
                "REFERENCES users(id) ON DELETE SET NULL"
            ))
            connection.execute(text(
                "ALTER TABLE books ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT FALSE"
            ))
            connection.execute(text("CREATE INDEX IF NOT EXISTS ix_books_owner_id ON books (owner_id)"))
        print("Схема BookSwap готова. Существующие записи сохранены.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
