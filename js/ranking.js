// ========== RANKING MODULE ==========
const Ranking = {
    fakeGenerated: false,

    generateFakeData() {
        if (this.fakeGenerated) return;
        this.fakeGenerated = true;
    },

    async getRanking() {
        try {
            const res = await fetch('/api/ranking');
            const data = await res.json();
            let ranking = data.ranking || [];

            if (Auth.currentUser) {
                const existing = ranking.findIndex(u => u.username === Auth.currentUser.username);
                const me = {
                    ...Auth.currentUser,
                    isMe: true
                };
                if (existing >= 0) {
                    ranking[existing] = me;
                } else {
                    ranking.push(me);
                }
            }

            return ranking.sort((a, b) => (b.wpm || 0) - (a.wpm || 0));
        } catch (e) {
            let ranking = [];
            if (Auth.currentUser) {
                ranking.push({ ...Auth.currentUser, isMe: true });
            }
            return ranking;
        }
    },

    async getCountryRanking(country) {
        try {
            const res = await fetch('/api/ranking/country?country=' + encodeURIComponent(country));
            const data = await res.json();
            return data.ranking || [];
        } catch (e) {
            return [];
        }
    },

    async render() {
        this.bindTabs();
        await this.renderWorld();
        await this.renderCountry();
    },

    bindTabs() {
        document.querySelectorAll('.ranking-tabs .tab').forEach(tab => {
            tab.addEventListener('click', async () => {
                document.querySelectorAll('.ranking-tabs .tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                document.querySelectorAll('#content-ranking .tab-content').forEach(tc => tc.classList.remove('active'));
                document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
                if (tab.dataset.tab === 'country') await this.renderCountry();
            });
        });

        document.getElementById('country-filter').addEventListener('change', () => this.renderCountry());
    },

    async renderWorld() {
        const ranking = await this.getRanking();
        const top3 = ranking.slice(0, 3);
        const rest = ranking.slice(3, 100);

        const podium = document.getElementById('world-podium');
        podium.innerHTML = '';

        const order = [1, 0, 2];
        order.forEach((idx) => {
            const u = top3[idx];
            if (!u) return;
            const cls = idx === 0 ? 'first' : idx === 1 ? 'second' : 'third';
            const medal = idx === 0 ? '\u{1F947}' : idx === 1 ? '\u{1F948}' : '\u{1F949}';
            podium.innerHTML += `
                <div class="podium-item ${cls}">
                    <div class="podium-rank">${medal} #${idx + 1}</div>
                    <div class="podium-avatar">${u.avatar ? '<img src="' + u.avatar + '">' : u.username.charAt(0).toUpperCase()}</div>
                    <div class="podium-name">${u.username}</div>
                    <div class="podium-wpm">${u.wpm || 0} WPM</div>
                    <div class="podium-country">${Auth.getCountryFlag(u.country)}</div>
                </div>
            `;
        });

        const list = document.getElementById('world-ranking-list');
        list.innerHTML = '';
        rest.forEach((u, i) => {
            list.innerHTML += this.renderRow(u, i + 4);
        });
    },

    async renderCountry() {
        const country = document.getElementById('country-filter').value;
        const ranking = await this.getCountryRanking(country);
        const top3 = ranking.slice(0, 3);
        const rest = ranking.slice(3, 50);

        const podium = document.getElementById('country-podium');
        podium.innerHTML = '';

        const order = [1, 0, 2];
        order.forEach((idx) => {
            const u = top3[idx];
            if (!u) return;
            const cls = idx === 0 ? 'first' : idx === 1 ? 'second' : 'third';
            const medal = idx === 0 ? '\u{1F947}' : idx === 1 ? '\u{1F948}' : '\u{1F949}';
            podium.innerHTML += `
                <div class="podium-item ${cls}">
                    <div class="podium-rank">${medal} #${idx + 1}</div>
                    <div class="podium-avatar">${u.avatar ? '<img src="' + u.avatar + '">' : u.username.charAt(0).toUpperCase()}</div>
                    <div class="podium-name">${u.username}</div>
                    <div class="podium-wpm">${u.wpm || 0} WPM</div>
                </div>
            `;
        });

        const list = document.getElementById('country-ranking-list');
        list.innerHTML = '';
        rest.forEach((u, i) => {
            list.innerHTML += this.renderRow(u, i + 4);
        });
    },

    renderRow(u, pos) {
        const isMe = u.isMe ? 'rank-you' : '';
        return `
            <div class="rank-row ${isMe}">
                <span class="rank-pos">#${pos}</span>
                <div class="rank-avatar">${u.avatar ? '<img src="' + u.avatar + '">' : u.username.charAt(0).toUpperCase()}</div>
                <div class="rank-info">
                    <span class="rank-name">${u.username}</span>
                    <span class="rank-country">${Auth.getCountryFlag(u.country)} ${Auth.getCountryName(u.country)}</span>
                </div>
                <span class="rank-wpm">${u.wpm || 0} WPM</span>
                <span class="rank-acc">${u.accuracy || 0}%</span>
                <span class="rank-coins">&#9733; ${u.coins || 0}</span>
            </div>
        `;
    }
};
