/**
 * Mars'ın Serüveni - Ana Yönetici Sınıfı (Ödül Gösterimli & Havai Fişekli Sürüm)
 */
class CatGame {
    constructor() {
        this.nickname = "";
        this.loadGameState();

        // DOM Elementleri
        this.kissesEl = document.getElementById('kisses-count');
        this.hugsEl = document.getElementById('hugs-count');
        this.foodEl = document.getElementById('food-count');
        this.catLevelEl = document.getElementById('cat-level');
        this.growthProgressEl = document.getElementById('growth-progress');
        this.progressTextEl = document.getElementById('progress-text');
        this.buyFoodBtn = document.getElementById('buy-food-btn');
        this.feedBtn = document.getElementById('feed-btn');
        this.mapGrid = document.getElementById('map-grid');
        this.dinoOverlay = document.getElementById('dino-trigger-overlay');
        this.nicknameOverlay = document.getElementById('nickname-overlay');
        this.displayNicknameEl = document.getElementById('display-nickname');

        // Dinozor Oyunu Entegrasyonu
        this.dinoGame = new DinosaurGame((kissesGained, hugsGained) => {
            this.handleDinoGameOver(kissesGained, hugsGained);
        });

        this.init();
    }

    saveGameState() {
        const state = {
            kisses: this.kisses,
            hugs: this.hugs,
            food: this.food,
            currentDay: this.currentDay,
            catLevel: this.catLevel,
            growthProgress: this.growthProgress,
            lastClaimTime: this.lastClaimTime,
            nickname: this.nickname
        };
        localStorage.setItem('marsCatGameState', JSON.stringify(state));
    }

    loadGameState() {
        const saved = localStorage.getItem('marsCatGameState');
        if (saved) {
            const state = JSON.parse(saved);
            this.kisses = state.kisses;
            this.hugs = state.hugs;
            this.food = state.food;
            this.currentDay = state.currentDay;
            this.catLevel = state.catLevel;
            this.growthProgress = state.growthProgress;
            this.lastClaimTime = state.lastClaimTime || 0;
            this.nickname = state.nickname || "";
        } else {
            this.kisses = 20;
            this.hugs = 40;
            this.food = 0;
            this.currentDay = 1;
            this.catLevel = 1;
            this.growthProgress = 0;
            this.lastClaimTime = 0;
            this.nickname = "";
        }
    }

    init() {
        this.checkNickname();
        this.renderMap();
        this.updateUI();
        this.setupEventListeners();

        // Her saniye sayaçları güncelleme
        setInterval(() => {
            this.renderMap();
        }, 1000);
    }

    checkNickname() {
        if (!this.nickname) {
            this.nicknameOverlay.classList.remove('hidden');
        } else {
            this.displayNicknameEl.textContent = this.nickname;
        }
    }

    // 30 Günlük Sevgi Haritasını Çizer (Ödüller kilitli olsa da görünür)
    renderMap() {
        this.mapGrid.innerHTML = '';
        const now = Date.now();
        const cooldownTime = 24 * 60 * 60 * 1000; // 24 Saat
        const nextUnlockTime = this.lastClaimTime + cooldownTime;
        const isCooldownActive = now < nextUnlockTime;

        for (let i = 1; i <= 30; i++) {
            const card = document.createElement('div');
            card.className = 'day-card';
            
            // Ödüller her gün 5'er artıyor
            const kissesReward = 10 + (i - 1) * 5;
            const hugsReward = kissesReward * 2;

            if (i < this.currentDay) {
                card.classList.add('completed');
                card.innerHTML = `
                    <span class="day-num">Gün ${i}</span>
                    <span class="day-reward">✓</span>
                    <span class="day-amount" style="color: #10b981;">Alındı</span>
                `;
            } else if (i === this.currentDay) {
                if (isCooldownActive) {
                    card.classList.add('locked');
                    const timeLeft = nextUnlockTime - now;
                    const hours = Math.floor(timeLeft / (1000 * 60 * 60));
                    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

                    card.innerHTML = `
                        <span class="day-num">Gün ${i} (⏳)</span>
                        <span class="day-amount" style="color: var(--accent-pink); font-size: 0.75rem; font-weight:bold;">
                            ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}
                        </span>
                        <span class="day-amount" style="opacity: 0.6;">${kissesReward}💋 / ${hugsReward}🫂</span>
                    `;
                } else {
                    card.classList.add('active-claim');
                    card.style.borderColor = 'var(--accent-yellow)';
                    card.style.animation = 'pulse 1.5s infinite';
                    
                    card.innerHTML = `
                        <span class="day-num" style="color: var(--accent-yellow)">Gün ${i}</span>
                        <span class="day-reward">🎁</span>
                        <span class="day-amount" style="color: #10b981; font-weight: bold;">${kissesReward}💋 / ${hugsReward}🫂</span>
                    `;
                    card.addEventListener('click', () => this.claimDailyReward(kissesReward, hugsReward));
                }
            } else {
                card.classList.add('locked');
                card.innerHTML = `
                    <span class="day-num">Gün ${i} 🔒</span>
                    <span class="day-reward" style="font-size:0.9rem; opacity:0.5;">Bekliyor</span>
                    <span class="day-amount" style="opacity: 0.5;">${kissesReward}💋 / ${hugsReward}🫂</span>
                `;
            }

            this.mapGrid.appendChild(card);
        }
    }

    claimDailyReward(kisses, hugs) {
        this.kisses += kisses;
        this.hugs += hugs;
        this.currentDay++;
        this.lastClaimTime = Date.now();

        this.saveGameState();
        this.renderMap();
        this.updateUI();

        alert(`Bugünün ödülü toplandı: \n💋 +${kisses} Öpücük\n🫂 +${hugs} Sarılma`);
    }

    handleNicknameInput() {
        const input = document.getElementById('nickname-input').value.trim();
        if (!input) return;

        this.nickname = input;
        this.displayNicknameEl.textContent = this.nickname;
        this.nicknameOverlay.classList.add('hidden');
        this.saveGameState();

        // ÖZEL MİSAFİR KONTROLÜ ("haki" veya "haktan")
        const lowerInput = input.toLowerCase();
        if (lowerInput === 'haki' || lowerInput === 'haktan') {
            this.triggerSpecialSurprise();
        }
    }

    triggerSpecialSurprise() {
        // Mesajı Göster
        const specialOverlay = document.getElementById('special-message-overlay');
        const specialText = document.getElementById('special-text');
        specialText.textContent = "Özel misafirime kum taneleri kadar öpücük... 💖✨";
        specialOverlay.classList.remove('hidden');

        // Havai Fişek Efektini Başlat
        this.startFireworks();

        document.getElementById('close-special-btn').addEventListener('click', () => {
            specialOverlay.classList.add('hidden');
            this.stopFireworks();
        });
    }

    startFireworks() {
        const canvas = document.getElementById('fireworks-canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        this.fireworksParticles = [];
        this.fireworksInterval = setInterval(() => {
            // Rastgele konumlarda patlamalar üret
            const cx = Math.random() * canvas.width;
            const cy = Math.random() * (canvas.height * 0.6) + 100;
            const colors = ['#facc15', '#d946ef', '#10b981', '#38bdf8', '#ff4757'];
            const color = colors[Math.floor(Math.random() * colors.length)];

            for (let i = 0; i < 40; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = Math.random() * 5 + 2;
                this.fireworksParticles.push({
                    x: cx,
                    y: cy,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    alpha: 1,
                    color: color
                });
            }
        }, 400);

        const animate = () => {
            if (!this.fireworksInterval) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (let i = this.fireworksParticles.length - 1; i >= 0; i--) {
                const p = this.fireworksParticles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.05; // Yerçekimi etkisi
                p.alpha -= 0.015;

                if (p.alpha <= 0) {
                    this.fireworksParticles.splice(i, 1);
                    continue;
                }

                ctx.save();
                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, 4, 4);
                ctx.restore();
            }
            this.fireworksAnimationId = requestAnimationFrame(animate);
        };
        animate();
    }

    stopFireworks() {
        clearInterval(this.fireworksInterval);
        this.fireworksInterval = null;
        cancelAnimationFrame(this.fireworksAnimationId);
        const canvas = document.getElementById('fireworks-canvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    buyFood() {
        if (this.kisses >= 10) { this.kisses -= 10; this.food += 1; }
        else if (this.hugs >= 20) { this.hugs -= 20; this.food += 1; }
        this.saveGameState();
        this.updateUI();
    }

    feedCat() {
        if (this.food > 0) {
            this.food--;
            this.growthProgress += 25;
            if (this.growthProgress >= 100) { this.growthProgress = 0; this.catLevel++; this.showLevelUpEffect(); }
            this.saveGameState();
            this.updateUI();
        }
    }

    showLevelUpEffect() {
        const catContainer = document.querySelector('.mars-avatar-wrapper');
        const marsCat = document.querySelector('.mars-cat');
        if (this.catLevel === 2) { catContainer.classList.add('level-2'); marsCat.classList.add('level-2'); }
        else if (this.catLevel >= 3) { catContainer.classList.add('level-3'); marsCat.classList.add('level-3'); }
        this.spawnHeartEffect();
    }

    spawnHeartEffect() {
        const wrapper = document.querySelector('.mars-avatar-wrapper');
        const heart = document.createElement('div');
        heart.className = 'love-heart';
        heart.textContent = '💖';
        heart.style.left = `${Math.random() * 80 + 10}%`;
        heart.style.top = '50%';
        wrapper.appendChild(heart);
        setTimeout(() => heart.remove(), 1000);
    }

    updateUI() {
        this.kissesEl.textContent = this.kisses;
        this.hugsEl.textContent = this.hugs;
        this.foodEl.textContent = this.food;
        this.catLevelEl.textContent = this.catLevel;
        this.growthProgressEl.style.width = `${this.growthProgress}%`;
        this.progressTextEl.textContent = `${this.growthProgress}%`;

        this.buyFoodBtn.disabled = !(this.kisses >= 10 || this.hugs >= 20);
        this.feedBtn.disabled = this.food <= 0;

        if (this.kisses < 10 && this.hugs < 20 && this.food === 0) {
            this.dinoOverlay.classList.remove('hidden');
        } else {
            this.dinoOverlay.classList.add('hidden');
        }
    }

    setupEventListeners() {
        this.buyFoodBtn.addEventListener('click', () => this.buyFood());
        this.feedBtn.addEventListener('click', () => this.feedCat());
        document.getElementById('save-nickname-btn').addEventListener('click', () => this.handleNicknameInput());
        document.getElementById('start-dino-btn').addEventListener('click', () => this.switchToDinoScreen());
        document.getElementById('play-dino-btn').addEventListener('click', () => {
            document.getElementById('dino-start-screen').classList.add('hidden');
            this.dinoGame.start();
        });
        document.getElementById('back-to-main').addEventListener('click', () => this.switchToMainScreen());
    }

    switchToDinoScreen() {
        document.getElementById('main-game').classList.remove('active');
        document.getElementById('dino-game-screen').classList.add('active');
    }

    switchToMainScreen() {
        document.getElementById('dino-game-screen').classList.remove('active');
        document.getElementById('main-game').classList.add('active');
        this.updateUI();
    }

    handleDinoGameOver(kissesGained, hugsGained) {
        this.kisses += kissesGained;
        this.hugs += hugsGained;
        this.saveGameState();
        alert(`Oyun Bitti! Meteor Düştü! ☄️\n\nKazanılan: +${kissesGained} 💋 / +${hugsGained} 🫂`);
        this.switchToMainScreen();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.gameInstance = new CatGame();
});