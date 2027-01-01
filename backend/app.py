"""HTTP API for the website, customer app and admin portal.

Run from this folder:  uvicorn app:app --reload --port 8001
"""
import asyncio
import hmac
import json
import logging
import os
import re
import secrets
from contextlib import asynccontextmanager, contextmanager
from datetime import date
from pathlib import Path
from typing import Annotated, Literal, Optional

from fastapi import FastAPI, Header
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from store import (Bad, add_feed, add_log, advance, age_of, all_docs, cancel, check_pw, db, end_session, get_doc, hash_pw,
                   init, insert_customer, kv, new_session, now, place_order, pos_sync, pos_tick, seed, set_doc, set_kv, who)

# shortcut: one admin login from the environment; add a staff table when several people need their own accounts
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@store.local')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin')
DEMO = os.environ.get('DEMO', '1') == '1'                  # show demo sign-in buttons
SIMULATE_POS = os.environ.get('SIMULATE_POS', '1') == '1'  # an in-store sale every 20 s
ORIGINS = os.environ.get('FRONTEND_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000').split(',')
EMAIL = r'^\S+@\S+\.\S+$'
Opt = Optional[str]


async def pos_loop():
    while True:
        await asyncio.sleep(20)
        try:
            await asyncio.to_thread(pos_tick)
        except Exception:
            logging.exception('POS tick failed')


@asynccontextmanager
async def lifespan(_):
    init()
    task = asyncio.create_task(pos_loop()) if SIMULATE_POS else None
    yield
    if task:
        task.cancel()


app = FastAPI(title='Beer & Liquor Store API', lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=['*'], allow_headers=['*'])


@app.exception_handler(Bad)
async def on_bad(_, e: Bad): return JSONResponse({'error': str(e)}, e.status)


@app.exception_handler(RequestValidationError)
async def on_invalid(_, e: RequestValidationError):
    err = e.errors()[0]
    return JSONResponse({'error': f"Check {'.'.join(str(x) for x in err['loc'][1:]) or 'the form'}: {err['msg']}"}, 400)


def bearer(h): return h[7:] if h and h.startswith('Bearer ') else None


def customer(con, auth):
    cid = who(con, bearer(auth))
    return get_doc(con, 'customers', cid) if cid and cid != 'admin' else None


def need_customer(con, auth):
    c = customer(con, auth)
    if not c:
        raise Bad('Please sign in again.', 401)
    return c


@contextmanager
def admin_tx(tok):
    with db(True) as con:
        if who(con, tok) != 'admin':
            raise Bad('Sign in to the admin portal first.', 401)
        yield con


def order_doc(con, num):
    o = get_doc(con, 'orders', f'#{num}')
    if not o:
        raise Bad('We couldn’t find that order.', 404)
    return o


# ---------- state ----------

@app.get('/api/state')
def state(keys: str = '', authorization: Opt = Header(None), x_admin_token: Opt = Header(None)):
    """Everything the caller may see, shaped like the prototype's S object."""
    with db() as con:
        admin, c = who(con, x_admin_token) == 'admin', customer(con, authorization)
        out = {'admin': admin, 'session': c['id'] if c else None, 'deals': all_docs(con, 'deals'), 'loyalty': kv(con, 'loyalty'),
               'settings': kv(con, 'settings'), 'synced': kv(con, 'synced'),
               'demo': [{k: x[k] for k in ('id', 'name', 'email', 'points')} for x in all_docs(con, 'customers', 'ORDER BY rowid LIMIT 4')] if DEMO else []}
        products = all_docs(con, 'products', 'ORDER BY id')
        if admin:
            out.update(products=products, customers=all_docs(con, 'customers', 'ORDER BY rowid'),
                       orders=all_docs(con, 'orders', 'ORDER BY created DESC'),
                       log=[dict(cust=a, t=b, d=d, note=n) for a, b, d, n in con.execute('SELECT cust, t, d, note FROM points ORDER BY t DESC, id DESC')],
                       feed=[dict(t=t, txt=x) for t, x in con.execute('SELECT t, txt FROM feed ORDER BY t DESC, id DESC LIMIT 40')])
        else:
            ks = [k for k in keys.split(',') if k][:50]  # guest order keys this browser holds
            out.update(products=[p for p in products if p.get('visible') is not False], customers=[c] if c else [], feed=[],
                       orders=all_docs(con, 'orders', f"WHERE cust=? OR key IN ({','.join('?' * len(ks))}) ORDER BY created DESC", (c and c['id'], *ks)),
                       log=[dict(cust=c['id'], t=t, d=d, note=n) for t, d, n in con.execute('SELECT t, d, note FROM points WHERE cust=? ORDER BY t DESC, id DESC', (c['id'],))] if c else [])
        return out


# ---------- customers ----------

class Login(BaseModel):
    email: str = Field(max_length=120)
    pw: str = Field(max_length=200)


class Signup(Login):
    name: str = Field(max_length=80)
    phone: str = Field(max_length=30)
    dob: str = Field(max_length=10)


@app.post('/api/login')
def login(b: Login):
    with db(True) as con:
        r = con.execute('SELECT id, pw FROM customers WHERE email=?', (b.email.strip(),)).fetchone()
        if not r or not check_pw(b.pw, r[1]):
            raise Bad('That email and password don’t match.' + (' Demo password is “demo”.' if DEMO else ''), 401)
        return {'token': new_session(con, r[0])}


@app.post('/api/signup')
def signup(b: Signup):
    if not b.name.strip():
        raise Bad('Enter your full name.')
    if not re.match(EMAIL, b.email.strip()):
        raise Bad('Enter a valid email.')
    if len(re.sub(r'\D', '', b.phone)) < 10:
        raise Bad('Enter a 10-digit mobile number.')
    if age_of(b.dob) < 21:
        raise Bad('You must be 21 or older to create an account.')
    if len(b.pw) < 8:
        raise Bad('Use at least 8 characters for your password.')
    with db(True) as con:
        if con.execute('SELECT 1 FROM customers WHERE email=?', (b.email.strip(),)).fetchone():
            raise Bad('An account with that email already exists.', 409)
        welcome = kv(con, 'loyalty')['welcome']
        c = dict(id='c' + secrets.token_hex(6), name=b.name.strip(), email=b.email.strip(), phone=b.phone.strip(), dob=b.dob, addr='',
                 points=welcome, lifetime=welcome, joined=now(), card='')
        insert_customer(con, c, hash_pw(b.pw))
        add_log(con, c['id'], welcome, 'Welcome bonus')
        add_feed(con, f"New rewards member: {c['name']}")
        return {'token': new_session(con, c['id'])}


@app.post('/api/logout')
def logout(authorization: Opt = Header(None)):
    with db(True) as con:
        end_session(con, bearer(authorization))
    return {}


class Prefs(BaseModel):
    nText: Optional[bool] = None
    nDeals: Optional[bool] = None
    name: Optional[str] = Field(None, min_length=1, max_length=80)
    phone: Optional[str] = Field(None, max_length=30)
    addr: Optional[str] = Field(None, max_length=200)


@app.patch('/api/me')
def prefs(b: Prefs, authorization: Opt = Header(None)):
    with db(True) as con:
        c = need_customer(con, authorization)
        c.update(b.model_dump(exclude_none=True))
        set_doc(con, 'customers', c)
        return c


# ---------- orders ----------

class Line(BaseModel):
    id: int
    qty: int = Field(gt=0, le=99)


class Guest(BaseModel):
    name: str = Field(max_length=80)
    email: str = Field(max_length=120)
    phone: str = Field(max_length=30)


class OrderIn(BaseModel):
    lines: list[Line] = Field(max_length=100)
    method: Literal['pickup', 'delivery', 'shipping']
    slot: str = Field('', max_length=60)
    curbside: bool = False
    addr: str = Field('', max_length=200)
    zip: str = Field('', max_length=10)
    state: str = Field('', max_length=10)
    usePts: bool = False
    tip: Literal[0, 10, 15, 20] = 0
    guest: Optional[Guest] = None
    dob: str = Field('', max_length=10)
    channel: Literal['web', 'app'] = 'web'
    card: str = Field(pattern=r'^(\d{4}|Apple Pay|Google Pay)$')  # last 4 digits or wallet name; card numbers never reach this server


@app.post('/api/orders')
def new_order(b: OrderIn, authorization: Opt = Header(None)):
    with db(True) as con:
        o, key = place_order(con, customer(con, authorization), b)
        return {'order': o, 'key': key}


class Here(BaseModel):
    key: Opt = None


@app.post('/api/orders/{num}/here')
def here(num: int, b: Here, authorization: Opt = Header(None)):
    with db(True) as con:
        r, c = con.execute('SELECT doc, key FROM orders WHERE id=?', (f'#{num}',)).fetchone(), customer(con, authorization)
        o = json.loads(r[0]) if r else None
        if not o or not ((c and o['cust'] == c['id']) or (b.key and r[1] and hmac.compare_digest(b.key, r[1]))):
            raise Bad('We couldn’t find that order.', 404)
        if o['status'] != 'Ready for pickup':
            raise Bad('Your order isn’t ready yet.')
        o['arrived'] = True
        set_doc(con, 'orders', o)
        add_feed(con, f"Curbside: customer arrived for {o['id']}")
        return o


# ---------- admin: sign-in and orders ----------

@app.post('/api/admin/login')
def admin_login(b: Login):
    ok = hmac.compare_digest(b.email.strip().lower().encode(), ADMIN_EMAIL.lower().encode()) & hmac.compare_digest(b.pw.encode(), ADMIN_PASSWORD.encode())
    if not ok:
        raise Bad('That email and password don’t match.', 401)
    with db(True) as con:
        return {'token': new_session(con, 'admin')}


@app.post('/api/admin/logout')
def admin_logout(x_admin_token: Opt = Header(None)):
    with db(True) as con:
        end_session(con, x_admin_token)
    return {}


class Pick(BaseModel):
    item: int
    checked: bool


class Check(BaseModel):
    checked: bool


@app.post('/api/admin/orders/{num}/pick')
def pick(num: int, b: Pick, x_admin_token: Opt = Header(None)):
    with admin_tx(x_admin_token) as con:
        o = order_doc(con, num)
        if o['status'] in ('Completed', 'Cancelled') or b.item not in [it['id'] for it in o['items']]:
            raise Bad('This item can’t be picked now.')
        o['picked'] = sorted(set(o['picked']) | {b.item}) if b.checked else [x for x in o['picked'] if x != b.item]
        if o['status'] == 'New' and b.checked:
            o['status'] = 'Preparing'
            o['history'].append({'s': 'Preparing', 't': now()})
        set_doc(con, 'orders', o)
        return o


@app.post('/api/admin/orders/{num}/id-check')
def id_check(num: int, b: Check, x_admin_token: Opt = Header(None)):
    with admin_tx(x_admin_token) as con:
        o = order_doc(con, num)
        if o['status'] in ('Completed', 'Cancelled'):
            raise Bad('This order is already finished.')
        o['idChecked'], o['idAt'] = b.checked, now() if b.checked else None
        set_doc(con, 'orders', o)
        return o


@app.post('/api/admin/orders/{num}/advance')
def advance_order(num: int, x_admin_token: Opt = Header(None)):
    with admin_tx(x_admin_token) as con:
        o = order_doc(con, num)
        return {'status': advance(con, o), 'order': o}


@app.post('/api/admin/orders/{num}/cancel')
def cancel_order(num: int, x_admin_token: Opt = Header(None)):
    with admin_tx(x_admin_token) as con:
        o = order_doc(con, num)
        cancel(con, o)
        return {'order': o}


# ---------- admin: inventory ----------

HEX = r'^(#[0-9a-fA-F]{3,8})?$'  # colors go into SVG attributes, so only plain hex is allowed
Name = Annotated[str, Field(min_length=1, max_length=80)]


class ProductIn(BaseModel):
    brand: Optional[Name] = None
    name: Optional[Name] = None
    cat: Optional[Literal['Wine', 'Whiskey', 'Vodka', 'Tequila', 'Rum', 'Gin', 'Liqueur', 'Beer', 'Seltzer']] = None
    size: Optional[str] = Field(None, max_length=40)
    price: Optional[float] = Field(None, ge=0, le=100000)
    stock: Optional[int] = Field(None, ge=0, le=100000)
    low: Optional[int] = Field(None, ge=0, le=100000)
    abv: Optional[float] = Field(None, ge=0, le=100)
    origin: Optional[str] = Field(None, max_length=80)
    desc: Optional[str] = Field(None, max_length=2000)
    notes: Optional[list[Annotated[str, Field(max_length=40)]]] = Field(None, max_length=12)
    cocktail: Optional[str] = Field(None, max_length=300)
    shape: Optional[Literal['bordeaux', 'burgundy', 'sparkling', 'square', 'decanter', 'vodka', 'tequila', 'gin', 'flask', 'can']] = None
    glass: Optional[str] = Field(None, pattern=HEX)
    label: Optional[str] = Field(None, pattern=HEX)
    ink: Optional[str] = Field(None, pattern=HEX)
    cap: Optional[str] = Field(None, pattern=HEX)
    tags: Optional[list[Literal['staff', 'new', 'local']]] = None
    visible: Optional[bool] = None
    # shortcut: photos live in the database as data URLs; move to file or object storage for a large catalog
    img: Optional[str] = Field(None, max_length=3_000_000, pattern=r'^data:image/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$')


NEW_PRODUCT = dict(cat='Wine', size='750 ml', stock=0, abv=0, origin='', desc='', notes=[], tags=[], cocktail=None, shape='bordeaux',
                   glass='#2a3320', label='#f4ecdc', ink='#3d2416', cap='#6b1229', low=6, visible=True)


@app.patch('/api/admin/products/{pid}')
def edit_product(pid: int, b: ProductIn, x_admin_token: Opt = Header(None)):
    with admin_tx(x_admin_token) as con:
        p = get_doc(con, 'products', pid)
        if not p:
            raise Bad('That product no longer exists.', 404)
        d = b.model_dump(exclude_unset=True)
        if 'stock' in d and d['stock'] != p['stock']:
            add_feed(con, f"Stock count: {p['brand']} {p['name']} set to {d['stock']}")
        p.update({k: v for k, v in d.items() if v is not None or k in ('img', 'cocktail')})
        if not p.get('img'):
            p.pop('img', None)
        set_doc(con, 'products', p)
        return p


@app.post('/api/admin/products')
def add_product(b: ProductIn, x_admin_token: Opt = Header(None)):
    d = {k: v for k, v in b.model_dump(exclude_unset=True).items() if v is not None}
    if not d.get('brand') or not d.get('name'):
        raise Bad('Add a brand and a product name.')
    if not d.get('price'):
        raise Bad('Enter a price.')
    with admin_tx(x_admin_token) as con:
        pid = (con.execute('SELECT MAX(id) FROM products').fetchone()[0] or 0) + 1
        p = {**NEW_PRODUCT, **d, 'id': pid, 'sku': f'POS-{10000 + pid * 37}'}
        con.execute('INSERT INTO products(id, doc) VALUES(?, ?)', (pid, json.dumps(p)))
        add_feed(con, f"New product added: {p['brand']} {p['name']}")
        return p


@app.post('/api/admin/pos-sync')
def sync(x_admin_token: Opt = Header(None)):
    with admin_tx(x_admin_token) as con:
        pos_sync(con)
    return {}


# ---------- admin: deals, rewards, customers, settings ----------

class DealIn(BaseModel):
    id: Optional[str] = Field(None, pattern=r'^d\w{1,30}$')  # set when undoing a delete
    name: Name
    target: str = Field(pattern=r'^(cat:[A-Za-z]+|p:\d+)$')
    type: Literal['pct', 'amt']
    val: float = Field(ge=0.5, le=1000)
    start: date
    end: date
    active: bool = True
    banner: bool = False


class DealPatch(BaseModel):
    active: Optional[bool] = None
    banner: Optional[bool] = None


def one_banner(con, keep):
    for x in all_docs(con, 'deals'):
        if x['banner'] and x['id'] != keep:
            x['banner'] = False
            set_doc(con, 'deals', x)


@app.post('/api/admin/deals')
def add_deal(b: DealIn, x_admin_token: Opt = Header(None)):
    if b.end < b.start:
        raise Bad('End date must be after the start date.')
    with admin_tx(x_admin_token) as con:
        d = {**b.model_dump(), 'id': b.id or 'd' + secrets.token_hex(4), 'start': b.start.isoformat(), 'end': b.end.isoformat(),
             'val': min(90, b.val) if b.type == 'pct' else b.val}
        if d['banner']:
            one_banner(con, d['id'])
        con.execute('INSERT OR REPLACE INTO deals(id, doc) VALUES(?, ?)', (d['id'], json.dumps(d)))
        return d


@app.patch('/api/admin/deals/{did}')
def edit_deal(did: str, b: DealPatch, x_admin_token: Opt = Header(None)):
    with admin_tx(x_admin_token) as con:
        d = get_doc(con, 'deals', did)
        if not d:
            raise Bad('That deal no longer exists.', 404)
        d.update(b.model_dump(exclude_none=True))
        if d['banner']:
            one_banner(con, did)
        set_doc(con, 'deals', d)
        return d


@app.delete('/api/admin/deals/{did}')
def delete_deal(did: str, x_admin_token: Opt = Header(None)):
    with admin_tx(x_admin_token) as con:
        con.execute('DELETE FROM deals WHERE id=?', (did,))
    return {}


class Tier(BaseModel):
    name: Name
    min: int = Field(ge=0)
    mult: float = Field(ge=1, le=10)


class LoyaltyIn(BaseModel):
    earn: float = Field(ge=0, le=100)
    redeemPts: int = Field(ge=1)
    redeemVal: float = Field(ge=0, le=1000)
    minRedeem: int = Field(ge=0)
    maxPct: float = Field(ge=1, le=100)
    welcome: int = Field(ge=0, le=100000)
    bonus: dict[int, Annotated[int, Field(ge=1, le=100000)]]
    tiers: list[Tier] = Field(min_length=1, max_length=6)


@app.put('/api/admin/loyalty')
def loyalty(b: LoyaltyIn, x_admin_token: Opt = Header(None)):
    L = b.model_dump()
    L['tiers'].sort(key=lambda t: t['min'])
    L['tiers'][0]['min'] = 0
    with admin_tx(x_admin_token) as con:
        set_kv(con, 'loyalty', L)
    return L


class Adjust(BaseModel):
    d: int = Field(ge=-1_000_000, le=1_000_000)
    why: str = Field(min_length=1, max_length=120)


@app.post('/api/admin/customers/{cid}/points')
def adjust(cid: str, b: Adjust, x_admin_token: Opt = Header(None)):
    if not b.d:
        raise Bad('Enter a points change.')
    with admin_tx(x_admin_token) as con:
        c = get_doc(con, 'customers', cid)
        if not c:
            raise Bad('That customer no longer exists.', 404)
        c['points'] = max(0, c['points'] + b.d)
        if b.d > 0:
            c['lifetime'] += b.d
        set_doc(con, 'customers', c)
        add_log(con, cid, b.d, b.why)
        return c


class Fulfil(BaseModel):
    on: bool
    fee: float = Field(ge=0, le=1000)
    free: float = Field(ge=0, le=100000)


class Delivery(Fulfil):
    zips: list[Annotated[str, Field(pattern=r'^\d{5}$')]] = Field(max_length=300)
    min: float = Field(ge=0, le=100000)


class Shipping(Fulfil):
    states: list[Annotated[str, Field(pattern=r'^[A-Z]{2}$')]] = Field(max_length=60)


class SettingsIn(BaseModel):
    name: Name
    phone: str = Field(max_length=30)
    address: str = Field(max_length=200)
    open: int = Field(ge=0, le=23)
    close: int = Field(ge=1, le=24)
    tax: float = Field(ge=0, le=30)
    pickupMins: int = Field(ge=5, le=600)
    curbside: bool
    delivery: Delivery
    shipping: Shipping


@app.put('/api/admin/settings')
def settings(b: SettingsIn, x_admin_token: Opt = Header(None)):
    if b.close <= b.open:
        raise Bad('Closing time must be after opening time.')
    with admin_tx(x_admin_token) as con:
        set_kv(con, 'settings', b.model_dump())
    return b.model_dump()


@app.post('/api/admin/reset')
def reset(x_admin_token: Opt = Header(None)):
    with admin_tx(x_admin_token) as con:
        seed(con)
    return {}


# ---------- website ----------
# Mounted last so every /api route above wins. Lets one server (the Docker image) serve the site and the API.
WEB = Path(__file__).parent.parent / 'frontend'
if WEB.is_dir():
    app.mount('/', StaticFiles(directory=WEB, html=True), name='web')
