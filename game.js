// Game Canvas Setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game Variables
let gameRunning = false;
let gamePaused = false;
let score = 0;
let level = 1;
let hp = 100;
let frameCount = 0;

// Player Object
const player = {
    x: canvas.width / 2,
    y: canvas.height - 50,
    width: 40,
    height: 40,
    speed: 5,
    color: '#667eea',
    moving: {
        up: false,
        down: false,
        left: false,
        right: false
    },
    
    draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - this.height / 2);
        ctx.lineTo(this.x + this.width / 2, this.y + this.height / 2);
        ctx.lineTo(this.x - this.width / 2, this.y + this.height / 2);
        ctx.closePath();
        ctx.fill();
        
        // Draw cannon barrel
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - this.height / 2);
        ctx.lineTo(this.x, this.y - 20);
        ctx.stroke();
    },
    
    update() {
        if (this.moving.left && this.x > 0) this.x -= this.speed;
        if (this.moving.right && this.x < canvas.width) this.x += this.speed;
        if (this.moving.up && this.y > 0) this.y -= this.speed;
        if (this.moving.down && this.y < canvas.height) this.y += this.speed;
    }
};

// Bullets Array
let bullets = [];

const bullet = {
    width: 5,
    height: 5,
    speed: 8,
    color: '#ffeb3b',
    
    create(x, y) {
        return { x, y, width: this.width, height: this.height, speed: this.speed };
    },
    
    draw(b) {
        ctx.fillStyle = this.color;
        ctx.fillRect(b.x, b.y, b.width, b.height);
    },
    
    update(b) {
        b.y -= b.speed;
    }
};

// Enemies Array
let enemies = [];

const enemy = {
    width: 30,
    height: 30,
    speed: 2,
    color: '#ef4444',
    hp: 1,
    
    create(x, y, type = 'normal') {
        const enemy = {
            x,
            y,
            width: this.width,
            height: this.height,
            speed: this.speed + level * 0.5,
            color: type === 'hard' ? '#cc0000' : this.color,
            hp: type === 'hard' ? 2 : 1,
            type
        };
        return enemy;
    },
    
    draw(e) {
        ctx.fillStyle = e.color;
        ctx.fillRect(e.x, e.y, e.width, e.height);
        
        // Draw eyes
        ctx.fillStyle = '#fff';
        ctx.fillRect(e.x + 5, e.y + 8, 6, 6);
        ctx.fillRect(e.x + 19, e.y + 8, 6, 6);
        
        // Draw mouth
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(e.x + 10, e.y + 20);
        ctx.lineTo(e.x + 20, e.y + 20);
        ctx.stroke();
    },
    
    update(e) {
        e.y += e.speed;
    }
};

// Power-ups Array
let powerUps = [];

const powerUp = {
    width: 20,
    height: 20,
    speed: 1,
    
    create(x, y, type) {
        return { x, y, width: this.width, height: this.height, type, speed: this.speed };
    },
    
    draw(p) {
        const colors = { heal: '#4caf50', fastShoot: '#2196f3', shield: '#ffc107' };
        ctx.fillStyle = colors[p.type] || '#fff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, this.width / 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px Arial';
        const icons = { heal: '❤️', fastShoot: '⚡', shield: '🛡️' };
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icons[p.type] || '?', p.x, p.y);
    },
    
    update(p) {
        p.y += p.speed;
    }
};

// Collision Detection
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Spawn Enemies
function spawnEnemy() {
    const x = Math.random() * (canvas.width - 30);
    const type = Math.random() < 0.3 ? 'hard' : 'normal';
    enemies.push(enemy.create(x, -30, type));
}

// Spawn Power-ups
function spawnPowerUp(x, y) {
    if (Math.random() < 0.1) {
        const types = ['heal', 'fastShoot', 'shield'];
        const type = types[Math.floor(Math.random() * types.length)];
        powerUps.push(powerUp.create(x, y, type));
    }
}

// Shoot Bullet
function shoot(e) {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const angle = Math.atan2(mouseY - player.y, mouseX - player.x);
    bullets.push({
        x: player.x,
        y: player.y,
        vx: Math.cos(angle) * bullet.speed,
        vy: Math.sin(angle) * bullet.speed,
        width: bullet.width,
        height: bullet.height
    });
}

// Update Game
function update() {
    if (!gameRunning || gamePaused) return;
    
    frameCount++;
    
    // Update player
    player.update();
    
    // Update bullets
    bullets = bullets.filter(b => {
        bullet.update(b);
        return b.y > 0 && b.x > 0 && b.x < canvas.width;
    });
    
    // Update enemies
    enemies.forEach((e, idx) => {
        enemy.update(e);
        
        // Check collision with bullets
        bullets.forEach((b, bIdx) => {
            if (checkCollision(b, e)) {
                e.hp--;
                bullets.splice(bIdx, 1);
                
                if (e.hp <= 0) {
                    enemies.splice(idx, 1);
                    score += (e.type === 'hard' ? 20 : 10) * level;
                    spawnPowerUp(e.x, e.y);
                }
            }
        });
        
        // Check collision with player
        if (checkCollision(e, player)) {
            hp -= 10;
            enemies.splice(idx, 1);
            if (hp <= 0) {
                endGame();
            }
        }
    });
    
    // Update power-ups
    powerUps = powerUps.filter(p => p.y < canvas.height);
    powerUps.forEach((p, idx) => {
        powerUp.update(p);
        
        if (checkCollision(p, player)) {
            switch(p.type) {
                case 'heal':
                    hp = Math.min(100, hp + 30);
                    break;
                case 'fastShoot':
                    score += 50;
                    break;
                case 'shield':
                    hp = 100;
                    break;
            }
            powerUps.splice(idx, 1);
        }
    });
    
    // Spawn enemies based on level
    if (frameCount % Math.max(30 - level * 3, 10) === 0) {
        spawnEnemy();
    }
    
    // Level up based on score
    const newLevel = Math.floor(score / 500) + 1;
    if (newLevel > level) {
        level = newLevel;
        hp = 100;
    }
    
    updateUI();
}

// Draw Game
function draw() {
    // Clear canvas
    ctx.fillStyle = 'rgba(135, 206, 235, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw enemies
    enemies.forEach(e => enemy.draw(e));
    
    // Draw power-ups
    powerUps.forEach(p => powerUp.draw(p));
    
    // Draw bullets
    bullets.forEach(b => bullet.draw(b));
    
    // Draw player
    player.draw();
    
    // Draw crosshair at mouse position
    if (gameRunning && !gamePaused) {
        const mouse = getMousePos();
        if (mouse) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}

// Get Mouse Position
function getMousePos() {
    let mousePos = null;
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mousePos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    });
    return mousePos;
}

// Update UI
function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('hp').textContent = Math.max(0, hp);
}

// End Game
function endGame() {
    gameRunning = false;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('finalLevel').textContent = level;
    document.getElementById('gameOverScreen').classList.remove('hidden');
    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
    document.getElementById('restartBtn').disabled = true;
}

// Reset Game
function resetGame() {
    gameRunning = true;
    gamePaused = false;
    score = 0;
    level = 1;
    hp = 100;
    frameCount = 0;
    bullets = [];
    enemies = [];
    powerUps = [];
    
    player.x = canvas.width / 2;
    player.y = canvas.height - 50;
    
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('startBtn').disabled = true;
    document.getElementById('pauseBtn').disabled = false;
    document.getElementById('restartBtn').disabled = false;
    
    updateUI();
}

// Event Listeners
document.getElementById('startBtn').addEventListener('click', resetGame);
document.getElementById('pauseBtn').addEventListener('click', () => {
    gamePaused = !gamePaused;
    document.getElementById('pauseBtn').textContent = gamePaused ? 'Resume' : 'Pause';
});
document.getElementById('restartBtn').addEventListener('click', resetGame);
document.getElementById('restartGameBtn').addEventListener('click', resetGame);

canvas.addEventListener('click', (e) => {
    if (gameRunning && !gamePaused) {
        shoot(e);
    }
});

// Keyboard Controls
document.addEventListener('keydown', (e) => {
    if (!gameRunning || gamePaused) return;
    
    if (e.key === 'ArrowUp') player.moving.up = true;
    if (e.key === 'ArrowDown') player.moving.down = true;
    if (e.key === 'ArrowLeft') player.moving.left = true;
    if (e.key === 'ArrowRight') player.moving.right = true;
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp') player.moving.up = false;
    if (e.key === 'ArrowDown') player.moving.down = false;
    if (e.key === 'ArrowLeft') player.moving.left = false;
    if (e.key === 'ArrowRight') player.moving.right = false;
});

// Game Loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();
