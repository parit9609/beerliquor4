"""Store rules and storage: SQLite access, pricing, points, orders and the demo seed.

Ported from the prototype's core.js. The browser still shows prices for speed, but this
module decides what an order actually costs, what is in stock and who gets which points.
"""
import hashlib
import hmac
import json
import math
import os
import random
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import date, datetime, timedelta
from pathlib import Path

HERE = Path(__file__).parent
DB = os.environ.get('DB_PATH', str(HERE / 'store.db'))
SEED = json.loads((HERE / 'seed.json').read_text(encoding='utf-8'))
DAY = 86_400_000
FLOW = {'pickup': ['New', 'Preparing', 'Ready for pickup', 'Completed'],
        'delivery': ['New', 'Preparing', 'Out for delivery', 'Completed'],
        'shipping': ['New', 'Preparing', 'Shipped', 'Completed']}

SCHEMA = '''
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, doc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS deals(id TEXT PRIMARY KEY, doc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS customers(id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, pw TEXT NOT NULL, doc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, cust TEXT, key TEXT UNIQUE, created INTEGER NOT NULL, doc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS points(id INTEGER PRIMARY KEY, cust TEXT NOT NULL, t INTEGER NOT NULL, d INTEGER NOT NULL, note TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS feed(id INTEGER PRIMARY KEY, t INTEGER NOT NULL, txt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, doc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, who TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS orders_cust ON orders(cust);
CREATE INDEX IF NOT EXISTS points_cust ON points(cust);
'''


class Bad(Exception):
    """A request the store refuses. The message is shown to the shopper or staff member."""

    def __init__(self, msg, status=400):
        super().__init__(msg)
        self.status = status


def now(): return int(time.time() * 1000)
def today(): return date.today().isoformat()
def add_days(s, n): return (date.fromisoformat(s) + timedelta(days=n)).isoformat()
def r2(n): return math.floor((n + 2.220446049250313e-16) * 100 + 0.5) / 100  # same rounding as the browser's r2()
def money(n): return f'${n:.2f}'


def age_of(dob):
    try:
        b = date.fromisoformat(dob)
    except (TypeError, ValueError):
        return -1
    t = date.today()
    return t.year - b.year - ((t.month, t.day) < (b.month, b.day))


# ---------- storage ----------

@contextmanager
def db(write=False):
    """One transaction. Writes take the lock up front, so stock checks and updates can't interleave."""
    con = sqlite3.connect(DB, timeout=15, isolation_level=None)
    try:
        con.execute('BEGIN IMMEDIATE' if write else 'BEGIN')
        yield con
        con.execute('COMMIT')
    except BaseException:
        if con.in_transaction:
            con.execute('ROLLBACK')
        raise
    finally:
        con.close()


def init():
    con = sqlite3.connect(DB)
    con.execute('PRAGMA journal_mode=WAL')
    con.executescript(SCHEMA)
    con.close()
    with db(True) as con:
        if not con.execute("SELECT 1 FROM kv WHERE k='settings'").fetchone():
            seed(con)


def all_docs(con, table, tail='', args=()):
    return [json.loads(r[0]) for r in con.execute(f'SELECT doc FROM {table} {tail}', args)]


def get_doc(con, table, id):
    r = con.execute(f'SELECT doc FROM {table} WHERE id=?', (id,)).fetchone()
    return json.loads(r[0]) if r else None


def set_doc(con, table, d): con.execute(f'UPDATE {table} SET doc=? WHERE id=?', (json.dumps(d), d['id']))
def kv(con, k): return json.loads(con.execute('SELECT doc FROM kv WHERE k=?', (k,)).fetchone()[0])
def set_kv(con, k, v): con.execute('INSERT OR REPLACE INTO kv(k, doc) VALUES(?, ?)', (k, json.dumps(v)))
def add_log(con, cust, d, note, t=None): con.execute('INSERT INTO points(cust, t, d, note) VALUES(?, ?, ?, ?)', (cust, t or now(), d, note))
def add_feed(con, txt, t=None): con.execute('INSERT INTO feed(t, txt) VALUES(?, ?)', (t or now(), txt))


def insert_order(con, o, key):
    con.execute('INSERT INTO orders(id, cust, key, created, doc) VALUES(?, ?, ?, ?, ?)', (o['id'], o.get('cust'), key, o['created'], json.dumps(o)))


def insert_customer(con, c, pw_hash):
    con.execute('INSERT INTO customers(id, email, pw, doc) VALUES(?, ?, ?, ?)', (c['id'], c['email'], pw_hash, json.dumps(c)))


# ---------- sign-in ----------

def hash_pw(pw, salt=None):
    salt = salt or secrets.token_hex(16)
    return salt + '$' + hashlib.pbkdf2_hmac('sha256', pw.encode(), bytes.fromhex(salt), 200_000).hex()


def check_pw(pw, stored): return hmac.compare_digest(hash_pw(pw, stored.split('$')[0]), stored)
def _th(token): return hashlib.sha256(token.encode()).hexdigest()  # only token hashes are stored


def new_session(con, who):
    tok = secrets.token_urlsafe(32)
    con.execute('INSERT INTO sessions(token, who, created) VALUES(?, ?, ?)', (_th(tok), who, now()))
    return tok


def who(con, token):
    """Customer id, 'admin', or None for a missing, unknown or 30-day-old token."""
    if not token:
        return None
    r = con.execute('SELECT who, created FROM sessions WHERE token=?', (_th(token),)).fetchone()
    return r[0] if r and now() - r[1] < 30 * DAY else None


def end_session(con, token):
    if token:
        con.execute('DELETE FROM sessions WHERE token=?', (_th(token),))


# ---------- deals, pricing, points ----------

def deal_status(d, t=None):
    t = t or today()
    return 'Off' if not d['active'] else 'Scheduled' if t < d['start'] else 'Ended' if t > d['end'] else 'Live'


def deal_off(d, p): return p['price'] * d['val'] / 100 if d['type'] == 'pct' else min(p['price'], d['val'])


def unit(p, deals):
    best = None
    for d in deals:
        if deal_status(d) == 'Live' and d['target'] in (f"p:{p['id']}", f"cat:{p['cat']}") and (not best or deal_off(d, p) > deal_off(best, p)):
            best = d
    return r2(p['price'] - deal_off(best, p)) if best else p['price']


def pts_val(pts, L): return r2(pts / L['redeemPts'] * L['redeemVal'])


def tier_of(c, L):
    t = None
    for x in sorted(L['tiers'], key=lambda x: x['min']):
        if t is None or (c['lifetime'] if c else 0) >= x['min']:
            t = x
    return t


def rules(con):
    return {'prods': {p['id']: p for p in all_docs(con, 'products')}, 'deals': all_docs(con, 'deals'), 'L': kv(con, 'loyalty'), 'ST': kv(con, 'settings')}


def quote(R, lines, method, use_pts=False, c=None, tip=0):
    """Prices a cart exactly like quote() in core.js. lines: [{'id', 'qty'}]."""
    L, ST = R['L'], R['ST']
    rows = [(R['prods'][l['id']], l['qty'], unit(R['prods'][l['id']], R['deals'])) for l in lines if l['id'] in R['prods']]
    orig, sub = r2(sum(p['price'] * q for p, q, u in rows)), r2(sum(u * q for p, q, u in rows))
    fee = 0
    if method in ('delivery', 'shipping'):
        fee = 0 if sub >= ST[method]['free'] or not sub else ST[method]['fee']
    max_pts = 0
    if c and L['redeemPts'] > 0 and L['redeemVal'] > 0:
        max_pts = math.floor(min(c['points'] / L['redeemPts'], sub * L['maxPct'] / 100 / L['redeemVal'])) * L['redeemPts']
        if max_pts < L['minRedeem']:
            max_pts = 0
    used = max_pts if use_pts else 0
    pv = pts_val(used, L)
    tax = r2((sub - pv) * ST['tax'] / 100)
    tip_amt = r2(sub * tip / 100) if method == 'delivery' else 0
    mult = tier_of(c, L)['mult'] if c else 1
    bonus = sum(L['bonus'].get(str(p['id']), 0) * q for p, q, u in rows)
    return {'rows': rows, 'orig': orig, 'sub': sub, 'saved': r2(orig - sub), 'fee': fee, 'maxPts': max_pts, 'used': used, 'pv': pv,
            'tax': tax, 'tip': tip_amt, 'total': r2(sub - pv + tax + fee + tip_amt), 'earn': math.floor((sub - pv) * L['earn'] * mult) + bonus}


# ---------- orders ----------

def make_order(q, o, seq):
    order = {'id': f'#{seq}', 'items': [{'id': p['id'], 'name': p['brand'] + ' ' + p['name'], 'qty': n, 'price': u, 'orig': p['price']} for p, n, u in q['rows']],
             'sub': q['sub'], 'saved': q['saved'], 'ptsUsed': q['used'], 'pv': q['pv'], 'tax': q['tax'], 'fee': q['fee'], 'tip': q['tip'], 'total': q['total'],
             'earn': q['earn'] if o.get('cust') else 0, 'credited': False, 'idChecked': o['status'] == 'Completed',
             'history': [{'s': 'New', 't': o['created']}], 'picked': [], **o}
    fl = FLOW[o['method']]
    if o['status'] != 'New':
        i = fl.index(o['status']) if o['status'] in fl else 0
        order['history'] += [{'s': fl[k], 't': o['created'] + k * 25 * 60000} for k in range(1, i + 1)]
        if o['status'] == 'Cancelled':
            order['history'].append({'s': 'Cancelled', 't': o['created'] + 20 * 60000})
    return order


def credit(con, o, c, t=None):
    """Gives the customer the order's points once. Caller saves o and c."""
    if o['credited'] or not c:
        return
    c['points'] += o['earn']
    c['lifetime'] += o['earn']
    o['credited'] = True
    add_log(con, c['id'], o['earn'], f"Earned on order {o['id']}", t)


def place_order(con, c, b):
    """c: signed-in customer doc or None (guest). b: a validated OrderIn. Returns (order, guest key)."""
    R = rules(con)
    ST, m = R['ST'], b.method
    qty = {}
    for l in b.lines:
        qty[l.id] = qty.get(l.id, 0) + l.qty
    lines = [{'id': i, 'qty': n} for i, n in qty.items()]
    if not lines:
        raise Bad('Your cart is empty.')
    for l in lines:
        p = R['prods'].get(l['id'])
        if not p or p.get('visible') is False or p['stock'] < l['qty']:
            raise Bad((p['brand'] + ' ' + p['name'] if p else 'An item') + ' just sold out in the store. Please update your cart.', 409)
    q = quote(R, lines, m, b.usePts, c, b.tip)
    if m != 'pickup' and not ST[m]['on']:
        raise Bad(f'{m.title()} is turned off right now. Try pickup.')
    if m == 'delivery':
        if len(b.addr) < 6:
            raise Bad('Enter your street address.')
        if b.zip not in ST['delivery']['zips']:
            raise Bad('Enter a ZIP code we deliver to: ' + ', '.join(ST['delivery']['zips']) + '.')
        if q['sub'] < ST['delivery']['min']:
            raise Bad(f"Delivery needs at least {money(ST['delivery']['min'])} in items.")
    if m == 'shipping':
        if len(b.addr) < 6:
            raise Bad('Enter your full shipping address and ZIP code.')
        if b.state not in ST['shipping']['states']:
            raise Bad('We can’t ship to that state.')
    g = b.guest
    if not c:
        if not g or not g.name.strip():
            raise Bad('Enter your full name.')
        if len(''.join(ch for ch in g.phone if ch.isdigit())) < 10:
            raise Bad('Enter a 10-digit mobile number so we can text you updates.')
        if '@' not in g.email or '.' not in g.email.split('@')[-1]:
            raise Bad('Enter a valid email for your receipt.')
    if age_of((c and c.get('dob')) or b.dob) < 21:
        raise Bad('You must be 21 or older to buy alcohol.')

    for p, n, u in q['rows']:
        p['stock'] -= n
        set_doc(con, 'products', p)
    seq = kv(con, 'seq') + 1
    set_kv(con, 'seq', seq)
    o = make_order(q, {'cust': c['id'] if c else None, 'guest': None if c else g.model_dump(), 'method': m, 'status': 'New', 'created': now(),
                       'slot': 'Ships in 1–2 business days' if m == 'shipping' else b.slot, 'curbside': m == 'pickup' and b.curbside and ST['curbside'],
                       'addr': '' if m == 'pickup' else b.addr, 'zip': b.zip, 'channel': b.channel, 'card': b.card}, seq)
    key = secrets.token_urlsafe(16)
    insert_order(con, o, key)
    if c:
        if q['used']:
            c['points'] -= q['used']
            add_log(con, c['id'], -q['used'], f"Redeemed on order {o['id']}")
        c['dob'] = c.get('dob') or b.dob
        set_doc(con, 'customers', c)
    add_feed(con, f"New {b.channel} order {o['id']} · {money(o['total'])}")
    return o, key


def advance(con, o):
    fl = FLOW[o['method']]
    i = fl.index(o['status']) if o['status'] in fl else len(fl)
    if i >= len(fl) - 1:
        raise Bad('This order is already finished.')
    nx = fl[i + 1]
    if o['status'] == 'Preparing' and any(it['id'] not in o['picked'] for it in o['items']):
        raise Bad('Tick every item on the pick list first.')
    if nx == 'Completed' and o['method'] != 'shipping' and not o['idChecked']:
        raise Bad('Confirm the ID check before completing.')
    o['status'] = nx
    o['history'].append({'s': nx, 't': now()})
    if nx == 'Completed' and o['cust']:
        c = get_doc(con, 'customers', o['cust'])
        credit(con, o, c)
        if c:
            set_doc(con, 'customers', c)
    set_doc(con, 'orders', o)
    return nx


def cancel(con, o):
    if o['status'] in ('Completed', 'Cancelled'):
        raise Bad('This order can no longer be cancelled.')
    o['status'] = 'Cancelled'
    o['history'].append({'s': 'Cancelled', 't': now()})
    for it in o['items']:
        p = get_doc(con, 'products', it['id'])
        if p:
            p['stock'] += it['qty']
            set_doc(con, 'products', p)
    c = get_doc(con, 'customers', o['cust']) if o['ptsUsed'] and o['cust'] else None
    if c:
        c['points'] += o['ptsUsed']
        set_doc(con, 'customers', c)
        add_log(con, c['id'], o['ptsUsed'], f"Returned from cancelled order {o['id']}")
    add_feed(con, f"Order {o['id']} cancelled · stock returned")
    set_doc(con, 'orders', o)


# ---------- point of sale (simulated) ----------

def pos_tick():
    """Simulated register: one in-store sale. shortcut: random sales; replace with the real POS feed."""
    with db(True) as con:
        ps = [p for p in all_docs(con, 'products') if p['stock'] > 2]
        if ps:
            p = random.choice(ps)
            p['stock'] -= 1
            set_doc(con, 'products', p)
            add_feed(con, f"In-store sale: 1 × {p['brand']} {p['name']}")
        con.execute('DELETE FROM feed WHERE id NOT IN (SELECT id FROM feed ORDER BY t DESC, id DESC LIMIT 40)')
        set_kv(con, 'synced', now())


def pos_sync(con):
    ps = all_docs(con, 'products')
    for p in ps:
        if random.random() < .25 and p['stock'] > 0:
            p['stock'] = max(0, p['stock'] - 1 - math.floor(random.random() * 2))
    low = min(ps, key=lambda p: p['stock'])
    low['stock'] += 12
    for p in ps:
        set_doc(con, 'products', p)
    add_feed(con, f"Delivery received: 12 × {low['brand']} {low['name']}")
    set_kv(con, 'synced', now())


# ---------- demo data ----------

def seed(con):
    """Wipes the store and loads the sample catalog, customers and a month of order history."""
    for t in ('products', 'deals', 'customers', 'orders', 'points', 'feed', 'kv'):
        con.execute(f'DELETE FROM {t}')
    con.execute("DELETE FROM sessions WHERE who != 'admin'")
    R, t0, t = random.Random(42), today(), now()
    prods = {p['id']: dict(p) for p in SEED['catalog']}
    deals = [dict(id='d1', name='Whiskey Wednesday', target='cat:Whiskey', type='pct', val=15, start=add_days(t0, -3), end=add_days(t0, 4), active=True, banner=True),
             dict(id='d2', name='Rosé all day', target='p:3', type='pct', val=20, start=add_days(t0, -10), end=add_days(t0, 20), active=True, banner=False),
             dict(id='d3', name='Local beer weekend', target='cat:Beer', type='amt', val=2, start=add_days(t0, -1), end=add_days(t0, 5), active=True, banner=False),
             dict(id='d4', name='Margarita month', target='p:18', type='pct', val=12, start=add_days(t0, -5), end=add_days(t0, 25), active=True, banner=False),
             dict(id='d5', name='New Year bubbles', target='p:8', type='amt', val=10, start=add_days(t0, 8), end=add_days(t0, 18), active=True, banner=False)]
    L = dict(earn=1, redeemPts=100, redeemVal=5, minRedeem=100, maxPct=50, welcome=100, bonus={'10': 75, '30': 20, '25': 40, '13': 100},
             tiers=[dict(name='Classic', min=0, mult=1), dict(name='Gold', min=1000, mult=1.25), dict(name='Reserve', min=2500, mult=1.5)])
    ST = dict(name='Beer & Liquor Store', address='4622 Hypoluxo Road, Lake Worth Beach, FL 33463', phone='(561) 555-0100', open=9, close=22, tax=6.5,
              pickupMins=30, curbside=True, delivery=dict(on=True, zips=['33463', '33467', '33461', '33462', '33460', '33436'], fee=5.99, free=75, min=25),
              shipping=dict(on=True, states=['FL'], fee=14.99, free=150))
    custs = [dict(c, points=0, lifetime=0, joined=t - (400 - i * 30) * DAY, card='4242', dob=f'{1975 + i * 2}-0{1 + i % 9}-1{i % 9}')
             for i, c in enumerate(SEED['customers'])]
    rs, orders, seq = {'prods': prods, 'deals': deals, 'L': L, 'ST': ST}, [], 1000
    methods = ['pickup'] * 3 + ['delivery'] * 2 + ['shipping']
    for d in range(30, -1, -1):
        for k in range(6 if d == 0 else 2 + math.floor(R.random() * 5)):
            c, method, lines = R.choice(custs), R.choice(methods), []
            for _ in range(1 + math.floor(R.random() * 3)):
                p = R.choice(list(prods.values()))
                if not any(l['id'] == p['id'] for l in lines):
                    lines.append({'id': p['id'], 'qty': 1 if p['cat'] in ('Beer', 'Seltzer') else 1 + math.floor(R.random() * 2)})
            use = c['points'] >= 200 and R.random() < .3
            q = quote(rs, lines, method, use, c, 15 if method == 'delivery' else 0)
            when = datetime.now() - timedelta(days=d)
            when = when.replace(hour=max(10, when.hour - 6 + k) if d == 0 else 11 + math.floor(R.random() * 10),
                                minute=math.floor(R.random() * 60), second=0, microsecond=0)
            status = ['Completed', 'Completed', 'Ready for pickup', 'Preparing', 'New', 'New'][k] if d == 0 else 'Completed'
            if d == 0 and status == 'Ready for pickup' and method != 'pickup':
                status = 'Out for delivery' if method == 'delivery' else 'Shipped'
            if d > 0 and R.random() < .04:
                status = 'Cancelled'
            if status == 'Cancelled' and use:
                continue
            seq += 1
            o = make_order(q, dict(cust=c['id'], method=method, status=status, created=min(int(when.timestamp() * 1000), t - 60000 * (6 - k)),
                                   slot='ASAP' if method == 'pickup' else '2–4 pm' if method == 'delivery' else '',
                                   addr='' if method == 'pickup' else c['addr'], channel='app' if R.random() < .45 else 'web', card='4242'), seq)
            if q['used']:
                c['points'] -= q['used']
                add_log(con, c['id'], -q['used'], f"Redeemed on order {o['id']}", o['created'])
            if status == 'Completed':
                credit(con, o, c, o['created'] + 3 * 3_600_000)
            orders.append(o)
    for c in custs:
        if c['lifetime'] < 300:
            c['points'] += L['welcome']
            c['lifetime'] += L['welcome']
            add_log(con, c['id'], L['welcome'], 'Welcome bonus', c['joined'])
    pw = hash_pw('demo')  # shortcut: the demo accounts share one hash; real sign-ups each get their own salt
    for c in custs:
        insert_customer(con, c, pw)
    for p in prods.values():
        con.execute('INSERT INTO products(id, doc) VALUES(?, ?)', (p['id'], json.dumps(p)))
    for d in deals:
        con.execute('INSERT INTO deals(id, doc) VALUES(?, ?)', (d['id'], json.dumps(d)))
    for o in orders:
        insert_order(con, o, None)
    for k, v in dict(loyalty=L, settings=ST, seq=seq, synced=t).items():
        set_kv(con, k, v)
    for txt, ago in (('Delivery received: 24 × Northfrost Vodka', 900000), ('In-store sale: 1 × Old Harbor Kentucky Straight Bourbon', 420000),
                     ('In-store sale: 2 × Brick Lane West Coast IPA', 180000)):
        add_feed(con, txt, t - ago)
