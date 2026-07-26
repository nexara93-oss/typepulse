// ========== CHALLENGE MODULE ==========
const Challenge = {
    isActive: false,
    timer: null,
    timeLeft: 30,
    duration: 30,
    currentText: '',
    correctChars: 0,
    incorrectChars: 0,
    totalTyped: 0,
    startTime: null,
    oppTimer: null,
    oppWpm: 0,
    oppProgress: 0,
    oppErrors: 0,
    oppFinished: false,
    oppInterval: null,

    // Human-like opponent profiles with realistic typing behaviors
    opponents: [
        { name: 'ShadowRacer', baseWpm: 42, consistency: 0.82, typoRate: 0.07, burstChance: 0.15, pauseChance: 0.08, country: 'US' },
        { name: 'NightOwl', baseWpm: 53, consistency: 0.88, typoRate: 0.05, burstChance: 0.12, pauseChance: 0.06, country: 'GB' },
        { name: 'CyberWolf', baseWpm: 61, consistency: 0.78, typoRate: 0.09, burstChance: 0.18, pauseChance: 0.1, country: 'DE' },
        { name: 'PixelStorm', baseWpm: 38, consistency: 0.72, typoRate: 0.11, burstChance: 0.1, pauseChance: 0.12, country: 'JP' },
        { name: 'TurboNinja', baseWpm: 68, consistency: 0.86, typoRate: 0.06, burstChance: 0.2, pauseChance: 0.05, country: 'KR' },
        { name: 'BlazeRunner', baseWpm: 47, consistency: 0.8, typoRate: 0.08, burstChance: 0.14, pauseChance: 0.09, country: 'BR' },
        { name: 'IronKeys', baseWpm: 57, consistency: 0.85, typoRate: 0.05, burstChance: 0.16, pauseChance: 0.07, country: 'RU' },
        { name: 'NeonStrike', baseWpm: 33, consistency: 0.68, typoRate: 0.13, burstChance: 0.08, pauseChance: 0.14, country: 'IN' },
        { name: 'VoltTyper', baseWpm: 73, consistency: 0.91, typoRate: 0.04, burstChance: 0.22, pauseChance: 0.04, country: 'FR' },
        { name: 'StormBreaker', baseWpm: 45, consistency: 0.76, typoRate: 0.1, burstChance: 0.12, pauseChance: 0.11, country: 'TR' },
        { name: 'FrostByte', baseWpm: 55, consistency: 0.83, typoRate: 0.06, burstChance: 0.14, pauseChance: 0.08, country: 'CA' },
        { name: 'PhoenixType', baseWpm: 65, consistency: 0.88, typoRate: 0.05, burstChance: 0.18, pauseChance: 0.06, country: 'AU' },
        { name: 'TitanKey', baseWpm: 40, consistency: 0.74, typoRate: 0.12, burstChance: 0.1, pauseChance: 0.13, country: 'EG' },
        { name: 'RogueFingers', baseWpm: 50, consistency: 0.81, typoRate: 0.07, burstChance: 0.15, pauseChance: 0.09, country: 'SA' },
        { name: 'AceRacer', baseWpm: 60, consistency: 0.87, typoRate: 0.05, burstChance: 0.17, pauseChance: 0.07, country: 'MA' },
        { name: 'SwiftBlade', baseWpm: 36, consistency: 0.7, typoRate: 0.13, burstChance: 0.09, pauseChance: 0.15, country: 'MX' },
        { name: 'DarkMatter', baseWpm: 70, consistency: 0.9, typoRate: 0.04, burstChance: 0.21, pauseChance: 0.05, country: 'IT' },
        { name: 'QuickSilver', baseWpm: 54, consistency: 0.82, typoRate: 0.07, burstChance: 0.13, pauseChance: 0.08, country: 'AR' },
        { name: 'ByteMaster', baseWpm: 43, consistency: 0.77, typoRate: 0.09, burstChance: 0.11, pauseChance: 0.1, country: 'TN' },
        { name: 'NovaPulse', baseWpm: 62, consistency: 0.85, typoRate: 0.06, burstChance: 0.16, pauseChance: 0.07, country: 'DZ' }
    ],

    init() {
        document.getElementById('btn-start-challenge').addEventListener('click', () => this.startChallenge());
        document.getElementById('btn-ch-again').addEventListener('click', () => this.resetChallenge());
        document.getElementById('ch-typing-input').addEventListener('input', () => this.handleInput());

        document.querySelectorAll('.chall-time').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.chall-time').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.duration = parseInt(btn.dataset.chtime);
                this.timeLeft = this.duration;
            });
        });
    },

    selectOpponent() {
        const opp = this.opponents[Math.floor(Math.random() * this.opponents.length)];
        const variance = (Math.random() - 0.5) * 12;
        return {
            ...opp,
            currentWpm: Math.max(18, opp.baseWpm + variance),
            currentTypoRate: Math.max(0.02, opp.typoRate + (Math.random() - 0.5) * 0.04),
            isBursting: false,
            burstTimer: 0,
            isPaused: false,
            pauseTimer: 0,
            fatigueFactor: 0
        };
    },

    async startChallenge() {
        if (!Auth.currentUser) {
            const msg = App.state.uiLang === 'ar' ? 'سجّل دخول أولاً!' : 'Sign in first!';
            alert(msg);
            document.getElementById('page-main').classList.remove('active');
            document.getElementById('page-auth').classList.add('active');
            document.getElementById('auth-login').classList.add('active');
            return;
        }

        if (Auth.currentUser.coins < 10) {
            const msg = App.state.uiLang === 'ar' ? 'ما كفاكش العملات! (10)' : 'Not enough coins! (10)';
            alert(msg);
            return;
        }

        const spent = await Auth.spendCoins(10);
        if (!spent) return;

        this.isActive = true;
        this.timeLeft = this.duration;
        this.correctChars = 0;
        this.incorrectChars = 0;
        this.totalTyped = 0;

        const texts = TEXTS[App.textLang];
        this.currentText = texts[Math.floor(Math.random() * texts.length)];

        document.getElementById('challenge-setup').classList.remove('active');
        document.getElementById('challenge-result').classList.remove('active');
        document.getElementById('challenge-active').classList.add('active');

        this.renderChallengeText();
        document.getElementById('ch-timer').textContent = this.timeLeft;
        document.getElementById('ch-timer').classList.remove('urgent');
        document.getElementById('ch-typing-input').value = '';
        document.getElementById('ch-typing-input').disabled = false;
        document.getElementById('ch-typing-input').focus();

        this.oppWpm = 0;
        this.oppProgress = 0;
        this.oppErrors = 0;
        this.oppFinished = false;

        const opp = this.selectOpponent();
        document.getElementById('ch-opp-name').textContent = opp.name;
        document.getElementById('ch-opp-avatar').textContent = opp.name.charAt(0);
        document.getElementById('ch-opp-avatar').style.background = '';
        document.getElementById('cr-opp-name').textContent = opp.name;
        document.getElementById('ch-opp-wpm').textContent = '0';
        document.getElementById('ch-opp-acc').textContent = '100%';
        document.getElementById('ch-opp-progress').style.width = '0%';

        this.startTime = Date.now();
        this.timer = setInterval(() => this.tick(), 1000);
        this.simulateOpponent(opp);
    },

    renderChallengeText() {
        const display = document.getElementById('ch-text-display');
        display.innerHTML = '';
        this.currentText.split('').forEach((char, i) => {
            const span = document.createElement('span');
            span.classList.add('char');
            span.textContent = char;
            if (i === 0) span.classList.add('current');
            display.appendChild(span);
        });
    },

    handleInput() {
        if (!this.isActive) return;

        const input = document.getElementById('ch-typing-input').value;
        this.totalTyped = input.length;
        this.correctChars = 0;
        this.incorrectChars = 0;

        const chars = document.getElementById('ch-text-display').querySelectorAll('.char');
        chars.forEach((charEl, i) => {
            charEl.classList.remove('correct', 'incorrect', 'current');
            if (i < input.length) {
                if (input[i] === this.currentText[i]) {
                    charEl.classList.add('correct');
                    this.correctChars++;
                } else {
                    charEl.classList.add('incorrect');
                    this.incorrectChars++;
                }
            } else if (i === input.length) {
                charEl.classList.add('current');
            }
        });

        this.updateLiveChallengeStats();

        if (input.length >= this.currentText.length) {
            const texts = TEXTS[App.textLang];
            const newText = texts[Math.floor(Math.random() * texts.length)];
            this.currentText += ' ' + newText;
            const fragment = document.createDocumentFragment();
            (' ' + newText).split('').forEach(char => {
                const span = document.createElement('span');
                span.classList.add('char');
                span.textContent = char;
                fragment.appendChild(span);
            });
            document.getElementById('ch-text-display').appendChild(fragment);
        }
    },

    updateLiveChallengeStats() {
        if (!this.startTime) return;
        const elapsed = (Date.now() - this.startTime) / 1000 / 60;
        const wordsTyped = this.correctChars / 5;
        const wpm = elapsed > 0 ? Math.round(wordsTyped / elapsed) : 0;
        const acc = this.totalTyped > 0 ? Math.round((this.correctChars / this.totalTyped) * 100) : 100;

        document.getElementById('ch-your-wpm').textContent = wpm;
        document.getElementById('ch-your-acc').textContent = acc + '%';

        const progress = Math.min((this.correctChars / this.currentText.length) * 100, 100);
        document.getElementById('ch-your-progress').style.width = progress + '%';
    },

    tick() {
        this.timeLeft--;
        document.getElementById('ch-timer').textContent = this.timeLeft;

        if (this.timeLeft <= 10) {
            document.getElementById('ch-timer').classList.add('urgent');
        }

        if (this.timeLeft <= 0) {
            this.endChallenge();
        }
    },

    simulateOpponent(opp) {
        if (!this.isActive) return;

        let tickCount = 0;

        this.oppInterval = setInterval(() => {
            if (!this.isActive || this.oppFinished) {
                clearInterval(this.oppInterval);
                return;
            }

            tickCount++;

            // Human fatigue: slow down slightly over time
            const elapsedSeconds = tickCount * 0.5;
            opp.fatigueFactor = Math.min(elapsedSeconds * 0.0005, 0.08);

            // Burst mode: opponent types faster for a short period
            if (!opp.isBursting && !opp.isPaused && Math.random() < opp.burstChance) {
                opp.isBursting = true;
                opp.burstTimer = Math.floor(Math.random() * 6) + 3; // 1.5-4.5 seconds
            }

            // Pause: opponent stops briefly (like thinking)
            if (!opp.isBursting && !opp.isPaused && Math.random() < opp.pauseChance) {
                opp.isPaused = true;
                opp.pauseTimer = Math.floor(Math.random() * 4) + 2; // 1-2.5 seconds
            }

            if (opp.isPaused) {
                opp.pauseTimer--;
                if (opp.pauseTimer <= 0) opp.isPaused = false;
                // Show slight WPM drop during pause
                document.getElementById('ch-opp-wpm').textContent = Math.max(0, this.oppWpm - Math.floor(Math.random() * 5));
                return;
            }

            if (opp.isBursting) {
                opp.burstTimer--;
                if (opp.burstTimer <= 0) opp.isBursting = false;
            }

            // Calculate effective speed
            let effectiveWpm = opp.currentWpm;
            if (opp.isBursting) effectiveWpm *= 1.15 + Math.random() * 0.1;
            effectiveWpm *= (1 - opp.fatigueFactor);

            // Add natural speed variation (like real human micro-variations)
            const microVariation = (Math.random() - 0.5) * 3;
            effectiveWpm += microVariation;

            // Occasional typo
            if (Math.random() < opp.currentTypoRate) {
                this.oppErrors++;
            }

            // Calculate characters typed in this tick (0.5s interval)
            const charsPerTick = (effectiveWpm / 60) * 0.5;
            this.oppProgress += Math.max(0, charsPerTick);

            // Calculate current WPM and accuracy
            const elapsed = (Date.now() - this.startTime) / 1000 / 60;
            this.oppWpm = elapsed > 0 ? Math.round((this.oppProgress / 5) / elapsed) : 0;

            document.getElementById('ch-opp-wpm').textContent = this.oppWpm;
            const oppAcc = this.oppProgress > 0 ? Math.round(((this.oppProgress - this.oppErrors) / this.oppProgress) * 100) : 100;
            document.getElementById('ch-opp-acc').textContent = Math.max(oppAcc, 0) + '%';
            document.getElementById('ch-opp-progress').style.width = Math.min(this.oppProgress / 5, 100) + '%';

            if (this.oppProgress >= 500) {
                this.oppFinished = true;
                clearInterval(this.oppInterval);
            }
        }, 500);
    },

    async endChallenge() {
        this.isActive = false;
        clearInterval(this.timer);
        clearInterval(this.oppInterval);

        document.getElementById('ch-typing-input').disabled = true;

        const elapsed = this.duration / 60;
        const yourWpm = elapsed > 0 ? Math.round((this.correctChars / 5) / elapsed) : 0;
        const yourAcc = this.totalTyped > 0 ? Math.round((this.correctChars / this.totalTyped) * 100) : 100;

        const oppWpm = this.oppWpm;
        const oppAcc = parseInt(document.getElementById('ch-opp-acc').textContent) || 0;

        let result, reward = 0, won = false;
        if (yourWpm > oppWpm || (yourWpm === oppWpm && yourAcc > oppAcc)) {
            result = 'win';
            won = true;
            const diff = yourWpm - oppWpm;
            if (diff > 20) reward = 15;
            else if (diff > 10) reward = 20;
            else if (diff > 5) reward = 25;
            else reward = 30;
        } else if (yourWpm === oppWpm && yourAcc === oppAcc) {
            result = 'draw';
            reward = 5;
        } else {
            result = 'lose';
            reward = 0;
        }

        if (reward > 0) await Auth.addCoins(reward);
        await Auth.updateStats(yourWpm, yourAcc, won);

        setTimeout(() => {
            document.getElementById('challenge-active').classList.remove('active');
            document.getElementById('challenge-result').classList.add('active');

            const banner = document.getElementById('cr-banner');
            banner.className = 'cr-banner ' + result;

            const winText = App.state.uiLang === 'ar' ? 'فوز!' : 'You Win!';
            const drawText = App.state.uiLang === 'ar' ? 'تعادل' : 'Draw';
            const loseText = App.state.uiLang === 'ar' ? 'خسارة' : 'You Lose';
            document.getElementById('cr-result-text').textContent =
                result === 'win' ? winText : result === 'draw' ? drawText : loseText;

            document.getElementById('cr-your-name').textContent = Auth.currentUser.username;
            document.getElementById('cr-your-wpm').textContent = yourWpm;
            document.getElementById('cr-your-acc').textContent = yourAcc + '%';
            document.getElementById('cr-your-err').textContent = this.incorrectChars;

            document.getElementById('cr-opp-wpm').textContent = oppWpm;
            document.getElementById('cr-opp-acc').textContent = oppAcc + '%';
            document.getElementById('cr-opp-err').textContent = this.oppErrors;

            const rewardEl = document.getElementById('cr-reward');
            if (reward > 0) {
                const coinWord = App.state.uiLang === 'ar' ? 'عملة' : 'coins';
                rewardEl.textContent = '+ ' + reward + ' ' + coinWord;
                rewardEl.classList.add('show');
            } else {
                rewardEl.classList.remove('show');
            }

            if (result === 'win') Effects.confetti();
        }, 500);
    },

    resetChallenge() {
        this.isActive = false;
        clearInterval(this.timer);
        clearInterval(this.oppInterval);
        document.getElementById('ch-typing-input').disabled = false;
        document.getElementById('ch-typing-input').value = '';
        document.getElementById('challenge-active').classList.remove('active');
        document.getElementById('challenge-result').classList.remove('active');
        document.getElementById('challenge-setup').classList.add('active');
    }
};

// ========== TEXTS ==========
const TEXTS = {
    ar: [
        "العلم نور يضيء طريق الحياة ويساعد الإنسان على فهم العالم من حوله والتفاعل معه بإيجابية وفعالية.",
        "القراءة هي غذاء العقل والروح وهي المفتاح الذي يفتح أبواب المعرفة ويوسع آفاق التفكير والإبداع.",
        "الصداقة الحقيقية كنز لا يقدر بثمن وهي الرفيق الذي يبقى معك في السراء والضراء على حد سواء.",
        "العمل الجاد والمثابرة هما أساس النجاح في الحياة فمن زرع بحصد ومن جدّ وجد ومن سار على الدرب وصل.",
        "التكنولوجيا غيّرت حياتنا بشكل جذري وأصبحت جزءاً لا يتجزأ من يومنا ومن تفاعلاتنا الاجتماعية.",
        "البرمجة فن وعلم في آن واحد وهي لغة المستقبل التي تتحدث بها الآلات وتسير بها عجلة التقدم.",
        "الطبيعة جميلة بكل تفاصيلها من الجبال الشاهقة إلى الأنهار الجارية إلى البحر الواسع الممتد.",
        "الرياضة تقوي الجسم والعقل معاً وتجعل الإنسان أكثر حيوية ونشاطاً وقدرة على مواجهة التحديات.",
        "اللغة العربية من أقدم اللغات وأغناها بالأمثال والأقوال والحكم التي تنقل الخبرات عبر الأجيال.",
        "التعاون والعمل الجماعي يحققون نتائج أعظم من التي يمكن تحقيقها بشكل فردي في أي مجال من المجالات."
    ],
    en: [
        "The quick brown fox jumps over the lazy dog while the sun sets behind the mountains in the distance.",
        "Programming is the art of telling another human being what one wants the computer to do clearly.",
        "Knowledge is power and education is the key that opens the doors of success and opportunity for all.",
        "Reading books expands your mind and broadens your horizons to see the world from different perspectives.",
        "Friendship is a precious gift that stays with you through good times and bad times forever in life.",
        "Technology has changed our lives dramatically and made the world smaller and more connected than ever.",
        "Hard work and persistence are the foundation of success in every field and aspect of human life.",
        "Nature is beautiful in every detail from the tall mountains to the flowing rivers and the vast oceans.",
        "Creativity is intelligence having fun and finding new ways to solve old problems with innovative solutions.",
        "Learning never stops and every day brings new opportunities to grow and improve yourself in many ways."
    ]
};
