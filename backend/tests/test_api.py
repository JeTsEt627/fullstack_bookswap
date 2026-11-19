from unittest.mock import patch
from sqlalchemy.exc import OperationalError
from support import ApiTestCase
from app.models import Reservation


class ApiTests(ApiTestCase):
    def test_public_and_private_routes(self):
        book = self.book()
        for path in ['/api/health', '/api/books', f'/api/books/{book.id}', '/api/locations', '/api/availability']:
            self.assertEqual(self.client.get(path).status_code, 200)
        for path in ['/api/auth/me', '/api/users/1', '/api/reservations', '/api/reservations/1']:
            response = self.client.get(path)
            self.assertEqual(response.status_code, 401)
            self.assertEqual(response.headers['www-authenticate'], 'Bearer')
        self.assertEqual(self.client.post('/api/reservations', json={'book_id': book.id}).status_code, 401)
        self.assertEqual(self.client.post('/api/reservations/1/cancel').status_code, 401)
        self.assertEqual(self.client.post('/api/books', json={}).status_code, 401)
        self.assertEqual(self.client.post('/api/users', json={}).status_code, 404)
        self.assertEqual(self.client.post('/api/locations', json={}).status_code, 405)

    def test_owner_permissions_and_private_list(self):
        first, _ = self.register()
        reservation = self.reserve(self.book())
        self.assertEqual(reservation['user_id'], first['user']['id'])
        self.assertEqual(reservation['comment'], 'После 18:00')
        self.assertEqual(self.client.get('/api/reservations').json(), [reservation])
        second, _ = self.register()
        self.assertEqual(self.client.get('/api/reservations').json(), [])
        for path in [f"/api/users/{first['user']['id']}", f"/api/reservations/{reservation['id']}"]:
            self.assertEqual(self.client.get(path).status_code, 403)
        self.assertEqual(self.client.post(f"/api/reservations/{reservation['id']}/cancel").status_code, 403)
        self.assertEqual(self.session.get(Reservation, reservation['id']).status, 'reserved')
        self.assertEqual(self.client.get(f"/api/users/{second['user']['id']}").status_code, 200)
        self.assertEqual(set(self.client.get('/api/availability').json()[0]), {'book_id', 'status'})

    def test_cannot_spoof_owner_or_status(self):
        self.register()
        book = self.book()
        for changes in [{'user_id': 999}, {'status': 'returned'}, {'days': 0}, {'comment': 'x' * 501}]:
            self.assertEqual(self.client.post('/api/reservations', json={'book_id': book.id, **changes}).status_code, 422)
        self.assertEqual(self.client.get('/api/reservations').json(), [])

    def test_conflict_cancellation_and_new_reservation(self):
        self.register()
        book = self.book()
        reservation = self.reserve(book)
        self.assertEqual(self.client.post('/api/reservations', json={'book_id': book.id}).status_code, 409)
        response = self.client.post(f"/api/reservations/{reservation['id']}/cancel")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], 'cancelled')
        self.assertNotIn(book.id, [item['book_id'] for item in self.client.get('/api/availability').json()])
        self.assertEqual(self.client.post(f"/api/reservations/{reservation['id']}/cancel").status_code, 409)
        self.reserve(book)
        self.assertEqual(len(self.client.get('/api/reservations').json()), 2)

    def test_book_validation_and_missing_links(self):
        self.register()
        book = self.book()
        data = {'title': 'Новая книга', 'author': 'Автор', 'genre': 'Проза', 'year': 2020, 'pages': 100, 'location_id': book.location_id}
        response = self.client.post('/api/books', json=data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.client.get(f"/api/books/{response.json()['id']}").json(), response.json())
        for changes in [{'pages': 0}, {'pages': True}, {'year': '2020'}, {'title': '   '}, {'extra': 1}]:
            response = self.client.post('/api/books', json={**data, **changes})
            self.assertEqual(response.status_code, 422, response.text)
            self.assertTrue(response.json()['errors'])
        self.assertEqual(self.client.post('/api/books', json={**data, 'location_id': 2147483647}).status_code, 404)
        self.assertEqual(self.client.post('/api/reservations', json={'book_id': 2147483647}).status_code, 404)

    def test_borrowed_book_cannot_be_cancelled(self):
        self.register()
        reservation = self.reserve(self.book())
        self.session.get(Reservation, reservation['id']).status = 'borrowed'
        self.session.commit()
        self.assertEqual(self.client.post(f"/api/reservations/{reservation['id']}/cancel").status_code, 409)

    def test_routing_json_and_openapi(self):
        for identifier in ['abc', '0', '-1', '2147483648']:
            self.assertEqual(self.client.get(f'/api/books/{identifier}').status_code, 422)
        response = self.client.post('/api/auth/login', content='{', headers={'Content-Type': 'application/json'})
        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.json()['errors'][0]['message'], 'Некорректный JSON.')
        spec = self.client.get('/openapi.json').json()
        self.assertIn('security', spec['paths']['/api/reservations']['get'])
        self.assertNotIn('security', spec['paths']['/api/books']['get'])

    def test_server_errors_hide_details(self):
        with patch('app.crud.get_by_id', side_effect=OperationalError('SELECT secret', {}, Exception('private'))):
            response = self.client.get('/api/books/1')
        self.assertEqual(response.status_code, 503)
        self.assertNotIn('secret', response.text)
        self.assertNotIn('private', response.text)
        with patch('app.services.get_record', return_value={'id': 1}):
            self.assertEqual(self.client.get('/api/books/1').status_code, 500)
