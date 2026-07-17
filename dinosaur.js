/**
 * Piksel Dinozor Mini Oyun Modülü
 */
class DinosaurGame {
    constructor(onGameOverCallback) {
        this.canvas = document.getElementById('dino-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.onGameOverCallback = onGameOverCallback; // Ana oyuna veri aktarmak için callback

        // Oyun Durumu (State)
        this.isPlaying = false;
        this.score = 0;
        this.timeRemaining = 120; // 2 dakika (120 saniye)
        this.timerInterval = null;
        this.animationId = null;

        // Ödüller
        this.gainedKisses = 0;
        this.gainedHugs = 0;
        this.starPassCount = 0; // Atlanan yıldız sayısı

        // Fizik ve Nesne Tanımlamaları
        this.gravity = 0.6;
        this.dino = {
            x: 50,
            y: 200,
            width: 40,
            height: 50,
            vy: 0,
            isJumping: false,
            jumpForce: -12
        };

        this.stars = []; // Atlanacak engeller (Yıldızlar)
        this.meteor = null; // Süre bittiğinde düşecek meteor
        this.starSpawnTimer = 0;

        // Ses Efektleri Simülasyonu (Web Audio API - Opsiyonel/Deneysel)
        this.audioCtx = null;

        this.setupInput();
    }

    setupInput() {
        window.addEventListener('keydown', (e) => {
            if ((e.code === 'Space' || e.code === 'ArrowUp') && this.isPlaying) {
                this.jump();
                e.preventDefault(); // Sayfanın kaymasını önler
            }
        });
    }

    initAudio() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    playJumpSound() {
        if (!this.audioCtx) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, this.audioCtx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.1, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.15);
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.15);
    }

    start() {
        this.initAudio();
        this.isPlaying = true;
        this.score = 0;
        this.timeRemaining = 120;
        this.gainedKisses = 0;
        this.gainedHugs = 0;
        this.starPassCount = 0;
        this.stars = [];
        this.meteor = null;
        this.dino.y = 200;
        this.dino.vy = 0;
        this.dino.isJumping = false;

        document.getElementById('dino-gained-kisses').textContent = '0';
        document.getElementById('dino-gained-hugs').textContent = '0';
        document.getElementById('dino-score').textContent = '0';
        document.getElementById('meteor-warning').classList.add('hidden');

        // Zaman Sayacını Başlat
        clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            this.timeRemaining--;
            this.updateTimerUI();

            // Son 10 saniye kala Meteor Uyarısı Ver
            if (this.timeRemaining === 10) {
                document.getElementById('meteor-warning').classList.remove('hidden');
            }

            if (this.timeRemaining <= 0) {
                this.triggerMeteorStrike();
            }
        }, 1000);

        this.gameLoop();
    }

    updateTimerUI() {
        const mins = Math.floor(this.timeRemaining / 60).toString().padStart(2, '0');
        const secs = (this.timeRemaining % 60).toString().padStart(2, '0');
        document.getElementById('dino-timer').textContent = `${mins}:${secs}`;
    }

    jump() {
        if (!this.dino.isJumping) {
            this.dino.vy = this.dino.jumpForce;
            this.dino.isJumping = true;
            this.playJumpSound();
        }
    }

    // Süre dolduğunda tetiklenen kaçınılmaz son
    triggerMeteorStrike() {
        clearInterval(this.timerInterval);
        this.meteor = {
            x: 400,
            y: -100,
            radius: 80,
            vx: 4,
            vy: 6
        };
    }

    gameLoop() {
        if (!this.isPlaying) return;

        this.update();
        this.draw();

        this.animationId = requestAnimationFrame(() => this.gameLoop());
    }

    update() {
        // Dinozor Yerçekimi ve Fizik Güncellemesi
        this.dino.vy += this.gravity;
        this.dino.y += this.dino.vy;

        // Zemin Limiti (Canvas yüksekliği 300, zemin 250)
        if (this.dino.y > 200) {
            this.dino.y = 200;
            this.dino.vy = 0;
            this.dino.isJumping = false;
        }

        // Meteor Hareketi ve Çarpışma Mekaniği
        if (this.meteor) {
            this.meteor.x += this.meteor.vx;
            this.meteor.y += this.meteor.vy;

            // Meteor dinozora çarptı mı?
            const dx = this.meteor.x - (this.dino.x + this.dino.width / 2);
            const dy = this.meteor.y - (this.dino.y + this.dino.height / 2);
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < this.meteor.radius + this.dino.width / 2) {
                this.gameOver();
                return;
            }

            // Meteor yere düştüyse de oyunu bitir
            if (this.meteor.y > 300) {
                this.gameOver();
                return;
            }
        } else {
            // Normal Yıldız Engel Akışı
            this.starSpawnTimer++;
            if (this.starSpawnTimer > 90) { // Her ~1.5 saniyede bir yeni yıldız
                this.spawnStar();
                this.starSpawnTimer = 0;
            }
        }

        // Yıldızların Hareketi, Skor ve Çarpışma Kontrolü
        for (let i = this.stars.length - 1; i >= 0; i--) {
            const star = this.stars[i];
            star.x -= star.speed;

            // Çarpışma Algılama (AABB Box Collision)
            if (
                this.dino.x < star.x + star.width &&
                this.dino.x + this.dino.width > star.x &&
                this.dino.y < star.y + star.height &&
                this.dino.y + this.dino.height > star.y
            ) {
                this.gameOver();
                return;
            }

            // Yıldız başarıyla geçildi mi?
            if (!star.passed && star.x + star.width < this.dino.x) {
                star.passed = true;
                this.score++;
                this.starPassCount++;
                document.getElementById('dino-score').textContent = this.score;

                // Her iki engelde (yıldızda) bir Sarılma kazanılır
                if (this.starPassCount % 2 === 0) {
                    this.gainedHugs++;
                    document.getElementById('dino-gained-hugs').textContent = this.gainedHugs;

                    // 2 sarılmadan sonra (yani her 4 engelde bir) ekstra 1 öpücük kazanılır
                    if (this.gainedHugs % 2 === 0) {
                        this.gainedKisses++;
                        document.getElementById('dino-gained-kisses').textContent = this.gainedKisses;
                    }
                }
            }

            // Ekran dışına çıkan yıldızları temizle
            if (star.x + star.width < 0) {
                this.stars.splice(i, 1);
            }
        }
    }

    spawnStar() {
        this.stars.push({
            x: 800,
            y: 215, // Zemine uygun seviye
            width: 30,
            height: 35,
            speed: 5 + (this.score * 0.15), // Skor arttıkça oyun hızlanır
            passed: false
        });
    }

    // Çizim fonksiyonları (Piksel Sanatı Estetiğinde Canvas Tasarımı)
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Arka Plan Çizgisi (Zemin)
        this.ctx.strokeStyle = '#6c35b4';
        this.ctx.lineWidth = 4;
        this.ctx.beginPath();
        this.ctx.moveTo(0, 250);
        this.ctx.lineTo(800, 250);
        this.ctx.stroke();

        // 1. Piksel Dinozor Çizimi
        this.ctx.fillStyle = '#a855f7'; // Mor Dinozor
        // Gövde
        this.ctx.fillRect(this.dino.x, this.dino.y, this.dino.width, this.dino.height);
        // Piksel Göz
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(this.dino.x + 25, this.dino.y + 10, 5, 5);
        // Piksel Kuyruk/Sırt Dikenleri
        this.ctx.fillStyle = '#facc15';
        this.ctx.fillRect(this.dino.x - 5, this.dino.y + 15, 5, 10);
        this.ctx.fillRect(this.dino.x - 5, this.dino.y + 30, 5, 10);

        // 2. Yıldız Engelleri Çizimi (Piksel Yıldız Şekli)
        this.stars.forEach(star => {
            this.ctx.fillStyle = '#facc15'; // Parlak Sarı Yıldız
            const cx = star.x + star.width / 2;
            const cy = star.y + star.height / 2;
            
            // Retro Piksel Yıldız Çizimi (Haç ve Merkez Bloğu kombinasyonu)
            this.ctx.fillRect(cx - 5, cy - 15, 10, 30);
            this.ctx.fillRect(cx - 15, cy - 5, 30, 10);
            this.ctx.fillStyle = '#ffffff';
            this.ctx.fillRect(cx - 5, cy - 5, 10, 10);
        });

        // 3. Meteor Çizimi (Süre bittiğinde sahneye giren dev tehlike)
        if (this.meteor) {
            this.ctx.fillStyle = '#ef4444';
            this.ctx.beginPath();
            this.ctx.arc(this.meteor.x, this.meteor.y, this.meteor.radius, 0, Math.PI * 2);
            this.ctx.fill();

            // Meteor Alev Kuyruğu
            this.ctx.fillStyle = '#f97316';
            this.ctx.beginPath();
            this.ctx.moveTo(this.meteor.x - this.meteor.radius, this.meteor.y);
            this.ctx.lineTo(this.meteor.x - this.meteor.radius * 2, this.meteor.y - this.meteor.radius);
            this.ctx.lineTo(this.meteor.x, this.meteor.y - this.meteor.radius);
            this.ctx.closePath();
            this.ctx.fill();
        }
    }

    gameOver() {
        this.isPlaying = false;
        clearInterval(this.timerInterval);
        cancelAnimationFrame(this.animationId);

        // Kazanımları ana oyun modülüne aktar
        if (this.onGameOverCallback) {
            this.onGameOverCallback(this.gainedKisses, this.gainedHugs);
        }
    }
}