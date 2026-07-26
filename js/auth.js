// ========== AUTH MODULE ==========
const Auth = {
    currentUser: null,

    init() {
        this.bindEvents();
        this.checkSession();
    },

    bindEvents() {
        document.getElementById('btn-login-nav').addEventListener('click', () => {
            document.getElementById('page-main').classList.remove('active');
            document.getElementById('page-auth').classList.add('active');
            document.getElementById('auth-login').classList.add('active');
            document.getElementById('auth-register').classList.remove('active');
            document.getElementById('auth-error').textContent = '';
        });

        document.getElementById('show-register').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('auth-login').classList.remove('active');
            document.getElementById('auth-register').classList.add('active');
            document.getElementById('auth-error').textContent = '';
            this.clearRegisterForm();
        });

        document.getElementById('show-login').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('auth-register').classList.remove('active');
            document.getElementById('auth-login').classList.add('active');
            document.getElementById('auth-error').textContent = '';
        });

        document.getElementById('btn-login').addEventListener('click', () => this.login());
        document.getElementById('btn-register').addEventListener('click', () => this.register());
        document.getElementById('btn-logout').addEventListener('click', () => this.logout());

        document.getElementById('avatar-upload').addEventListener('click', (e) => {
            e.stopPropagation();
            document.getElementById('avatar-input').click();
        });

        document.getElementById('avatar-input').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const preview = document.getElementById('avatar-preview');
                preview.innerHTML = '<img src="' + ev.target.result + '" alt="avatar">';
                preview.dataset.img = ev.target.result;
            };
            reader.readAsDataURL(file);
        });

        document.getElementById('login-password').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.login();
        });
        document.getElementById('login-username').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.login();
        });
        document.getElementById('reg-username').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') document.getElementById('reg-password').focus();
        });
        document.getElementById('reg-password').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') document.getElementById('reg-password2').focus();
        });
        document.getElementById('reg-password2').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.register();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && document.getElementById('page-auth').classList.contains('active')) {
                this.closeAuth();
            }
        });
    },

    closeAuth() {
        document.getElementById('page-auth').classList.remove('active');
        document.getElementById('page-main').classList.add('active');
    },

    clearRegisterForm() {
        document.getElementById('reg-username').value = '';
        document.getElementById('reg-password').value = '';
        document.getElementById('reg-password2').value = '';
        document.getElementById('reg-country').selectedIndex = 0;
        const preview = document.getElementById('avatar-preview');
        preview.dataset.img = '';
        preview.innerHTML = '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg><span data-ar="اختر صورة" data-en="Choose photo">اختر صورة</span>';
    },

    checkSession() {
        const session = localStorage.getItem('tr_session');
        if (session) {
            try {
                const data = JSON.parse(session);
                this.fetchUser(data.username).then(user => {
                    if (user) {
                        this.currentUser = user;
                        this.showLoggedIn();
                    } else {
                        this.showLoggedOut();
                    }
                }).catch(() => {
                    this.showLoggedOut();
                });
            } catch (e) {
                this.showLoggedOut();
            }
        } else {
            this.showLoggedOut();
        }
    },

    async apiCall(url, method = 'GET', body = null) {
        const options = { method, headers: { 'Content-Type': 'application/json' } };
        if (body) options.body = JSON.stringify(body);
        const res = await fetch(url, options);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');
        return data;
    },

    async fetchUser(username) {
        try {
            const data = await this.apiCall('/api/user?username=' + encodeURIComponent(username));
            return data.user || null;
        } catch (e) {
            return null;
        }
    },

    showLoggedIn() {
        if (!this.currentUser) return;
        const u = this.currentUser;
        document.getElementById('btn-login-nav').style.display = 'none';
        document.getElementById('btn-logout').style.display = 'flex';
        document.getElementById('coin-display').style.display = 'flex';
        document.getElementById('nav-username').style.display = 'inline';
        document.getElementById('nav-username').textContent = u.username;
        document.getElementById('user-coins').textContent = u.coins;
        const avatarEl = document.getElementById('nav-avatar');
        avatarEl.style.display = 'flex';
        if (u.avatar) {
            avatarEl.innerHTML = '<img src="' + u.avatar + '" alt="' + u.username + '">';
        } else {
            avatarEl.textContent = u.username.charAt(0).toUpperCase();
        }
        const chAvatar = document.getElementById('ch-your-avatar');
        if (chAvatar) {
            chAvatar.style.display = 'flex';
            if (u.avatar) {
                chAvatar.innerHTML = '<img src="' + u.avatar + '" alt="' + u.username + '">';
            } else {
                chAvatar.textContent = u.username.charAt(0).toUpperCase();
            }
        }
        document.getElementById('ch-your-name').textContent = u.username;
    },

    showLoggedOut() {
        document.getElementById('btn-login-nav').style.display = 'inline-flex';
        document.getElementById('btn-logout').style.display = 'none';
        document.getElementById('coin-display').style.display = 'none';
        document.getElementById('nav-username').style.display = 'none';
        document.getElementById('nav-avatar').style.display = 'none';
    },

    async register() {
        try {
            const username = document.getElementById('reg-username').value.trim();
            const password = document.getElementById('reg-password').value;
            const password2 = document.getElementById('reg-password2').value;
            const country = document.getElementById('reg-country').value;
            const avatarEl = document.getElementById('avatar-preview');
            const avatar = (avatarEl.dataset && avatarEl.dataset.img) ? avatarEl.dataset.img : '';

            if (!username || username.length < 3) {
                return this.showError(this.getMsg('3 أحرف على الأقل', 'At least 3 characters'));
            }
            if (!password || password.length < 4) {
                return this.showError(this.getMsg('4 أحرف على الأقل', 'At least 4 characters'));
            }
            if (password !== password2) {
                return this.showError(this.getMsg('غير متطابقتين', 'Passwords do not match'));
            }
            if (!country) {
                return this.showError(this.getMsg('اختر دولتك', 'Select your country'));
            }

            const data = await this.apiCall('/api/register', 'POST', {
                username, password, country, avatar
            });

            this.currentUser = data.user;
            localStorage.setItem('tr_session', JSON.stringify({ username: username }));
            this.onLoginSuccess();
            Effects.confetti();
        } catch (e) {
            this.showError(e.message || this.getMsg('حدث خطأ', 'An error occurred'));
        }
    },

    async login() {
        try {
            const username = document.getElementById('login-username').value.trim();
            const password = document.getElementById('login-password').value;

            if (!username || !password) {
                return this.showError(this.getMsg('أدخل جميع البيانات', 'Enter all fields'));
            }

            const data = await this.apiCall('/api/login', 'POST', { username, password });

            this.currentUser = data.user;
            localStorage.setItem('tr_session', JSON.stringify({ username: username }));
            this.onLoginSuccess();
        } catch (e) {
            this.showError(e.message || this.getMsg('حدث خطأ', 'An error occurred'));
        }
    },

    onLoginSuccess() {
        document.getElementById('page-auth').classList.remove('active');
        document.getElementById('page-main').classList.add('active');
        this.showLoggedIn();
        Ranking.generateFakeData();
        Ranking.render();
    },

    async addCoins(amount) {
        if (!this.currentUser) return;
        try {
            const data = await this.apiCall('/api/add-coins', 'POST', {
                username: this.currentUser.username,
                amount: amount
            });
            this.currentUser = data.user;
            document.getElementById('user-coins').textContent = this.currentUser.coins;
        } catch (e) {
            this.currentUser.coins += amount;
            document.getElementById('user-coins').textContent = this.currentUser.coins;
        }
    },

    async spendCoins(amount) {
        if (!this.currentUser || this.currentUser.coins < amount) return false;
        try {
            await this.apiCall('/api/spend-coins', 'POST', {
                username: this.currentUser.username,
                amount: amount
            });
            this.currentUser.coins -= amount;
            document.getElementById('user-coins').textContent = this.currentUser.coins;
            return true;
        } catch (e) {
            return false;
        }
    },

    async updateStats(wpm, accuracy, won = false) {
        if (!this.currentUser) return;
        try {
            const data = await this.apiCall('/api/update-stats', 'POST', {
                username: this.currentUser.username,
                wpm: wpm,
                accuracy: accuracy,
                won: won
            });
            this.currentUser = data.user;
        } catch (e) {
            if (wpm > this.currentUser.bestWpm) this.currentUser.bestWpm = wpm;
            this.currentUser.wpm = wpm;
            this.currentUser.accuracy = accuracy;
            this.currentUser.gamesPlayed++;
        }
    },

    logout() {
        this.currentUser = null;
        localStorage.removeItem('tr_session');
        this.showLoggedOut();
        document.getElementById('login-username').value = '';
        document.getElementById('login-password').value = '';
    },

    showError(msg) {
        const el = document.getElementById('auth-error');
        el.textContent = msg;
        el.style.animation = 'none';
        el.offsetHeight;
        el.style.animation = 'fadeSlide 0.3s';
    },

    getMsg(ar, en) {
        try {
            if (typeof App !== 'undefined' && App.state) {
                return App.state.uiLang === 'ar' ? ar : en;
            }
        } catch (e) {}
        return ar;
    },

    getCountryFlag(code) {
        const flags = {
            'MA': '\u{1F1F2}\u{1F1E6}', 'US': '\u{1F1FA}\u{1F1F8}', 'RU': '\u{1F1F7}\u{1F1FA}',
            'SA': '\u{1F1F8}\u{1F1E6}', 'EG': '\u{1F1EA}\u{1F1EC}', 'FR': '\u{1F1EB}\u{1F1F7}',
            'BR': '\u{1F1E7}\u{1F1F7}', 'DE': '\u{1F1E9}\u{1F1EA}', 'JP': '\u{1F1EF}\u{1F1F5}',
            'TR': '\u{1F1F9}\u{1F1F7}', 'GB': '\u{1F1EC}\u{1F1E7}', 'IN': '\u{1F1EE}\u{1F1F3}',
            'CN': '\u{1F1E8}\u{1F1F3}', 'MX': '\u{1F1F2}\u{1F1FD}', 'IT': '\u{1F1EE}\u{1F1F9}',
            'KR': '\u{1F1F0}\u{1F1F7}', 'CA': '\u{1F1E8}\u{1F1E6}', 'AU': '\u{1F1E6}\u{1F1FA}',
            'AR': '\u{1F1E6}\u{1F1F7}', 'DZ': '\u{1F1E9}\u{1F1FF}', 'TN': '\u{1F1F9}\u{1F1F3}',
            'IQ': '\u{1F1EE}\u{1F1E6}', 'AE': '\u{1F1E6}\u{1F1EA}'
        };
        return flags[code] || '\u{1F30D}';
    },

    getCountryName(code) {
        const names = {
            'MA': 'Morocco', 'US': 'USA', 'RU': 'Russia',
            'SA': 'Saudi Arabia', 'EG': 'Egypt', 'FR': 'France',
            'BR': 'Brazil', 'DE': 'Germany', 'JP': 'Japan',
            'TR': 'Turkey', 'GB': 'UK', 'IN': 'India',
            'CN': 'China', 'MX': 'Mexico', 'IT': 'Italy',
            'KR': 'South Korea', 'CA': 'Canada', 'AU': 'Australia',
            'AR': 'Argentina', 'DZ': 'Algeria', 'TN': 'Tunisia',
            'IQ': 'Iraq', 'AE': 'UAE'
        };
        return names[code] || code;
    }
};
