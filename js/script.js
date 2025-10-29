(function () {
    // --- Selección de elementos DOM ---
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const startBtn = document.getElementById('startBtn');
    const restartBtn = document.getElementById('restartBtn');

    const GAME_WIDTH = canvas.width;
    const GAME_HEIGHT = canvas.height;

    // Jugador 
    const player = {
        x: GAME_WIDTH / 2 - 20,
        y: GAME_HEIGHT - 40,
        width: 40, 
        height: 40, 
        speed: 6,
        vx: 0,
        direction: 'right' 
    };

    // Recuadros que caen
    let falling = [];
    
    // Texto flotante
    let floatingTexts = [];

    // Estado del juego
    let running = false;
    let lastTime = 0;
    let spawnTimer = 0;
    let spawnInterval = 1000;
    let baseFallSpeed = 1.2;
    let difficultyTimer = 0;

    let score = 0;
    let lives = 3;

    let highscore = parseInt(localStorage.getItem("highscore")) || 0;


    // Manejo de teclado
    const keys = { left: false, right: false };
    window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') keys.left = true;
        if (e.key === 'ArrowRight') keys.right = true;
    });
    window.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft') keys.left = false;
        if (e.key === 'ArrowRight') keys.right = false;
    });


    //Imágenes
    const background = new Image();
    background.src = "imagenes/fondo.jpg";

    const objectImages = {};
    const totalObjectImages = 6;
    let loadedObjectImages = 0;
    
    
    const playerImage = new Image();
    playerImage.src = "imagenes/player_idle_right.png"; 

    let backgroundLoaded = false;
    let playerImageLoaded = false;
    let allAssetsLoaded = false;
    
    // Función para verificar que todo ha cargado
    function checkAllAssetsLoaded() {
        if (backgroundLoaded && loadedObjectImages === totalObjectImages && playerImageLoaded) {
            allAssetsLoaded = true;
            startBtn.disabled = false;
        }
    }

    //imágenes de objetos
    function loadImage(type, value) {
        const key = type + value;
        const img = new Image();
        img.src = `imagenes/${type}${value}.png`;
        img.onload = () => {
            loadedObjectImages++;
            checkAllAssetsLoaded();
        };
        img.onerror = () => {
             console.error(`Error al cargar imagen: imagenes/${type}${value}.png.`);
             loadedObjectImages++;
             checkAllAssetsLoaded();
        }
        objectImages[key] = img;
    }

    // Iniciar carga
    [1, 2, 3].forEach(v => {
        loadImage('good', v);
        loadImage('bad', v);
    });

    background.onload = () => {
        backgroundLoaded = true;
        checkAllAssetsLoaded();
    };
    background.onerror = () => {
        console.warn("No se pudo cargar la imagen de fondo.");
        backgroundLoaded = true;
        checkAllAssetsLoaded();
    };
    
    playerImage.onload = () => {
        playerImageLoaded = true;
        checkAllAssetsLoaded();
    };
    playerImage.onerror = () => {
        console.warn("No se pudo cargar la imagen del jugador.");
        playerImageLoaded = true;
        checkAllAssetsLoaded();
    };

    
    startBtn.disabled = true;

    // Iniciar y reiniciar juego
    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', restartGame);
    canvas.addEventListener('click', () => canvas.focus());

    function startGame() {
        resetState();
        running = true;
        lastTime = performance.now();
        canvas.focus();
        startBtn.style.display = 'none';
        restartBtn.style.display = 'none';
        requestAnimationFrame(gameLoop);
    }

    function restartGame() {
        resetState();
        running = true;
        lastTime = performance.now();
        canvas.focus();
        startBtn.style.display = 'none';
        restartBtn.style.display = 'none';
        requestAnimationFrame(gameLoop);
    }

    function resetState() {
        falling = [];
        floatingTexts = [];
        spawnTimer = 0;
        spawnInterval = 1000;
        baseFallSpeed = 1.2;
        difficultyTimer = 0;
        score = 0;
        lives = 3;
        player.x = GAME_WIDTH / 2 - player.width / 2;
        player.vx = 0;
        player.direction = 'right';
    }

    // Crear un nuevo objeto que cae
    function spawnBox() {
        const variants = [
            { type: 'good', value: 1 }, { type: 'good', value: 2 }, { type: 'good', value: 3 },
            { type: 'bad', value: 1 }, { type: 'bad', value: 2 }, { type: 'bad', value: 3 }
        ];
        const pick = variants[Math.floor(Math.random() * variants.length)];
        const sizeMap = { 1: 20, 2: 30, 3: 44 };
        const boxSize = sizeMap[pick.value];
        const x = Math.random() * (GAME_WIDTH - boxSize);
        const y = -boxSize - 10;
        const vy = baseFallSpeed + Math.random() * 1.2;

        const color = pick.type === 'good' ? '#2ecc71' : '#e74c3c';
        
        const imageKey = pick.type + pick.value;
        const objectImage = objectImages[imageKey];

        falling.push({
            x, y, width: boxSize, height: boxSize, vy,
            type: pick.type, value: pick.value, color,
            image: objectImage
        });
    }

    // Colisión AABB entre jugador y caja
    function isColliding(a, b) {
        return (
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y
        );
    }

    //actualización del estado
    function update(dt) {
        // Mover jugador y establecer dirección
        player.vx = 0;
        
        if (keys.left) {
            player.vx = -player.speed;
            player.direction = 'left';
        }
        if (keys.right) {
            player.vx = player.speed;
            player.direction = 'right';
        }
        
        
        if (!keys.left && !keys.right) {
             
        }
        
        player.x += player.vx;
        // límites dentro del canvas
        if (player.x < 0) player.x = 0;
        if (player.x + player.width > GAME_WIDTH) player.x = GAME_WIDTH - player.width;


        // Spawnear cajas según spawnTimer
        spawnTimer += dt;
        if (spawnTimer >= spawnInterval) {
            spawnTimer = 0;
            spawnBox();
        }

        // Aumentar dificultad con el tiempo
        difficultyTimer += dt;
        if (difficultyTimer >= 5000) { // cada 5 segundos
            difficultyTimer = 0;
            spawnInterval = Math.max(300, spawnInterval - 80);
            baseFallSpeed += 0.25;
        }

        // Actualizar posiciones de las cajas
        for (let i = falling.length - 1; i >= 0; i--) {
            const box = falling[i];
            box.y += box.vy * (dt / 16);

            //colisionan con el jugador 
            if (isColliding(player, box)) {
                let textValue = 0;
                
                if (box.type === 'good') {
                    score += box.value;
                    textValue = box.value;
                } else if (box.type === 'bad') {
                    score -= box.value;
                    textValue = -box.value;
                }
                
                // Creación del texto flotante
                floatingTexts.push({
                    text: (textValue > 0 ? '+' : '') + textValue,
                    x: box.x + box.width / 2,
                    y: box.y,
                    vy: -1.5,
                    maxLife: 800,
                    life: 0,
                    color: textValue > 0 ? '#2ecc71' : '#e74c3c'
                });
                
                falling.splice(i, 1);
                continue;
            }

            //si llegan al suelo
            if (box.y > GAME_HEIGHT) {
                if (box.type !== 'bad') {
                    lives -= 1;
                }
                falling.splice(i, 1);

                // comprobar game over
                if (lives <= 0) {
                    running = false;
                    showGameOver();
                    return;
                }
            }
        }
        
        // Actualizar textos flotantes
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
            const text = floatingTexts[i];
            text.life += dt;
            
            text.y += text.vy * (dt / 16);
            
            if (text.life >= text.maxLife) {
                floatingTexts.splice(i, 1);
            }
        }
    }

    // Dibujo del juego
    function draw() {
        // limpiar canvas y dibujar fondo
        ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        if (backgroundLoaded) {
            ctx.drawImage(background, 0, 0, GAME_WIDTH, GAME_HEIGHT);
        } else {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        }

        // Dibujar jugador
        if (playerImageLoaded) {
            ctx.save();

            if (player.direction === 'left') {
                
                ctx.translate(player.x + player.width, player.y); 
                ctx.scale(-1, 1); 
                ctx.drawImage(playerImage, 0, 0, player.width, player.height); 
            } else {
                
                ctx.drawImage(playerImage, player.x, player.y, player.width, player.height);
            }

            ctx.restore(); 
        } else {
    
            ctx.fillStyle = '#0077cc';
            ctx.fillRect(player.x, player.y, player.width, player.height);
        }


        // dibujar cajas que caen
        for (const box of falling) {
            // Dibujar la imagen en lugar del rectángulo de color
            if (box.image && box.image.complete) {
                ctx.drawImage(box.image, box.x, box.y, box.width, box.height);
            } else {
                
                ctx.fillStyle = box.color;
                ctx.fillRect(box.x, box.y, box.width, box.height);
            }
            
        }
        
        // Dibujar textos flotantes
        for (const text of floatingTexts) {
            const alpha = 1 - (text.life / text.maxLife); 

            ctx.globalAlpha = alpha;
            ctx.fillStyle = text.color;
            ctx.font = 'bold 24px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 4;
            ctx.strokeText(text.text, text.x, text.y);
            ctx.fillText(text.text, text.x, text.y);
        }
        ctx.globalAlpha = 1; 


        // HUD: puntaje y vidas
        ctx.fillStyle = '#111';
        ctx.font = '18px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('Puntaje: ' + score, 10, 22);

        ctx.textAlign = 'right';
        ctx.fillText('Vidas: ' + lives, GAME_WIDTH - 10, 22);

        //mostrar highscore
        ctx.textAlign = 'left';
        ctx.fillText(`Récord: ${highscore}`, 10, 75);

        // Si no se está ejecutando, dibujar un mensaje de pausa
        if (!running && lives > 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.font = '28px Arial';
            ctx.fillText('PAUSA', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 10);
            ctx.font = '16px Arial';
            ctx.fillText('Presiona Iniciar o haz clic en Reiniciar', GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20);
        }
    }

    function showGameOver() {
        // Mostrar overlay y botón reiniciar
        ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '36px Arial';
        ctx.fillText('GAME OVER', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 10);
        ctx.font = '20px Arial';
        ctx.fillText('Puntaje final: ' + score, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 30);

        restartBtn.style.display = 'inline-block';
        startBtn.style.display = 'none';

        if (score > highscore) {
            highscore = score;
            localStorage.setItem("highscore", highscore);
        }
    }

    // Bucle principal del juego
    function gameLoop(now) {
        if (!running) return;
        const dt = now - lastTime;
        lastTime = now;

        update(dt);
        draw();

        requestAnimationFrame(gameLoop);
    }

})();