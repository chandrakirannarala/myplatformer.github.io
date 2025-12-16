// ============ SETUP ============
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game states
const GAME_STATE = {
    IDLE: 'idle',
    RUNNING: 'running',
    GAME_OVER: 'gameOver'
};

const GRAVITY = 0.6;
const JUMP_STRENGTH = -12;
const GROUND_Y = canvas.height - 80;
const OBSTACLE_SPAWN_INTERVAL = 100;

let gameState = GAME_STATE.IDLE; 
let score = 0;
let frameCount = 0;
let lastObstacleSpawn = 0;
let debugMode = false;

let frameMetrics = {
    frameCount: 0,
    lastSecond: performance.now(),
    fps: 60,
    maxObstacles: 0
};

const player = {
    x: 50,
    y: GROUND_Y,
    width: 40,
    height: 40,
    velocityY: 0,
    isJumping: false,
    color: '#FF0000'
};

let obstacles = [];

// ============ PLAYER ============
function updatePlayer() {
    player.velocityY += GRAVITY;
    player.y += player.velocityY;
    
    // Ground collision
    if (player.y + player.height >= GROUND_Y + player.height) {
        player.y = GROUND_Y;
        player.velocityY = 0;
        player.isJumping = false;
    }
    
    // Prevent going above screen
    if (player.y < 0) {
        player.y = 0;
        player.velocityY = 0;
    }
    
    // Prevent going off left/right edges
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > canvas.width) 
        player.x = canvas.width - player.width;
}

function drawPlayer() {
    // Draw player body
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);
    
    // Draw eyes
    ctx.fillStyle = '#000';
    ctx.fillRect(player.x + 8, player.y + 8, 6, 6);
    ctx.fillRect(player.x + 26, player.y + 8, 6, 6);
    
    // Draw mouth
    ctx.fillStyle = '#000';
    if (player.isJumping) {
        ctx.fillRect(player.x + 15, player.y + 22, 10, 4); 
    } else {
        ctx.fillRect(player.x + 10, player.y + 25, 8, 3); 
    }
}

// ============ OBSTACLES ============
class Obstacle {
    constructor(x) {
        this.x = x;
        this.width = 30;
        this.height = 40;

        this.y = GROUND_Y;
        
        this.speed = 5;
        this.color = '#FF6B35';
    }
    
    update() {
        this.x -= this.speed;
    }
    
    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Draw spikes on obstacle
        ctx.fillStyle = '#FF4500';
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(this.x + 5 + i * 10, this.y);
            ctx.lineTo(this.x + 8 + i * 10, this.y - 8);
            ctx.lineTo(this.x + 11 + i * 10, this.y);
            ctx.fill();
        }
    }
    
    isOffScreen() {
        return this.x + this.width < 0;
    }
}

function updateObstacles() {
    // Only spawn obstacles during RUNNING state
    if (gameState === GAME_STATE.RUNNING) {
        if (frameCount - lastObstacleSpawn > OBSTACLE_SPAWN_INTERVAL) {
            obstacles.push(new Obstacle(canvas.width));
            lastObstacleSpawn = frameCount;
        }
    }
    
    // Update all obstacles and radually increase speed
    obstacles.forEach(obs => {
        obs.speed = 5 + (frameCount / 1000);
        obs.update();
    });
    
    // Remove off-screen obstacles
    obstacles = obstacles.filter(obs => !obs.isOffScreen());
    
    // Track max obstacles
    if (obstacles.length > frameMetrics.maxObstacles) {
        frameMetrics.maxObstacles = obstacles.length;
    }
}

function drawObstacles() {
    obstacles.forEach(obs => obs.draw());
}

// ============ COLLISION ============
function isColliding(obj1, obj2) {
    return (
        obj1.x < obj2.x + obj2.width &&
        obj1.x + obj1.width > obj2.x &&
        obj1.y < obj2.y + obj2.height &&
        obj1.y + obj1.height > obj2.y
    );
}

function checkCollisions() {
    if (gameState !== GAME_STATE.RUNNING) return;
    
    for (let i = 0; i < obstacles.length; i++) {
        if (isColliding(player, obstacles[i])) {
            gameState = GAME_STATE.GAME_OVER;
            return;
        }
    }
}

// ============ RENDERING ============
function drawGround() {
    // Ground base
    ctx.fillStyle = '#8B7355';
    ctx.fillRect(0, GROUND_Y + 40, canvas.width, 40);
    
    // Ground pattern
    ctx.strokeStyle = '#654321';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 20) {
        ctx.strokeRect(i, GROUND_Y + 40, 20, 20);
    }
    
    // Grass line
    ctx.fillStyle = '#228B22';
    ctx.fillRect(0, GROUND_Y + 35, canvas.width, 5);
}

function drawScore() {
    if (gameState === GAME_STATE.RUNNING) {
        score = Math.floor(frameCount / 60);
    }
    
    ctx.fillStyle = '#000';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('Score: ' + score + 's', 10, 35);
}

function drawDebugInfo() {
    if (!debugMode) return;
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, 250, 200);
    
    ctx.fillStyle = '#FFF';
    ctx.font = '12px monospace';
    ctx.fillText('FPS: ' + frameMetrics.fps, 10, 20);
    ctx.fillText('State: ' + gameState, 10, 40);
    ctx.fillText('Obstacles: ' + obstacles.length, 10, 60);
    ctx.fillText('Max Obstacles: ' + frameMetrics.maxObstacles, 10, 80);
    ctx.fillText('Player Vel: ' + player.velocityY.toFixed(2), 10, 100);
    ctx.fillText('Player Y: ' + player.y.toFixed(0), 10, 120);
    ctx.fillText('Difficulty: ' + (5 + frameCount / 1000).toFixed(1), 10, 140);
    ctx.fillText('FrameCount: ' + frameCount, 10, 160);
}

function drawCollisionBoxes() {
    if (!debugMode) return;
    
    // Player collision box
    ctx.strokeStyle = '#FFFF00';
    ctx.lineWidth = 2;
    ctx.strokeRect(player.x, player.y, player.width, player.height);
    
    // Obstacle collision boxes
    obstacles.forEach(obs => {
        ctx.strokeStyle = '#00FF00';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    });
}

// ============ IDLE SCREEN (Start Screen) ============
function drawIdleScreen() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Title
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 50px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('8-BIT PLATFORMER', canvas.width / 2, canvas.height / 2 - 80);
    
    // Instructions
    ctx.font = '24px Arial';
    ctx.fillText('Press SPACE or CLICK to Start', canvas.width / 2, canvas.height / 2 + 20);
    
    ctx.font = '16px Arial';
    ctx.fillStyle = '#DDD';
    ctx.fillText('Avoid the orange obstacles!', canvas.width / 2, canvas.height / 2 + 70);
    
    ctx.textAlign = 'left'; 
}

// ============ GAME OVER SCREEN ============
function drawGameOverScreen() {
    // Semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Game over text
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 50px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 50);
    
    ctx.font = 'bold 30px Arial';
    ctx.fillText('Survived: ' + score + ' seconds', canvas.width / 2, canvas.height / 2 + 20);
    
    ctx.font = '20px Arial';
    ctx.fillText('Press SPACE to Restart', canvas.width / 2, canvas.height / 2 + 80);
    
    ctx.textAlign = 'left'; // Reset
}

// ============ MAIN GAME LOOP ============
function gameLoop() {
    frameCount++;
    
    // Clear canvas
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Update based on game state
    if (gameState === GAME_STATE.RUNNING) {
        updatePlayer();
        updateObstacles();
        checkCollisions();
    }
    
    // Always render ground and obstacles
    drawGround();
    drawObstacles();
    drawPlayer();
    drawScore();
    
    // Debug visualization
    drawDebugInfo();
    drawCollisionBoxes();
    
    // Draw state-specific screens
    if (gameState === GAME_STATE.IDLE) {
        drawIdleScreen();
    } else if (gameState === GAME_STATE.GAME_OVER) {
        drawGameOverScreen();
    }
    
    requestAnimationFrame(gameLoop);
}

// ============ INPUT HANDLING ============
document.addEventListener('keydown', (e) => {
    // Toggle debug mode with 'D'
    if (e.key === 'd' || e.key === 'D') {
        debugMode = !debugMode;
        console.log('Debug mode:', debugMode);
    }
    
    // Space bar - Jump, Start, or Restart
    if (e.key === ' ' || e.code === 'Space') {
        if (gameState === GAME_STATE.IDLE) {
            // Start game
            gameState = GAME_STATE.RUNNING;
            frameCount = 0;
            score = 0;
            lastObstacleSpawn = 0;
            obstacles = [];
        } else if (gameState === GAME_STATE.RUNNING && !player.isJumping) {
            // Jump
            player.velocityY = JUMP_STRENGTH;
            player.isJumping = true;
        } else if (gameState === GAME_STATE.GAME_OVER) {
            // Restart
            gameState = GAME_STATE.IDLE;
            player.x = 50;
            player.y = GROUND_Y;
            player.velocityY = 0;
            player.isJumping = false;
            frameCount = 0;
            score = 0;
            obstacles = [];
            frameMetrics.maxObstacles = 0;
        }
    }
});

// Click to start or jump
document.addEventListener('click', () => {
    if (gameState === GAME_STATE.IDLE) {
        gameState = GAME_STATE.RUNNING;
        frameCount = 0;
        score = 0;
        lastObstacleSpawn = 0;
        obstacles = [];
    } else if (gameState === GAME_STATE.RUNNING && !player.isJumping) {
        player.velocityY = JUMP_STRENGTH;
        player.isJumping = true;
    } else if (gameState === GAME_STATE.GAME_OVER) {
        gameState = GAME_STATE.IDLE;
        player.x = 50;
        player.y = GROUND_Y;
        player.velocityY = 0;
        player.isJumping = false;
        frameCount = 0;
        score = 0;
        obstacles = [];
        frameMetrics.maxObstacles = 0;
    }
});

// ============ START GAME ============
console.log('Game loaded! Press SPACE or CLICK to start.');
gameLoop();
