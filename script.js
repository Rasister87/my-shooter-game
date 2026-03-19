const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// =====================
// LOAD IMAGES
// =====================
const bg = new Image();
bg.src = "assets/background.png";

const playerImg = new Image();
playerImg.src = "assets/player.png";

const bulletImg = new Image();
bulletImg.src = "assets/bullet.png";

const enemyImg = new Image();
enemyImg.src = "assets/enemy.png";

const heartImg = new Image();
heartImg.src = "assets/heart.png";

// =====================
// PLAYER
// =====================
let player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    size: 60,
    angle: 0
};

// =====================
// MOUSE
// =====================
let mouse = { x: 0, y: 0 };
canvas.addEventListener("mousemove", (e) => {
    mouse.x = e.offsetX;
    mouse.y = e.offsetY;
});

// =====================
// BULLETS
// =====================
const BULLET_SIZE = 30;
let bullets = [];

canvas.addEventListener("click", () => {
    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    bullets.push({
        x: player.x + Math.cos(angle) * player.size/2,
        y: player.y + Math.sin(angle) * player.size/2,
        angle: angle,
        speed: 10
    });
});

function updateBullets() {
    bullets.forEach((b, index) => {
        b.x += Math.cos(b.angle) * b.speed;
        b.y += Math.sin(b.angle) * b.speed;
        // remove if offscreen
        if(b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height){
            bullets.splice(index,1);
        }
    });
}

function drawBullets() {
    bullets.forEach(b => {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle + Math.PI/2);
        ctx.drawImage(bulletImg, -BULLET_SIZE/2, -BULLET_SIZE/2, BULLET_SIZE, BULLET_SIZE);
        ctx.restore();
    });
}

canvas.addEventListener("touchmove", (e) => {
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    mouse.x = touch.clientX - rect.left;
    mouse.y = touch.clientY - rect.top;
    e.preventDefault(); // prevent scrolling
});

canvas.addEventListener("touchstart", (e) => {
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const angle = Math.atan2(
        (touch.clientY - rect.top) - player.y,
        (touch.clientX - rect.left) - player.x
    );

    bullets.push({
        x: player.x,
        y: player.y,
        angle: angle,
        speed: BULLET_SPEED
    });
    e.preventDefault();
});
// =====================
// ENEMIES
// =====================
let enemies = [];
const ENEMY_SIZE = 64;
const ENEMY_SPEED = 1.5;
const TRAIL_LENGTH = 5;

setInterval(() => {
    const edge = Math.floor(Math.random()*4);
    let x, y;
    if(edge===0){ x=Math.random()*canvas.width; y=-ENEMY_SIZE; }
    if(edge===1){ x=canvas.width+ENEMY_SIZE; y=Math.random()*canvas.height; }
    if(edge===2){ x=Math.random()*canvas.width; y=canvas.height+ENEMY_SIZE; }
    if(edge===3){ x=-ENEMY_SIZE; y=Math.random()*canvas.height; }

    enemies.push({
        x: x,
        y: y,
        size: ENEMY_SIZE,
        angle: 0,
        trail: [],
        dying: false,
        killFrame: 0
    });
}, 2000);

function updateEnemies() {
    enemies.forEach((e, ei) => {
        if(e.dying){
            e.killFrame++;
            if(e.killFrame > 15) enemies.splice(ei,1);
            return;
        }

        // ===== DYNAMIC TURNING =====
        // calculate angle toward player
        const targetAngle = Math.atan2(player.y - e.y, player.x - e.x);

        // add small random wobble for natural movement
        const wobble = (Math.random() - 0.5) * 0.3; // adjust 0.3 for intensity
        let diff = targetAngle - e.angle + wobble;

        // normalize angle
        if(diff > Math.PI) diff -= 2*Math.PI;
        if(diff < -Math.PI) diff += 2*Math.PI;

        // smooth turn
        const TURN_SPEED = 0.03; // lower = slower turning
        e.angle += diff * TURN_SPEED;

        // move forward in current angle
        e.x += Math.cos(e.angle) * ENEMY_SPEED;
        e.y += Math.sin(e.angle) * ENEMY_SPEED;

        // ===== TRAIL =====
        e.trail.push({x:e.x, y:e.y, alpha:0.5});
        if(e.trail.length>TRAIL_LENGTH) e.trail.shift();

        // ===== BULLET COLLISION =====
        bullets.forEach((b, bi) => {
            const dx = b.x - e.x;
            const dy = b.y - e.y;
            if(Math.sqrt(dx*dx + dy*dy) < e.size/2){
                e.dying = true;
                bullets.splice(bi,1);
            }
        });

        // ===== PLAYER COLLISION =====
        const dxp = player.x - e.x;
        const dyp = player.y - e.y;
        if(Math.sqrt(dxp*dxp + dyp*dyp) < player.size/2 + e.size/2){
            if(hearts.length>0){
                hearts.pop();
            }
            enemies.splice(ei,1);
        }
    });
}

function drawEnemies() {
    enemies.forEach(e => {
        // draw trail
        e.trail.forEach((tr,i) => {
            ctx.save();
            ctx.globalAlpha = tr.alpha * (i/TRAIL_LENGTH);
            ctx.translate(tr.x, tr.y);
            ctx.rotate(e.angle + Math.PI/2);
            ctx.drawImage(enemyImg, -e.size/2, -e.size/2, e.size, e.size);
            ctx.restore();
        });

        // draw enemy or kill effect
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.angle + Math.PI/2);

        if(e.dying){
            const scale = 1 + e.killFrame*0.1; // scale up while dying
            ctx.globalAlpha = 1 - e.killFrame/15;
            ctx.drawImage(enemyImg, -e.size/2*scale, -e.size/2*scale, e.size*scale, e.size*scale);
        } else {
            ctx.globalAlpha = 1;
            ctx.drawImage(enemyImg, -e.size/2, -e.size/2, e.size, e.size);
        }
        ctx.restore();
    });
}

// =====================
// HEARTS
// =====================
let hearts = [true,true,true];
const HEART_SIZE = 60;

function drawHearts(){
    hearts.forEach((h,i)=>{
        ctx.drawImage(heartImg, 10+i*(HEART_SIZE+10), 10, HEART_SIZE, HEART_SIZE);
    });
}

// =====================
// BACKGROUND & PLAYER
// =====================
function drawBackground(){
    ctx.fillStyle = "#000";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bg, (canvas.width-bg.width)/2, (canvas.height-bg.height)/2);
}

function drawPlayer(){
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle + Math.PI/2);
    ctx.drawImage(playerImg, -player.size/2, -player.size/2, player.size, player.size);
    ctx.restore();
}

// =====================
// GAME LOOP
// =====================
function gameLoop(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawBackground();
    updateBullets();
    drawBullets();
    updateEnemies();
    drawEnemies();
    drawPlayer();
    drawHearts();
    requestAnimationFrame(gameLoop);
}

// =====================
// LOAD IMAGES SAFELY
// =====================
let loaded=0;
function startGame(){
    loaded++;
    if(loaded===5) gameLoop();
}
bg.onload = startGame;
playerImg.onload = startGame;
bulletImg.onload = startGame;
enemyImg.onload = startGame;
heartImg.onload = startGame;