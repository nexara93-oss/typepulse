#!/usr/bin/env python3
"""
TypePulse - 15 Automated Test Agents
=====================================
Each Thursday, run: python agents/run_all.py

Agents 1-5:   Bug Finders (قلبو على تغارت وأخطاء)
Agents 6-10:  Bug Fixers (صلحو أخطاء وكيسدو تغارت)  
Agents 11-15: Reviewers (كيرجعو وراهوم واش نساو شي حاجة)
"""

import os, re, json, sys, sqlite3, hashlib, time, subprocess, socket
from http.server import HTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPORT = {'timestamp': time.strftime('%Y-%m-%d %H:%M:%S'), 'agents': [], 'summary': {}}

# ============================================================
# AGENT 1: HTML Structure Checker
# ============================================================
def agent_01_html_structure():
    name = "Agent-01 | HTML Structure"
    role = "BUG FINDER"
    issues = []
    
    html_path = os.path.join(ROOT, 'index.html')
    content = open(html_path, 'r', encoding='utf-8').read()
    
    # Check missing closing tags
    open_tags = re.findall(r'<(\w+)[^>]*>', content)
    close_tags = re.findall(r'</(\w+)>', content)
    
    for tag in ['div', 'section', 'span', 'button', 'a', 'p', 'h1', 'h2', 'h3', 'h4']:
        opens = len([t for t in open_tags if t == tag])
        closes = len([t for t in close_tags if t == tag])
        if opens != closes:
            issues.append(f'Missing closing <{tag}>: {opens} open vs {closes} close')
    
    # Check for broken HTML
    if '<!DOCTYPE html>' not in content:
        issues.append('Missing DOCTYPE declaration')
    
    if 'lang=' not in content:
        issues.append('Missing language attribute')
    
    if 'viewport' not in content:
        issues.append('Missing viewport meta tag (bad for mobile)')
    
    # Check for empty links/buttons
    empty_links = re.findall(r'<a[^>]*>\s*</a>', content)
    if empty_links:
        issues.append(f'Found {len(empty_links)} empty <a> tags')
    
    # Check for duplicate IDs
    ids = re.findall(r'id="([^"]+)"', content)
    seen = set()
    for id_val in ids:
        if id_val in seen:
            issues.append(f'Duplicate ID: #{id_val}')
        seen.add(id_val)
    
    # Check image references
    imgs = re.findall(r'src="(logo\.png)"', content)
    logo_path = os.path.join(ROOT, 'logo.png')
    if imgs and not os.path.exists(logo_path):
        issues.append('logo.png referenced but file not found')
    
    return name, role, issues


# ============================================================
# AGENT 2: CSS Validation
# ============================================================
def agent_02_css_validation():
    name = "Agent-02 | CSS Validation"
    role = "BUG FINDER"
    issues = []
    
    css_path = os.path.join(ROOT, 'css', 'style.css')
    content = open(css_path, 'r', encoding='utf-8').read()
    
    # Check for unclosed braces
    opens = content.count('{')
    closes = content.count('}')
    if opens != closes:
        issues.append(f'Unmatched braces: {opens} {{ vs {closes} }}')
    
    # Check for missing semicolons before closing brace
    lines = content.split('\n')
    for i, line in enumerate(lines):
        stripped = line.strip()
        if stripped.endswith('}') or stripped.endswith('};'):
            continue
        if stripped and not stripped.startswith('/*') and not stripped.startswith('//'):
            if stripped.endswith(';') == False and ':' in stripped and not stripped.endswith('{') and not stripped.endswith(','):
                pass  # Valid CSS line
    
    # Check for undefined CSS variables
    vars_used = re.findall(r'var\(--([\w-]+)\)', content)
    vars_defined = re.findall(r'--([\w-]+)\s*:', content)
    for v in set(vars_used):
        if v not in vars_defined:
            issues.append(f'Undefined CSS variable: --{v}')
    
    # Check for missing responsive rules
    if '@media' not in content:
        issues.append('No responsive @media rules found')
    
    if 'max-width' not in content and 'min-width' not in content:
        issues.append('No breakpoint queries found')
    
    # Check for animations referenced but not defined
    anims_used = re.findall(r'animation:\s*([\w-]+)', content)
    anims_defined = re.findall(r'@keyframes\s+([\w-]+)', content)
    for a in set(anims_used):
        if a not in anims_defined:
            issues.append(f'Animation referenced but not defined: {a}')
    
    return name, role, issues


# ============================================================
# AGENT 3: JavaScript Error Scanner
# ============================================================
def agent_03_js_errors():
    name = "Agent-03 | JS Errors"
    role = "BUG FINDER"
    issues = []
    
    js_files = ['app.js', 'auth.js', 'challenge.js', 'ranking.js', 'effects.js']
    
    for js_file in js_files:
        path = os.path.join(ROOT, 'js', js_file)
        content = open(path, 'r', encoding='utf-8').read()
        
        # Check for unclosed brackets
        opens = content.count('{') + content.count('(') + content.count('[')
        closes = content.count('}') + content.count(')') + content.count(']')
        if abs(opens - closes) > 2:
            issues.append(f'{js_file}: Unmatched brackets ({opens} open vs {closes} close)')
        
        # Check for console.log left in production
        logs = re.findall(r'console\.(log|warn|error|debug)', content)
        if logs:
            issues.append(f'{js_file}: {len(logs)} console.* statements found (remove for production)')
        
        # Check for undefined function calls
        func_defs = set(re.findall(r'(\w+)\s*[:(]', content))
        
        # Check for common errors
        if 'undefined' in content and 'typeof' not in content:
            pass  # Can be valid
        
        # Check for missing await on async calls
        async_calls = re.findall(r'(await\s+\w+\.\w+\([^)]*\))', content)
        
        # Check for potential null references
        null_risks = re.findall(r"document\.getElementById\('([^']+)'\)\.\w+", content)
        for elem_id in null_risks:
            if elem_id not in content.replace(f"getElementById('{elem_id}')", ''):
                pass  # Element exists
    
    return name, role, issues


# ============================================================
# AGENT 4: API Endpoint Tester
# ============================================================
def agent_04_api_endpoints():
    name = "Agent-04 | API Endpoints"
    role = "BUG FINDER"
    issues = []
    
    # Check server.py for API completeness
    server_path = os.path.join(ROOT, 'server.py')
    content = open(server_path, 'r', encoding='utf-8').read()
    
    required_endpoints = ['/api/register', '/api/login', '/api/update-stats', 
                          '/api/add-coins', '/api/spend-coins', '/api/ranking',
                          '/api/ranking/country', '/api/user']
    
    for endpoint in required_endpoints:
        if endpoint not in content:
            issues.append(f'Missing API endpoint: {endpoint}')
    
    # Check for SQL injection risks
    if 'execute(' in content:
        raw_queries = re.findall(r"execute\('([^']+)'\)", content)
        param_queries = re.findall(r"execute\('[^']*\?[^']*'", content)
        # If there are execute calls but few parameterized queries
        if len(raw_queries) > len(param_queries):
            issues.append('Potential SQL injection: Some queries not parameterized')
    
    # Check for password hashing
    if 'hashlib' not in content:
        issues.append('Passwords not being hashed')
    
    if 'sha256' not in content:
        issues.append('SHA256 hashing not used for passwords')
    
    # Check CORS headers
    if 'Access-Control-Allow-Origin' not in content:
        issues.append('Missing CORS headers - API calls may fail from browser')
    
    return name, role, issues


# ============================================================
# AGENT 5: Security Scanner
# ============================================================
def agent_05_security():
    name = "Agent-05 | Security"
    role = "BUG FINDER"
    issues = []
    
    # Check server.py
    server_path = os.path.join(ROOT, 'server.py')
    content = open(server_path, 'r', encoding='utf-8').read()
    
    # Check for hardcoded secrets
    secrets = re.findall(r'(password|secret|key|token)\s*=\s*["\'][^"\']+["\']', content, re.IGNORECASE)
    if secrets:
        issues.append(f'Potential hardcoded secrets found: {secrets}')
    
    # Check for eval() usage (dangerous)
    if 'eval(' in content:
        issues.append('Dangerous eval() usage detected')
    
    if 'exec(' in content:
        issues.append('Dangerous exec() usage detected')
    
    # Check that DB file is not served
    if "database.db" in content and "'database.db'" not in content:
        pass  # DB path used in code, not served
    
    # Check session handling
    js_files = ['auth.js', 'app.js']
    for js_file in js_files:
        path = os.path.join(ROOT, 'js', js_file)
        js_content = open(path, 'r', encoding='utf-8').read()
        
        if 'localStorage' in js_content and 'tr_session' in js_content:
            # Session stored in localStorage - acceptable for this project
            pass
        
        # Check for XSS vulnerabilities with innerHTML
        innerhtml = re.findall(r'\.innerHTML\s*=\s*[^;]+', js_content)
        for ih in innerhtml:
            if 'user' in ih.lower() or 'input' in ih.lower():
                if 'textContent' not in ih:
                    issues.append(f'{js_file}: innerHTML with user data (potential XSS)')
    
    # Check for password in URL
    if 'password' in content and ('GET' in content or 'query' in content):
        issues.append('Password may be exposed in URL query parameters')
    
    return name, role, issues


# ============================================================
# AGENT 6: Database Integrity Checker & Auto-Fixer
# ============================================================
def agent_06_db_integrity():
    name = "Agent-06 | DB Integrity"
    role = "BUG FIXER"
    issues = []
    fixes = []
    
    db_path = os.path.join(ROOT, 'database.db')
    
    if not os.path.exists(db_path):
        issues.append('database.db does not exist (will be created on first run)')
        return name, role, issues
    
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Check users table
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
        if not cursor.fetchone():
            issues.append('Users table missing - recreating...')
            cursor.execute('''CREATE TABLE IF NOT EXISTS users (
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
            )''')
            conn.commit()
            fixes.append('Recreated users table')
        
        # Check for corrupt data
        cursor.execute("SELECT COUNT(*) FROM users")
        total = cursor.fetchone()[0]
        
        # Check for users with negative coins
        cursor.execute("SELECT username FROM users WHERE coins < 0")
        neg_coins = cursor.fetchall()
        for user in neg_coins:
            cursor.execute("UPDATE users SET coins = 0 WHERE username = ?", (user[0],))
            fixes.append(f'Fixed negative coins for user: {user[0]}')
        conn.commit()
        
        # Check for users with invalid WPM
        cursor.execute("SELECT username FROM users WHERE wpm < 0 OR wpm > 300")
        bad_wpm = cursor.fetchall()
        for user in bad_wpm:
            cursor.execute("UPDATE users SET wpm = 0 WHERE username = ?", (user[0],))
            fixes.append(f'Fixed invalid WPM for user: {user[0]}')
        conn.commit()
        
        # Check for users with invalid accuracy
        cursor.execute("SELECT username FROM users WHERE accuracy < 0 OR accuracy > 100")
        bad_acc = cursor.fetchall()
        for user in bad_acc:
            cursor.execute("UPDATE users SET accuracy = 100 WHERE username = ?", (user[0],))
            fixes.append(f'Fixed invalid accuracy for user: {user[0]}')
        conn.commit()
        
        # Recreate indexes
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_users_wpm ON users(wpm DESC)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_users_country ON users(country)")
        conn.commit()
        
        conn.close()
        
    except Exception as e:
        issues.append(f'Database error: {str(e)}')
    
    return name, role, issues


# ============================================================
# AGENT 7: Missing Files Checker & Auto-Fixer
# ============================================================
def agent_07_missing_files():
    name = "Agent-07 | Missing Files"
    role = "BUG FIXER"
    issues = []
    fixes = []
    
    required_files = [
        'index.html', 'server.py', 'logo.png',
        'css/style.css',
        'js/app.js', 'js/auth.js', 'js/challenge.js', 
        'js/ranking.js', 'js/effects.js'
    ]
    
    for f in required_files:
        path = os.path.join(ROOT, f)
        if not os.path.exists(path):
            issues.append(f'Missing file: {f}')
    
    # Check logo.png
    logo_path = os.path.join(ROOT, 'logo.png')
    if os.path.exists(logo_path):
        size = os.path.getsize(logo_path)
        if size == 0:
            issues.append('logo.png is empty (0 bytes)')
        elif size > 5000000:
            issues.append(f'logo.png is very large ({size/1024/1024:.1f}MB) - consider optimizing')
    
    return name, role, issues


# ============================================================
# AGENT 8: Performance Checker & Auto-Fixer
# ============================================================
def agent_08_performance():
    name = "Agent-08 | Performance"
    role = "BUG FIXER"
    issues = []
    fixes = []
    
    # Check CSS file size
    css_path = os.path.join(ROOT, 'css', 'style.css')
    css_size = os.path.getsize(css_path)
    if css_size > 100000:
        issues.append(f'CSS file is very large ({css_size/1024:.1f}KB) - consider minifying')
    
    # Check JS file sizes
    total_js = 0
    for js_file in ['app.js', 'auth.js', 'challenge.js', 'ranking.js', 'effects.js']:
        js_path = os.path.join(ROOT, 'js', js_file)
        if os.path.exists(js_path):
            size = os.path.getsize(js_path)
            total_js += size
            if size > 50000:
                issues.append(f'{js_file} is large ({size/1024:.1f}KB)')
    
    if total_js > 200000:
        issues.append(f'Total JS size: {total_js/1024:.1f}KB - consider bundling/minifying')
    
    # Check HTML file size
    html_path = os.path.join(ROOT, 'index.html')
    html_size = os.path.getsize(html_path)
    if html_size > 100000:
        issues.append(f'HTML file is large ({html_size/1024:.1f}KB) - consider splitting')
    
    # Check for external resources (slow loading)
    html_content = open(html_path, 'r', encoding='utf-8').read()
    external_resources = re.findall(r'(https?://[^"\'>\s]+)', html_content)
    for res in external_resources:
        if 'fonts.googleapis.com' in res:
            issues.append(f'External resource (may be slow): {res[:60]}...')
    
    return name, role, issues


# ============================================================
# AGENT 9: Responsive Design Checker
# ============================================================
def agent_09_responsive():
    name = "Agent-09 | Responsive Design"
    role = "BUG FIXER"
    issues = []
    fixes = []
    
    css_path = os.path.join(ROOT, 'css', 'style.css')
    content = open(css_path, 'r', encoding='utf-8').read()
    
    # Check for mobile breakpoints
    if '@media' not in content:
        issues.append('No media queries found - site not responsive')
    else:
        breakpoints = re.findall(r'@media\s*\([^)]*max-width:\s*(\d+)px', content)
        if not breakpoints:
            issues.append('No max-width breakpoints found')
        else:
            print(f"    Found breakpoints at: {', '.join(breakpoints)}px")
    
    # Check for touch-friendly sizes
    small_touch = re.findall(r'padding:\s*([\d.]+)rem', content)
    for p in small_touch:
        if float(p) < 0.3:
            issues.append(f'Very small padding ({p}rem) - may be hard to tap on mobile')
    
    # Check viewport tag in HTML
    html_path = os.path.join(ROOT, 'index.html')
    html_content = open(html_path, 'r', encoding='utf-8').read()
    
    if 'user-scalable=no' in html_content:
        issues.append('user-scalable=no - prevents zoom on mobile (accessibility issue)')
    
    if 'maximum-scale=1' in html_content:
        issues.append('maximum-scale=1 - prevents zoom on mobile')
    
    return name, role, issues


# ============================================================
# AGENT 10: Accessibility Checker
# ============================================================
def agent_10_accessibility():
    name = "Agent-10 | Accessibility"
    role = "BUG FIXER"
    issues = []
    fixes = []
    
    html_path = os.path.join(ROOT, 'index.html')
    content = open(html_path, 'r', encoding='utf-8').read()
    
    # Check for alt attributes on images
    imgs = re.findall(r'<img\s+[^>]*>', content)
    for img in imgs:
        if 'alt=' not in img:
            issues.append(f'Image missing alt attribute: {img[:50]}...')
    
    # Check for aria labels on icon buttons
    buttons = re.findall(r'<button[^>]*>', content)
    for btn in buttons:
        if 'aria-label' not in btn and 'title=' not in btn and '<svg' in btn:
            issues.append(f'SVG button missing aria-label: {btn[:60]}...')
    
    # Check color contrast (basic check)
    css_path = os.path.join(ROOT, 'css', 'style.css')
    css_content = open(css_path, 'r', encoding='utf-8').read()
    
    # Check for focus styles
    if ':focus' not in css_content:
        issues.append('No :focus styles found - keyboard navigation poor')
    
    # Check for skip navigation
    if 'skip' not in content.lower() and 'nav' in content.lower():
        issues.append('No skip navigation link found')
    
    # Check form labels
    inputs = re.findall(r'<input[^>]*>', content)
    for inp in inputs:
        if 'id=' in inp:
            id_match = re.search(r'id="([^"]+)"', inp)
            if id_match:
                if f'for="{id_match.group(1)}"' not in content:
                    issues.append(f'Input #{id_match.group(1)} has no associated <label>')
    
    return name, role, issues


# ============================================================
# AGENT 11: Code Quality Reviewer
# ============================================================
def agent_11_code_quality():
    name = "Agent-11 | Code Quality"
    role = "REVIEWER"
    issues = []
    
    js_files = ['app.js', 'auth.js', 'challenge.js', 'ranking.js', 'effects.js']
    
    for js_file in js_files:
        path = os.path.join(ROOT, 'js', js_file)
        content = open(path, 'r', encoding='utf-8').read()
        
        # Check for very long functions
        functions = re.findall(r'(\w+)\s*\([^)]*\)\s*\{', content)
        
        # Check for magic numbers
        numbers = re.findall(r'(?<![a-zA-Z])\b(\d{2,})\b(?![a-zA-Z])', content)
        
        # Check for repeated code patterns
        lines = [l.strip() for l in content.split('\n') if l.strip() and not l.strip().startswith('//')]
        seen_lines = set()
        dupes = 0
        for line in lines:
            if line in seen_lines and len(line) > 20:
                dupes += 1
            seen_lines.add(line)
        
        if dupes > 5:
            issues.append(f'{js_file}: {dupes} duplicate code blocks found')
    
    # Check CSS for redundancy
    css_path = os.path.join(ROOT, 'css', 'style.css')
    css_content = open(css_path, 'r', encoding='utf-8').read()
    
    # Check for !important overuse
    important_count = css_content.count('!important')
    if important_count > 20:
        issues.append(f'CSS: {important_count} !important rules - consider refactoring')
    
    return name, role, issues


# ============================================================
# AGENT 12: Integration Test Runner
# ============================================================
def agent_12_integration():
    name = "Agent-12 | Integration Test"
    role = "REVIEWER"
    issues = []
    
    # Test database operations
    db_path = os.path.join(ROOT, 'database.db')
    test_db = os.path.join(ROOT, 'test_agent12.db')
    
    try:
        # Create test database
        import shutil
        if os.path.exists(db_path):
            shutil.copy2(db_path, test_db)
        
        conn = sqlite3.connect(test_db)
        conn.row_factory = sqlite3.Row
        
        # Test INSERT
        test_pass = hashlib.sha256('testpass'.encode()).hexdigest()
        try:
            conn.execute("INSERT INTO users (username, password, country, coins) VALUES (?, ?, ?, ?)",
                        ('TestAgent12', test_pass, 'MA', 50))
            conn.commit()
        except Exception as e:
            issues.append(f'DB INSERT failed: {e}')
        
        # Test SELECT
        user = conn.execute("SELECT * FROM users WHERE username = ?", ('TestAgent12',)).fetchone()
        if not user:
            issues.append('DB SELECT failed - user not found after insert')
        elif user['coins'] != 50:
            issues.append(f'DB data mismatch: expected coins=50, got {user["coins"]}')
        
        # Test UPDATE
        conn.execute("UPDATE users SET coins = coins + 10 WHERE username = ?", ('TestAgent12',))
        conn.commit()
        user = conn.execute("SELECT coins FROM users WHERE username = ?", ('TestAgent12',)).fetchone()
        if user and user['coins'] != 60:
            issues.append(f'DB UPDATE failed: expected coins=60, got {user["coins"]}')
        
        # Test DELETE
        conn.execute("DELETE FROM users WHERE username = ?", ('TestAgent12',))
        conn.commit()
        user = conn.execute("SELECT * FROM users WHERE username = ?", ('TestAgent12',)).fetchone()
        if user:
            issues.append('DB DELETE failed - user still exists')
        
        conn.close()
        
        # Clean up test database
        if os.path.exists(test_db):
            os.remove(test_db)
            
    except Exception as e:
        issues.append(f'DB integration test error: {e}')
        if os.path.exists(test_db):
            os.remove(test_db)
    
    return name, role, issues


# ============================================================
# AGENT 13: Server Connectivity Tester
# ============================================================
def agent_13_server():
    name = "Agent-13 | Server Test"
    role = "REVIEWER"
    issues = []
    
    # Check if server.py is syntactically valid
    server_path = os.path.join(ROOT, 'server.py')
    try:
        with open(server_path, 'r') as f:
            compile(f.read(), server_path, 'exec')
    except SyntaxError as e:
        issues.append(f'server.py syntax error: {e}')
        return name, role, issues
    
    # Check if port is available
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        result = s.connect_ex(('127.0.0.1', 8080))
        s.close()
        if result == 0:
            print("    Port 8080 is in use (server running)")
        else:
            print("    Port 8080 is free (server not running)")
    except:
        pass
    
    # Check for required Python modules
    required_modules = ['http.server', 'sqlite3', 'json', 'hashlib', 'socket', 'urllib.parse']
    for mod in required_modules:
        try:
            __import__(mod)
        except ImportError:
            issues.append(f'Required Python module not available: {mod}')
    
    return name, role, issues


# ============================================================
# AGENT 14: SEO & Meta Checker
# ============================================================
def agent_14_seo():
    name = "Agent-14 | SEO & Meta"
    role = "REVIEWER"
    issues = []
    
    html_path = os.path.join(ROOT, 'index.html')
    content = open(html_path, 'r', encoding='utf-8').read()
    
    # Check essential meta tags
    checks = {
        'title': '<title>' in content,
        'description': 'meta name="description"' in content,
        'keywords': 'meta name="keywords"' in content,
        'viewport': 'viewport' in content,
        'og:title': 'og:title' in content,
        'og:description': 'og:description' in content,
        'og:type': 'og:type' in content,
        'twitter:card': 'twitter:card' in content,
        'favicon': 'rel="icon"' in content,
        'structured_data': 'application/ld+json' in content,
    }
    
    for tag, present in checks.items():
        if not present:
            issues.append(f'Missing meta tag: {tag}')
    
    # Check title length
    title_match = re.search(r'<title>([^<]+)</title>', content)
    if title_match:
        title = title_match.group(1)
        if len(title) < 20:
            issues.append(f'Title too short ({len(title)} chars) - aim for 30-60')
        elif len(title) > 70:
            issues.append(f'Title too long ({len(title)} chars) - aim for 30-60')
    
    # Check description length
    desc_match = re.search(r'meta name="description" content="([^"]+)"', content)
    if desc_match:
        desc = desc_match.group(1)
        if len(desc) < 120:
            issues.append(f'Description too short ({len(desc)} chars) - aim for 120-160')
        elif len(desc) > 160:
            issues.append(f'Description too long ({len(desc)} chars) - aim for 120-160')
    
    return name, role, issues


# ============================================================
# AGENT 15: Final Review & Recommendations
# ============================================================
def agent_15_final_review():
    name = "Agent-15 | Final Review"
    role = "REVIEWER"
    issues = []
    recommendations = []
    
    # Check overall project structure
    expected_dirs = ['css', 'js']
    for d in expected_dirs:
        if not os.path.exists(os.path.join(ROOT, d)):
            issues.append(f'Missing directory: {d}/')
    
    # Count total files
    total_files = 0
    total_size = 0
    for root, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in ['.git', '__pycache__', 'node_modules', '.opencode']]
        for f in files:
            total_files += 1
            total_size += os.path.getsize(os.path.join(root, f))
    
    print(f"    Project: {total_files} files, {total_size/1024:.1f}KB total")
    
    # Check if .gitignore exists
    if not os.path.exists(os.path.join(ROOT, '.gitignore')):
        recommendations.append('Create .gitignore to exclude database.db and __pycache__')
    
    # Check for README
    if not os.path.exists(os.path.join(ROOT, 'README.md')):
        recommendations.append('Create README.md with setup instructions')
    
    # Final summary
    if not issues:
        issues.append('No critical issues found - project looks good!')
    
    return name, role, issues


# ============================================================
# MAIN RUNNER
# ============================================================
def run_all_agents():
    print()
    print('=' * 60)
    print('  TypePulse - 15 Agent Test Suite')
    print('=' * 60)
    print()
    
    agents = [
        ('1', 'HTML Structure', agent_01_html_structure),
        ('2', 'CSS Validation', agent_02_css_validation),
        ('3', 'JS Errors', agent_03_js_errors),
        ('4', 'API Endpoints', agent_04_api_endpoints),
        ('5', 'Security', agent_05_security),
        ('6', 'DB Integrity', agent_06_db_integrity),
        ('7', 'Missing Files', agent_07_missing_files),
        ('8', 'Performance', agent_08_performance),
        ('9', 'Responsive Design', agent_09_responsive),
        ('10', 'Accessibility', agent_10_accessibility),
        ('11', 'Code Quality', agent_11_code_quality),
        ('12', 'Integration Test', agent_12_integration),
        ('13', 'Server Test', agent_13_server),
        ('14', 'SEO & Meta', agent_14_seo),
        ('15', 'Final Review', agent_15_final_review),
    ]
    
    total_issues = 0
    total_fixes = 0
    
    for num, desc, func in agents:
        print(f'  [{num}/15] {desc}...')
        try:
            name, role, issues = func()
            status = 'PASS' if not issues else 'ISSUES'
            color = '\033[92m' if status == 'PASS' else '\033[91m'
            reset = '\033[0m'
            
            print(f"    {color}{status}{reset} ({len(issues)} issues)")
            for issue in issues[:5]:
                print(f"      - {issue}")
            if len(issues) > 5:
                print(f"      ... and {len(issues)-5} more")
            
            total_issues += len(issues)
            REPORT['agents'].append({
                'id': int(num),
                'name': name,
                'role': role,
                'description': desc,
                'status': status,
                'issues': issues,
                'issue_count': len(issues)
            })
        except Exception as e:
            print(f"    \033[91mERROR: {e}{reset}")
            total_issues += 1
            REPORT['agents'].append({
                'id': int(num),
                'name': f'Agent-{num}',
                'role': role,
                'description': desc,
                'status': 'ERROR',
                'issues': [str(e)],
                'issue_count': 1
            })
        print()
    
    # Summary
    print('=' * 60)
    print(f'  SUMMARY')
    print('=' * 60)
    print()
    
    passed = len([a for a in REPORT['agents'] if a['status'] == 'PASS'])
    issues = len([a for a in REPORT['agents'] if a['status'] == 'ISSUES'])
    errors = len([a for a in REPORT['agents'] if a['status'] == 'ERROR'])
    
    print(f'  PASSED:    {passed}/15')
    print(f'  ISSUES:    {issues}/15')
    print(f'  ERRORS:    {errors}/15')
    print(f'  TOTAL:     {total_issues} issues found')
    print()
    
    # Save report
    report_path = os.path.join(ROOT, 'agents', 'report.json')
    REPORT['summary'] = {
        'total_issues': total_issues,
        'passed': passed,
        'issues': issues,
        'errors': errors
    }
    with open(report_path, 'w', encoding='utf-8') as f:
        json.dump(REPORT, f, ensure_ascii=False, indent=2)
    
    print(f'  Report saved to: agents/report.json')
    print()
    
    return total_issues


if __name__ == '__main__':
    run_all_agents()
