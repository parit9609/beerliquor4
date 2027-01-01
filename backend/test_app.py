"""API checks for the money, stock, points and access rules. Run: .venv/Scripts/python -m pytest -q"""
import os
import tempfile

os.environ['DB_PATH'] = os.path.join(tempfile.mkdtemp(), 'test.db')
os.environ['SIMULATE_POS'] = '0'

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import app  # noqa: E402
from store import db, seed  # noqa: E402

ADULT = '1990-01-01'
GUEST = {'name': 'Pat Lee', 'email': 'pat@example.com', 'phone': '5615550100'}


@pytest.fixture()
def api():
    with TestClient(app) as client:
        with db(True) as con:
            seed(con)
        yield client


def login(api, email='maria@example.com', pw='demo'):
    return {'Authorization': 'Bearer ' + api.post('/api/login', json={'email': email, 'pw': pw}).json()['token']}


def admin(api):
    return {'X-Admin-Token': api.post('/api/admin/login', json={'email': 'admin@store.local', 'pw': 'admin'}).json()['token']}


def order(api, headers=None, **kw):
    body = {'lines': [{'id': 9, 'qty': 1}], 'method': 'pickup', 'slot': 'ASAP', 'guest': GUEST, 'dob': ADULT, 'card': '4242', **kw}
    return api.post('/api/orders', json=body, headers=headers or {})


def stock(api, pid, headers):
    return next(p for p in api.get('/api/state', headers=headers).json()['products'] if p['id'] == pid)['stock']


def test_server_prices_guest_order_and_only_key_holder_sees_it(api):
    a = admin(api)
    before = stock(api, 9, a)
    r = order(api)
    assert r.status_code == 200, r.text
    o, key = r.json()['order'], r.json()['key']
    # Maker's Mark $32.99, Whiskey Wednesday 15% off, 6.5% tax
    assert (o['sub'], o['tax'], o['total']) == (28.04, 1.82, 29.86)
    assert stock(api, 9, a) == before - 1
    assert o['id'] in [x['id'] for x in api.get('/api/state', params={'keys': key}).json()['orders']]
    assert api.get('/api/state').json()['orders'] == []


def test_refuses_minors_sold_out_items_and_bad_delivery_zip(api):
    assert order(api, dob='2010-01-01').json()['error'] == 'You must be 21 or older to buy alcohol.'
    assert order(api, lines=[{'id': 11, 'qty': 1}]).status_code == 409  # Bulleit Rye has 0 stock
    assert order(api, lines=[{'id': 9, 'qty': 99}]).status_code == 409
    r = order(api, method='delivery', addr='1 Main Street', zip='10001', lines=[{'id': 9, 'qty': 2}])
    assert r.status_code == 400 and 'ZIP' in r.json()['error']


def test_admin_routes_need_admin_token(api):
    assert api.post('/api/admin/reset').status_code == 401
    assert api.post('/api/admin/reset', headers={'X-Admin-Token': login(api)['Authorization'][7:]}).status_code == 401
    assert api.get('/api/state', headers=login(api)).json()['admin'] is False


def test_points_redeem_credit_and_cancel_refund(api):
    c, a = login(api), admin(api)
    me = lambda: api.get('/api/state', headers=c).json()['customers'][0]  # noqa: E731
    pts = me()['points']
    o = order(api, c, usePts=True, lines=[{'id': 8, 'qty': 2}]).json()['order']
    assert o['ptsUsed'] > 0 and me()['points'] == pts - o['ptsUsed']
    n = o['id'][1:]
    assert api.post(f'/api/admin/orders/{n}/advance', headers=a).json()['status'] == 'Preparing'
    assert api.post(f'/api/admin/orders/{n}/advance', headers=a).status_code == 400  # pick list not done
    api.post(f'/api/admin/orders/{n}/pick', json={'item': 8, 'checked': True}, headers=a)
    api.post(f'/api/admin/orders/{n}/advance', headers=a)
    assert api.post(f'/api/admin/orders/{n}/advance', headers=a).json()['error'] == 'Confirm the ID check before completing.'
    api.post(f'/api/admin/orders/{n}/id-check', json={'checked': True}, headers=a)
    assert api.post(f'/api/admin/orders/{n}/advance', headers=a).json()['status'] == 'Completed'
    assert me()['points'] == pts - o['ptsUsed'] + o['earn']

    before, pts = stock(api, 9, a), me()['points']
    o2 = order(api, c, usePts=True).json()['order']
    api.post(f"/api/admin/orders/{o2['id'][1:]}/cancel", headers=a)
    assert stock(api, 9, a) == before and me()['points'] == pts


def test_signup_rules(api):
    body = {'name': 'Kim', 'email': 'kim@example.com', 'phone': '5615550199', 'dob': ADULT, 'pw': 'longenough'}
    assert api.post('/api/signup', json={**body, 'dob': '2008-05-05'}).status_code == 400
    assert api.post('/api/signup', json={**body, 'pw': 'short'}).status_code == 400
    assert api.post('/api/signup', json=body).status_code == 200
    assert api.post('/api/signup', json={**body, 'email': 'KIM@example.com'}).status_code == 409
    assert api.post('/api/login', json={'email': 'kim@example.com', 'pw': 'wrong-one'}).status_code == 401


def test_customer_edits_own_details_but_not_points(api):
    h = login(api)
    before = api.get('/api/state', headers=h).json()['customers'][0]
    r = api.patch('/api/me', headers=h, json={'name': 'Maria L', 'phone': '5615550100', 'addr': '1 Main St, FL 33463', 'points': 999999})
    assert r.status_code == 200 and r.json()['name'] == 'Maria L' and r.json()['points'] == before['points']
    assert api.patch('/api/me', headers=h, json={'name': ''}).status_code == 400
    assert api.patch('/api/me', json={'name': 'Nobody'}).status_code == 401


def test_serves_website_next_to_api(api):
    assert '<html' in api.get('/').text.lower()
    assert api.get('/js/core.js').status_code == 200
    assert api.get('/api/state').json()['admin'] is False  # API routes still win over the site mount


def test_product_edits_reject_markup_in_colors_and_photos(api):
    a = admin(api)
    assert api.patch('/api/admin/products/1', json={'ink': '"><script>alert(1)</script>'}, headers=a).status_code == 400
    assert api.patch('/api/admin/products/1', json={'img': 'javascript:alert(1)'}, headers=a).status_code == 400
    assert api.patch('/api/admin/products/1', json={'price': 17.5, 'img': 'data:image/png;base64,iVBORw0KGgo='}, headers=a).json()['price'] == 17.5
    assert 'img' not in api.patch('/api/admin/products/1', json={'img': None}, headers=a).json()
