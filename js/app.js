// ========== MAIN APP ==========
const App = {
    state: {
        textLang: 'ar',
        uiLang: 'ar',
        theme: 'dark',
        duration: 30,
        timeLeft: 30,
        timer: null,
        isRunning: false,
        isFinished: false,
        currentText: '',
        typedText: '',
        startTime: null,
        correctChars: 0,
        incorrectChars: 0,
        totalTyped: 0
    },

    init() {
        Auth.init();
        Challenge.init();
        Effects.init();
        this.bindEvents();
        this.loadTheme();
        this.loadLang();
    },

    get textLang() { return this.state.textLang; },

    bindEvents() {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
                document.querySelectorAll('.content').forEach(c => c.classList.remove('active'));
                document.getElementById('content-' + link.dataset.page).classList.add('active');
                if (link.dataset.page === 'ranking') Ranking.render();
            });
        });

        document.getElementById('btn-theme').addEventListener('click', () => this.toggleTheme());
        document.getElementById('btn-lang').addEventListener('click', () => this.toggleLang());

        document.querySelectorAll('.pill[data-time]').forEach(pill => {
            pill.addEventListener('click', () => {
                document.querySelectorAll('.pill[data-time]').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                this.state.duration = parseInt(pill.dataset.time);
                this.resetTest();
            });
        });

        document.querySelectorAll('.text-lang').forEach(pill => {
            pill.addEventListener('click', () => {
                document.querySelectorAll('.text-lang').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                this.state.textLang = pill.dataset.tl;
                this.resetTest();
            });
        });

        document.getElementById('typing-input').addEventListener('input', () => this.handleInput());
        document.getElementById('btn-reset').addEventListener('click', () => this.resetTest());

        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                this.resetTest();
            }
        });

        this.resetTest();
    },

    // ========== THEME ==========
    toggleTheme() {
        this.state.theme = this.state.theme === 'dark' ? 'light' : 'dark';
        this.applyTheme();
        localStorage.setItem('tr_theme', this.state.theme);
    },

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.state.theme);
        const sunIcon = document.querySelector('#btn-theme .icon-sun');
        const moonIcon = document.querySelector('#btn-theme .icon-moon');
        if (this.state.theme === 'dark') {
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
        } else {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
        }
    },

    loadTheme() {
        const saved = localStorage.getItem('tr_theme') || 'dark';
        this.state.theme = saved;
        this.applyTheme();
    },

    // ========== LANGUAGE ==========
    toggleLang() {
        this.state.uiLang = this.state.uiLang === 'ar' ? 'en' : 'ar';
        this.applyLang();
        localStorage.setItem('tr_lang', this.state.uiLang);
    },

    applyLang() {
        const isAr = this.state.uiLang === 'ar';
        document.documentElement.lang = isAr ? 'ar' : 'en';
        document.documentElement.dir = isAr ? 'rtl' : 'ltr';
        document.getElementById('lang-label').textContent = isAr ? 'EN' : 'عر';

        document.querySelectorAll('[data-ar]').forEach(el => {
            el.textContent = isAr ? el.dataset.ar : el.dataset.en;
        });

        document.querySelectorAll('[data-placeholder-ar]').forEach(el => {
            el.placeholder = isAr ? el.dataset.placeholderAr : el.dataset.placeholderEn;
        });

        document.title = isAr ? 'TypePulse - اختبار سرعة الكتابة مجاناً' : 'TypePulse - Free Typing Speed Test';
    },

    loadLang() {
        const saved = localStorage.getItem('tr_lang') || 'ar';
        this.state.uiLang = saved;
        this.applyLang();
    },

    // ========== TEXT ==========
    getRandomText() {
        const texts = TEXTS[this.state.textLang];
        return texts[Math.floor(Math.random() * texts.length)];
    },

    renderText() {
        const display = document.getElementById('text-display');
        display.innerHTML = '';
        this.state.currentText.split('').forEach((char, i) => {
            const span = document.createElement('span');
            span.classList.add('char');
            span.textContent = char;
            if (i === 0) span.classList.add('current');
            display.appendChild(span);
        });
    },

    startTest() {
        if (this.state.isRunning) return;
        this.state.isRunning = true;
        this.state.isFinished = false;
        this.state.startTime = Date.now();
        this.state.timer = setInterval(() => this.tick(), 1000);
        document.getElementById('typing-input').focus();
    },

    tick() {
        this.state.timeLeft--;
        document.getElementById('live-timer').textContent = this.state.timeLeft;

        if (this.state.timeLeft <= 10) {
            document.getElementById('live-timer').style.color = 'var(--red)';
        }

        this.updateLiveStats();

        if (this.state.timeLeft <= 0) {
            this.endTest();
        }
    },

    handleInput() {
        if (this.state.isFinished) return;
        if (!this.state.isRunning) this.startTest();

        const input = document.getElementById('typing-input').value;
        this.state.typedText = input;
        this.state.totalTyped = input.length;
        this.state.correctChars = 0;
        this.state.incorrectChars = 0;

        const chars = document.getElementById('text-display').querySelectorAll('.char');
        let prevCorrect = this.state.correctChars;

        chars.forEach((charEl, i) => {
            charEl.classList.remove('correct', 'incorrect', 'current');
            if (i < input.length) {
                if (input[i] === this.state.currentText[i]) {
                    charEl.classList.add('correct');
                    this.state.correctChars++;
                } else {
                    charEl.classList.add('incorrect');
                    this.state.incorrectChars++;
                }
            } else if (i === input.length) {
                charEl.classList.add('current');
            }
        });

        if (this.state.correctChars > prevCorrect) {
            Effects.typeSound();
        } else if (this.state.totalTyped > 0 && this.state.incorrectChars > 0) {
            Effects.errorSound();
        }

        this.updateLiveStats();

        const display = document.getElementById('text-display');
        const currentChar = display.querySelector('.char.current');
        if (currentChar) {
            const rect = currentChar.getBoundingClientRect();
            const displayRect = display.getBoundingClientRect();
            if (rect.bottom > displayRect.bottom - 20) {
                display.scrollTop += 40;
            }
        }

        if (input.length >= this.state.currentText.length - 5) {
            const newText = this.getRandomText();
            this.state.currentText += ' ' + newText;
            const fragment = document.createDocumentFragment();
            (' ' + newText).split('').forEach(char => {
                const span = document.createElement('span');
                span.classList.add('char');
                span.textContent = char;
                fragment.appendChild(span);
            });
            display.appendChild(fragment);
        }

        const progress = Math.min((this.state.correctChars / (this.state.currentText.length)) * 100, 100);
        document.getElementById('progress-bar').style.width = progress + '%';
    },

    updateLiveStats() {
        const elapsed = this.state.startTime ? (Date.now() - this.state.startTime) / 1000 / 60 : 0;
        const wordsTyped = this.state.correctChars / 5;
        const wpm = elapsed > 0 ? Math.round(wordsTyped / elapsed) : 0;
        document.getElementById('live-wpm').textContent = wpm;

        const acc = this.state.totalTyped > 0
            ? Math.round((this.state.correctChars / this.state.totalTyped) * 100)
            : 100;
        document.getElementById('live-accuracy').textContent = acc + '%';
        document.getElementById('live-errors').textContent = this.state.incorrectChars;
    },

    async endTest() {
        this.state.isRunning = false;
        this.state.isFinished = true;
        clearInterval(this.state.timer);
        document.getElementById('typing-input').disabled = true;

        const elapsed = this.state.duration / 60;
        const wordsTyped = this.state.correctChars / 5;
        const wpm = Math.round(wordsTyped / elapsed);
        const acc = this.state.totalTyped > 0
            ? Math.round((this.state.correctChars / this.state.totalTyped) * 100)
            : 100;

        let reward = 0;
        if (wpm >= 80) reward = 15;
        else if (wpm >= 60) reward = 10;
        else if (wpm >= 40) reward = 5;
        else reward = 2;

        if (reward > 0) await Auth.addCoins(reward);
        await Auth.updateStats(wpm, acc);

        document.getElementById('final-wpm').textContent = wpm;
        document.getElementById('final-accuracy').textContent = acc + '%';
        document.getElementById('final-correct').textContent = Math.round(wordsTyped);
        document.getElementById('final-errors').textContent = this.state.incorrectChars;
        document.getElementById('reward-amount').textContent = '+' + reward;
        document.getElementById('results-card').classList.add('show');

        this.saveBestScore(wpm, acc);
        document.getElementById('typing-input').disabled = false;

        if (wpm >= 60) Effects.confetti();
    },

    saveBestScore(wpm, acc) {
        const stored = JSON.parse(localStorage.getItem('tr_best') || '{}');
        if (!stored.wpm || wpm > stored.wpm) {
            localStorage.setItem('tr_best', JSON.stringify({ wpm, accuracy: acc }));
        }
        this.loadBestScore();
    },

    loadBestScore() {
        const stored = JSON.parse(localStorage.getItem('tr_best') || '{}');
        document.getElementById('best-wpm').textContent = stored.wpm || 0;
        document.getElementById('best-acc').textContent = (stored.accuracy || 0) + '%';
    },

    resetTest() {
        clearInterval(this.state.timer);
        this.state.isRunning = false;
        this.state.isFinished = false;
        this.state.timeLeft = this.state.duration;
        this.state.typedText = '';
        this.state.correctChars = 0;
        this.state.incorrectChars = 0;
        this.state.totalTyped = 0;

        document.getElementById('live-timer').textContent = this.state.timeLeft;
        document.getElementById('live-timer').style.color = '';
        document.getElementById('live-wpm').textContent = '0';
        document.getElementById('live-accuracy').textContent = '100%';
        document.getElementById('live-errors').textContent = '0';
        document.getElementById('typing-input').value = '';
        document.getElementById('typing-input').disabled = false;
        document.getElementById('results-card').classList.remove('show');
        document.getElementById('progress-bar').style.width = '0%';

        this.state.currentText = this.getRandomText();
        this.renderText();
        document.getElementById('typing-input').focus();
        this.loadBestScore();
    }
};

// ========== START ==========
document.addEventListener('DOMContentLoaded', () => App.init());
