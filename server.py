import http.server
import json
import sqlite3
import os
import hashlib
import socket
import urllib.parse
import threading
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'database.db')
STATIC_DIR = os.path.dirname(os.path.abspath(__file__))

MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
}

def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn

def init_db():
    conn = get_db()
    conn.executescript('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            country TEXT NOT NULL DEFAULT '',
            avatar TEXT NOT NULL DEFAULT '',
            coins INTEGER NOT NULL DEFAULT 50,
            wpm INTEGER NOT NULL DEFAULT 0,
            accuracy INTEGER NOT NULL DEFAULT 0,
            best_wpm INTEGER NOT NULL DEFAULT 0,
            games_played INTEGER NOT NULL DEFAULT 0,
            challenges_won INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
        CREATE INDEX IF NOT EXISTS idx_users_wpm ON users(wpm DESC);
        CREATE INDEX IF NOT EXISTS idx_users_country ON users(country);
    ''')
    conn.commit()
    conn.close()

def hash_password(password):
    return hashlib.sha256(password.encode('utf-8')).hexdigest()

def user_to_dict(row):
    return {
        'id': row['id'],
        'username': row['username'],
        'country': row['country'],
        'avatar': row['avatar'],
        'coins': row['coins'],
        'wpm': row['wpm'],
        'accuracy': row['accuracy'],
        'bestWpm': row['best_wpm'],
        'gamesPlayed': row['games_played'],
        'challengesWon': row['challenges_won'],
        'createdAt': row['created_at']
    }

def read_body(handler):
    length = int(handler.headers.get('Content-Length', 0))
    if length == 0:
        return {}
    body = handler.rfile.read(length)
    return json.loads(body.decode('utf-8'))

def send_json(handler, data, status=200):
    response = json.dumps(data, ensure_ascii=False)
    handler.send_response(status)
    handler.send_header('Content-Type', 'application/json; charset=utf-8')
    handler.send_header('Access-Control-Allow-Origin', '*')
    handler.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
    handler.send_header('Access-Control-Allow-Headers', 'Content-Type')
    handler.end_headers()
    handler.wfile.write(response.encode('utf-8'))

def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return '127.0.0.1'


class APIHandler(http.server.SimpleHTTPRequestHandler):

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == '/api/register':
            return self.handle_register()
        elif path == '/api/login':
            return self.handle_login()
        elif path == '/api/update-stats':
            return self.handle_update_stats()
        elif path == '/api/add-coins':
            return self.handle_add_coins()
        elif path == '/api/spend-coins':
            return self.handle_spend_coins()
        else:
            send_json(self, {'error': 'Not found'}, 404)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == '/api/ranking':
            return self.handle_get_ranking()
        elif path == '/api/ranking/country':
            query = urllib.parse.parse_qs(parsed.query)
            country = query.get('country', ['MA'])[0]
            return self.handle_get_country_ranking(country)
        elif path == '/api/user':
            query = urllib.parse.parse_qs(parsed.query)
            username = query.get('username', [''])[0]
            return self.handle_get_user(username)
        else:
            return super().do_GET()

    def translate_path(self, path):
        path = super().translate_path(path)
        if os.path.isdir(path):
            index = os.path.join(path, 'index.html')
            if os.path.exists(index):
                return index
        return path

    # ========== REGISTER ==========
    def handle_register(self):
        try:
            body = read_body(self)
            username = body.get('username', '').strip()
            password = body.get('password', '')
            country = body.get('country', '')
            avatar = body.get('avatar', '')

            if not username or len(username) < 3:
                return send_json(self, {'error': 'Username must be at least 3 characters'}, 400)
            if not password or len(password) < 4:
                return send_json(self, {'error': 'Password must be at least 4 characters'}, 400)
            if not country:
                return send_json(self, {'error': 'Select your country'}, 400)

            conn = get_db()
            existing = conn.execute('SELECT id FROM users WHERE LOWER(username) = LOWER(?)', (username,)).fetchone()
            if existing:
                conn.close()
                return send_json(self, {'error': 'Username already taken'}, 400)

            hashed = hash_password(password)
            cursor = conn.execute(
                'INSERT INTO users (username, password, country, avatar, coins) VALUES (?, ?, ?, ?, 50)',
                (username, hashed, country, avatar)
            )
            conn.commit()
            user = conn.execute('SELECT * FROM users WHERE id = ?', (cursor.lastrowid,)).fetchone()
            conn.close()

            print(f'  [+] New user: {username} ({country})')
            send_json(self, {'user': user_to_dict(user), 'message': 'Account created'})
        except Exception as e:
            send_json(self, {'error': str(e)}, 500)

    # ========== LOGIN ==========
    def handle_login(self):
        try:
            body = read_body(self)
            username = body.get('username', '').strip()
            password = body.get('password', '')

            if not username or not password:
                return send_json(self, {'error': 'Enter all fields'}, 400)

            conn = get_db()
            user = conn.execute('SELECT * FROM users WHERE LOWER(username) = LOWER(?)', (username,)).fetchone()
            conn.close()

            if not user:
                return send_json(self, {'error': 'User not found'}, 404)

            hashed = hash_password(password)
            if user['password'] != hashed:
                return send_json(self, {'error': 'Wrong password'}, 401)

            print(f'  [*] Login: {username}')
            send_json(self, {'user': user_to_dict(user)})
        except Exception as e:
            send_json(self, {'error': str(e)}, 500)

    # ========== UPDATE STATS ==========
    def handle_update_stats(self):
        try:
            body = read_body(self)
            username = body.get('username', '')
            wpm = body.get('wpm', 0)
            accuracy = body.get('accuracy', 0)
            won = body.get('won', False)

            conn = get_db()
            user = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
            if not user:
                conn.close()
                return send_json(self, {'error': 'User not found'}, 404)

            new_best = max(user['best_wpm'], wpm)
            challenges_won = user['challenges_won'] + (1 if won else 0)

            conn.execute('''
                UPDATE users SET wpm = ?, accuracy = ?, best_wpm = ?,
                games_played = games_played + 1, challenges_won = ?
                WHERE username = ?
            ''', (wpm, accuracy, new_best, challenges_won, username))
            conn.commit()

            updated = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
            conn.close()

            send_json(self, {'user': user_to_dict(updated)})
        except Exception as e:
            send_json(self, {'error': str(e)}, 500)

    # ========== ADD COINS ==========
    def handle_add_coins(self):
        try:
            body = read_body(self)
            username = body.get('username', '')
            amount = body.get('amount', 0)

            conn = get_db()
            conn.execute('UPDATE users SET coins = coins + ? WHERE username = ?', (amount, username))
            conn.commit()
            user = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
            conn.close()

            if not user:
                return send_json(self, {'error': 'User not found'}, 404)

            send_json(self, {'user': user_to_dict(user)})
        except Exception as e:
            send_json(self, {'error': str(e)}, 500)

    # ========== SPEND COINS ==========
    def handle_spend_coins(self):
        try:
            body = read_body(self)
            username = body.get('username', '')
            amount = body.get('amount', 0)

            conn = get_db()
            user = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
            if not user:
                conn.close()
                return send_json(self, {'error': 'User not found'}, 404)

            if user['coins'] < amount:
                conn.close()
                return send_json(self, {'error': 'Not enough coins'}, 400)

            conn.execute('UPDATE users SET coins = coins - ? WHERE username = ?', (amount, username))
            conn.commit()

            updated = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
            conn.close()

            send_json(self, {'user': user_to_dict(updated)})
        except Exception as e:
            send_json(self, {'error': str(e)}, 500)

    # ========== GET RANKING ==========
    def handle_get_ranking(self):
        try:
            conn = get_db()
            rows = conn.execute('SELECT * FROM users ORDER BY wpm DESC LIMIT 100').fetchall()
            conn.close()
            send_json(self, {'ranking': [user_to_dict(r) for r in rows]})
        except Exception as e:
            send_json(self, {'error': str(e)}, 500)

    # ========== GET COUNTRY RANKING ==========
    def handle_get_country_ranking(self, country):
        try:
            conn = get_db()
            rows = conn.execute(
                'SELECT * FROM users WHERE country = ? ORDER BY wpm DESC LIMIT 50',
                (country,)
            ).fetchall()
            conn.close()
            send_json(self, {'ranking': [user_to_dict(r) for r in rows]})
        except Exception as e:
            send_json(self, {'error': str(e)}, 500)

    # ========== GET USER ==========
    def handle_get_user(self, username):
        try:
            conn = get_db()
            user = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
            conn.close()

            if not user:
                return send_json(self, {'error': 'User not found'}, 404)

            send_json(self, {'user': user_to_dict(user)})
        except Exception as e:
            send_json(self, {'error': str(e)}, 500)

    def log_message(self, format, *args):
        pass


if __name__ == '__main__':
    init_db()
    PORT = int(os.environ.get('PORT', 8080))
    local_ip = get_local_ip()

    server = http.server.HTTPServer(('0.0.0.0', PORT), APIHandler)

    print()
    print('=' * 55)
    print('   TypePulse Server')
    print('=' * 55)
    print()
    print(f'  Local:   http://localhost:{PORT}')
    print(f'  Network: http://{local_ip}:{PORT}')
    print()
    print(f'  Database: {DB_PATH}')
    print()
    print('-' * 55)
    print('  Share the Network URL with devices on the same WiFi')
    print('  Press Ctrl+C to stop the server')
    print('-' * 55)
    print()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n  Server stopped.')
        server.server_close()
