"""Настоящий commit и новые соединения PostgreSQL; очистка только тестовых строк."""
import unittest
from uuid import uuid4
from fastapi.testclient import TestClient
from sqlalchemy import delete, select
from sqlalchemy.orm import Session
from support import SQLITE, engine
from app.main import app
from app.models import Book, PickupLocation, RefreshSession, Reservation, User
from app.security import token_hash


@unittest.skipIf(SQLITE, 'Для проверки новых соединений нужна PostgreSQL')
class PersistenceTests(unittest.TestCase):
    def test_authentication_and_reservation_survive_new_connections(self):
        user_id = book_id = location_id = None
        try:
            with TestClient(app, headers={'X-BookSwap-Request': '1'}) as client:
                response = client.post('/api/auth/register', json={
                    'name': 'Persistence', 'email': f'{uuid4().hex}@example.com', 'password': 'test password 123'})
                self.assertEqual(response.status_code, 201, response.text)
                result = response.json(); user_id = result['user']['id']
                raw = client.cookies.get('bookswap_refresh')
                initial_cookies = response.cookies
                client.headers['Authorization'] = f"Bearer {result['access_token']}"
                with Session(engine) as db:
                    location = PickupLocation(name='Тест', address='Тест', hours='10–18')
                    db.add(location); db.commit(); location_id = location.id
                response = client.post('/api/books', json={'title': 'Тест', 'author': 'Автор', 'genre': 'Проза', 'year': 2020, 'pages': 100, 'location_id': location_id})
                self.assertEqual(response.status_code, 201)
                book_id = response.json()['id']
                book_payload = {
                    'title': 'Тест после редактирования', 'author': 'Автор', 'genre': 'Проза',
                    'year': 2020, 'pages': 120, 'location_id': location_id,
                }
                self.assertEqual(client.put(f'/api/books/{book_id}', json=book_payload).status_code, 200)
                response = client.post('/api/reservations', json={'book_id': book_id})
                self.assertEqual(response.status_code, 201)
                reservation = response.json()
            engine.dispose()
            with Session(engine) as db:
                stored = db.get(Reservation, reservation['id'])
                self.assertEqual(stored.user.id, user_id)
                self.assertEqual(stored.book.location.id, location_id)
                self.assertEqual(stored.book.owner_id, user_id)
                self.assertEqual(stored.book.title, book_payload['title'])
                self.assertIsNotNone(db.scalar(select(RefreshSession).where(RefreshSession.token_hash == token_hash(raw))))
            with TestClient(app, headers={'X-BookSwap-Request': '1'}) as client:
                client.cookies.update(initial_cookies)
                response = client.post('/api/auth/refresh')
                self.assertEqual(response.status_code, 200)
                client.headers['Authorization'] = f"Bearer {response.json()['access_token']}"
                self.assertEqual(client.get(f"/api/reservations/{reservation['id']}").json(), reservation)
                self.assertNotEqual(client.cookies.get('bookswap_refresh'), raw)
                rotated_cookies = response.cookies
                self.assertEqual(client.post('/api/auth/logout').status_code, 204)
            engine.dispose()
            with TestClient(app, headers={'X-BookSwap-Request': '1'}) as client:
                client.cookies.update(rotated_cookies)
                self.assertEqual(client.post('/api/auth/refresh').status_code, 401)
        finally:
            with Session(engine) as db:
                if user_id:
                    db.execute(delete(Reservation).where(Reservation.user_id == user_id))
                    db.execute(delete(RefreshSession).where(RefreshSession.user_id == user_id))
                    db.execute(delete(User).where(User.id == user_id))
                if book_id: db.execute(delete(Book).where(Book.id == book_id))
                if location_id: db.execute(delete(PickupLocation).where(PickupLocation.id == location_id))
                db.commit()
