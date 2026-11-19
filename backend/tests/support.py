"""По умолчанию PostgreSQL; BOOKSWAP_TEST_SQLITE=1 — автономная проверка API."""
import os
import atexit
import unittest
from uuid import uuid4

# Только тестовые значения, настройки рабочего приложения не меняются.
if os.environ.get('BOOKSWAP_TEST_SQLITE') == '1':
    os.environ.setdefault('DB_PASSWORD', 'test-only-password')
    os.environ.setdefault('JWT_SECRET', 'test-only-jwt-secret-at-least-32-characters')

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from app.database import engine as postgres_engine, get_db
from app.main import app
from app.models import Base, Book, PickupLocation

SQLITE = os.environ.get('BOOKSWAP_TEST_SQLITE') == '1'
engine = create_engine('sqlite://', poolclass=StaticPool,
                       connect_args={'check_same_thread': False}) if SQLITE else postgres_engine
if SQLITE:
    @event.listens_for(engine, 'connect')
    def configure_sqlite(connection, _):
        connection.execute('PRAGMA foreign_keys=ON')
    Base.metadata.create_all(engine)
    atexit.register(engine.dispose)


class ApiTestCase(unittest.TestCase):
    def setUp(self):
        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        if SQLITE:
            # Явная BEGIN нужна для отката release savepoint в sqlite3.
            self.connection.exec_driver_sql('BEGIN')
        self.session = Session(bind=self.connection, join_transaction_mode='create_savepoint')
        app.dependency_overrides[get_db] = lambda: self.session
        self.client = TestClient(app, headers={'X-BookSwap-Request': '1'})

    def tearDown(self):
        self.client.close()
        app.dependency_overrides.clear()
        self.session.close()
        self.transaction.rollback()
        self.connection.close()

    def register(self, **overrides):
        data = {'name': 'Анна', 'email': f'{uuid4().hex}@example.com', 'password': 'long password 123'}
        data.update(overrides)
        response = self.client.post('/api/auth/register', json=data)
        self.assertEqual(response.status_code, 201, response.text)
        result = response.json()
        self.client.headers['Authorization'] = f"Bearer {result['access_token']}"
        return result, data

    def book(self):
        location = PickupLocation(name='Библиотека', address='Книжная, 1', hours='10–18')
        self.session.add(location)
        self.session.flush()
        book = Book(title='Книга', author='Автор', genre='Проза', year=2020,
                    pages=100, location_id=location.id)
        self.session.add(book)
        self.session.commit()
        return book

    def reserve(self, book):
        response = self.client.post('/api/reservations', json={'book_id': book.id, 'days': 14, 'comment': 'После 18:00'})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()
