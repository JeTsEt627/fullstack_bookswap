from datetime import datetime, timedelta, timezone
from unittest.mock import patch
import jwt
from sqlalchemy import select
from support import ApiTestCase
from app.config import settings
from app.models import RefreshSession, User
from app.security import token_hash, verify_password


class AuthTests(ApiTestCase):
    def test_registration_hash_and_current_user(self):
        result, data = self.register(password='  meaningful spaces  ')
        user = self.session.get(User, result['user']['id'])
        self.assertTrue(user.password_hash.startswith('$argon2id$'))
        self.assertTrue(verify_password(data['password'], user.password_hash))
        self.assertFalse(verify_password(data['password'].strip(), user.password_hash))
        self.assertNotIn('password', result['user'])
        self.assertNotIn('password_hash', result['user'])
        self.assertEqual(self.client.get('/api/auth/me').json(), result['user'])
        cookie = self.client.cookies.get('bookswap_refresh')
        session = self.session.scalar(select(RefreshSession).where(RefreshSession.token_hash == token_hash(self.client.cookies.get('bookswap_refresh'))))
        self.assertEqual(session.token_hash, token_hash(cookie))
        self.assertNotEqual(session.token_hash, cookie)

    def test_login_validation_and_case_insensitive_duplicate(self):
        result, data = self.register()
        for email, password in [(data['email'], 'wrong'), ('missing@example.com', data['password'])]:
            response = self.client.post('/api/auth/login', json={'email': email, 'password': password})
            self.assertEqual(response.status_code, 401)
            self.assertEqual(response.json()['detail'], 'Неверная почта или пароль.')
        response = self.client.post('/api/auth/login', json={'email': data['email'].upper(), 'password': data['password']})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['user'], result['user'])
        self.assertEqual(self.client.post('/api/auth/register', json={**data, 'email': data['email'].upper()}).status_code, 409)
        self.assertEqual(self.client.get('/api/auth/me').status_code, 200)

    def test_invalid_registration(self):
        for changes in [{'name': '   '}, {'password': 'short'}, {'password': 'x' * 129}, {'email': 'bad'}, {'role': 'admin'}]:
            data = {'name': 'Анна', 'email': 'a@example.com', 'password': 'long password 123', **changes}
            response = self.client.post('/api/auth/register', json=data)
            self.assertEqual(response.status_code, 422, response.text)
            self.assertNotIn(data['password'], response.text)

    def test_refresh_rotation_and_replay_rejection(self):
        result, _ = self.register()
        old_cookie = self.client.cookies.get('bookswap_refresh')
        response = self.client.post('/api/auth/refresh')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['user'], result['user'])
        self.assertIn('HttpOnly', response.headers['set-cookie'])
        self.assertIn('SameSite=strict', response.headers['set-cookie'])
        self.assertEqual(response.headers['cache-control'], 'no-store')
        self.assertNotEqual(old_cookie, self.client.cookies.get('bookswap_refresh'))
        self.client.cookies.clear()
        self.client.cookies.set('bookswap_refresh', old_cookie)
        self.assertEqual(self.client.post('/api/auth/refresh').status_code, 401)

    def test_missing_invalid_and_expired_refresh(self):
        self.assertEqual(self.client.post('/api/auth/refresh').status_code, 401)
        self.client.cookies.set('bookswap_refresh', 'invalid')
        self.assertEqual(self.client.post('/api/auth/refresh').status_code, 401)
        self.client.cookies.clear()
        self.register()
        session = self.session.scalar(select(RefreshSession).where(RefreshSession.token_hash == token_hash(self.client.cookies.get('bookswap_refresh'))))
        session.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        self.session.commit()
        self.assertEqual(self.client.post('/api/auth/refresh').status_code, 401)

    def test_logout_revokes_only_current_session(self):
        first, data = self.register()
        response = self.client.post('/api/auth/login', json={'email': data['email'], 'password': data['password']})
        second = response.json()
        raw = self.client.cookies.get('bookswap_refresh')
        self.assertEqual(self.client.post('/api/auth/logout').status_code, 204)
        self.assertIsNone(self.client.cookies.get('bookswap_refresh'))
        self.client.headers['Authorization'] = f"Bearer {second['access_token']}"
        self.assertEqual(self.client.get('/api/auth/me').status_code, 401)
        self.client.headers['Authorization'] = f"Bearer {first['access_token']}"
        self.assertEqual(self.client.get('/api/auth/me').status_code, 200)
        self.client.cookies.set('bookswap_refresh', raw)
        self.assertEqual(self.client.post('/api/auth/refresh').status_code, 401)
        self.assertEqual(self.client.post('/api/auth/logout').status_code, 204)

    def test_access_token_validation_and_refresh_after_expiry(self):
        result, _ = self.register()
        payload = jwt.decode(result['access_token'], settings.jwt_secret.get_secret_value(), algorithms=['HS256'], audience='bookswap-api')
        variants = [
            'invalid',
            jwt.encode(payload, 'wrong-signing-key-at-least-32-characters', algorithm='HS256'),
            jwt.encode({**payload, 'exp': 1}, settings.jwt_secret.get_secret_value(), algorithm='HS256'),
            jwt.encode({**payload, 'type': 'refresh'}, settings.jwt_secret.get_secret_value(), algorithm='HS256'),
            jwt.encode({**payload, 'aud': 'other'}, settings.jwt_secret.get_secret_value(), algorithm='HS256'),
            jwt.encode({k: v for k, v in payload.items() if k != 'exp'}, settings.jwt_secret.get_secret_value(), algorithm='HS256'),
        ]
        for token in variants:
            self.client.headers['Authorization'] = f'Bearer {token}'
            self.assertEqual(self.client.get('/api/auth/me').status_code, 401)
        response = self.client.post('/api/auth/refresh')
        self.assertEqual(response.status_code, 200)
        self.client.headers['Authorization'] = f"Bearer {response.json()['access_token']}"
        self.assertEqual(self.client.get('/api/auth/me').status_code, 200)

    def test_csrf_header_and_secure_cookie(self):
        self.client.headers.pop('X-BookSwap-Request')
        for path in ['login', 'register', 'refresh', 'logout']:
            self.assertEqual(self.client.post('/api/auth/' + path, json={}).status_code, 403)
        self.client.headers['X-BookSwap-Request'] = '1'
        with patch.object(settings, 'cookie_secure', True):
            response = self.client.post('/api/auth/register', json={'name': 'Anna', 'email': 'secure@example.com', 'password': 'long password'})
        self.assertIn('Secure', response.headers['set-cookie'])

    def test_legacy_user_cannot_login_without_password(self):
        self.session.add(User(name='Old', email='old@example.com'))
        self.session.commit()
        response = self.client.post('/api/auth/login', json={'email': 'old@example.com', 'password': 'any password'})
        self.assertEqual(response.status_code, 401)
