// script.js
// Background canvas + intro (3s) + footer (lobby-only).
// Memory & Color games restored to the original logic and behavior; nothing else changed.

(function () {
  /* ---------------- Background canvas code (persistent) ---------------- */
  const bgCanvas = document.getElementById('bg-canvas');

  if (bgCanvas) {
    const ctx = bgCanvas.getContext('2d');
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    let w = 0, h = 0;
    let particles = [];
    let raf = null;
    let startedAt = null;
    let running = true;

    function particleCountForSize() {
      const area = window.innerWidth * window.innerHeight;
      if (area < 400 * 700) return 44;
      if (area < 900 * 1400) return 64;
      return 80;
    }

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      bgCanvas.width = Math.floor(w * dpr);
      bgCanvas.height = Math.floor(h * dpr);
      bgCanvas.style.width = w + 'px';
      bgCanvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function makeParticle(i) {
      const layer = (i % 3) + 1;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25 * layer,
        vy: (Math.random() - 0.2) * 0.25 * layer,
        r: 1 + Math.random() * (4 + layer * 1.5),
        alpha: 0.06 + Math.random() * 0.5,
        hue: 200 + Math.random() * 120,
        layer
      };
    }

    function initParticles() {
      particles = [];
      const count = particleCountForSize();
      for (let i = 0; i < count; i++) particles.push(makeParticle(i));
    }

    function draw(now) {
      if (!running) return;
      if (!startedAt) startedAt = now;
      const t = (now - startedAt) / 1000;

      ctx.clearRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(8,16,28,0.96)');
      g.addColorStop(1, 'rgba(2,6,12,0.98)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5 + Math.sin(t * 0.6) * w * 0.03;
      const cy = h * 0.45 + Math.cos(t * 0.9) * h * 0.03;
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.9);
      rg.addColorStop(0, 'rgba(60,120,255,0.06)');
      rg.addColorStop(0.3, 'rgba(140,80,220,0.03)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);

      particles.forEach((p, i) => {
        p.x += p.vx + Math.sin(t * 0.5 + i) * 0.02 * p.layer;
        p.y += p.vy + Math.cos(t * 0.4 + i) * 0.015 * p.layer;
        if (p.x < -50) p.x = w + 50;
        if (p.x > w + 50) p.x = -50;
        if (p.y < -50) p.y = h + 50;
        if (p.y > h + 50) p.y = -50;

        const rad = p.r * (1 + Math.sin(t * 1.2 + i) * 0.13);
        ctx.beginPath();
        const hue = Math.floor(p.hue + Math.sin(t * 0.6 + i) * 20);
        const col = `hsla(${hue}, 80%, ${p.layer * 28 + 10}%, ${Math.min(0.9, p.alpha)})`;
        ctx.fillStyle = col;
        ctx.globalAlpha = Math.max(0.02, p.alpha);
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();

        if (p.layer === 3) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(255,255,255,${Math.min(0.25, p.alpha)})`;
          ctx.arc(p.x, p.y, Math.max(1, rad * 0.18), 0, Math.PI * 2);
          ctx.fill();
        }
      });

      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    }

    function startBackground() {
      resize();
      initParticles();
      raf = requestAnimationFrame(draw);
      window.addEventListener('resize', resize);

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          running = false;
          if (raf) cancelAnimationFrame(raf);
        } else if (!running) {
          running = true;
          startedAt = null;
          raf = requestAnimationFrame(draw);
        }
      });
    }

    startBackground();
  }

  /* ----------------- Intro overlay behavior (3s) ----------------- */
  (function showIntroThenHide() {
    const intro = document.getElementById('intro');
    if (!intro) return;

    const DURATION = 3000;
    let timer = setTimeout(hideIntro, DURATION);

    function hideIntro() {
      intro.classList.add('hidden');
      setTimeout(() => {
        try { intro.remove(); } catch (e) {}
      }, 520);
    }

    function onUserSkip() {
      hideIntro();
      clearTimeout(timer);
      window.removeEventListener('keydown', onUserSkip);
      window.removeEventListener('click', onUserSkip);
    }
    window.addEventListener('keydown', onUserSkip, { once: true });
    window.addEventListener('click', onUserSkip, { once: true });
  })();

  /* ----------------- Core app (games) ----------------- */

  const lobby = document.getElementById("lobby");
  const gameScreen = document.getElementById("game");
  const gameContainer = document.getElementById("game-container");
  const transition = document.getElementById("transition");
  const backBtn = document.getElementById("back-btn");
  const playMemoryBtn = document.getElementById("btn-memory");
  const playColorBtn = document.getElementById("btn-color");
  const footer = document.getElementById('footer-contact');

  let currentDestroy = null;

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function gridColumnsForWidth() { return window.innerWidth <= 640 ? 4 : 5; }
  function playTransition(cb) {
    transition.classList.add("active");
    setTimeout(() => { transition.classList.remove("active"); if (cb) cb(); }, 900);
  }

  // MEMORY game (restored original logic)
  function loadMemoryGame() {
    gameContainer.innerHTML = `
      <h2 class="game-title">MEMORY</h2>
      <div class="stats">
        <div class="stat-item"><span class="stat-moves">Moves: <span id="moves">0</span></span></div>
        <div class="stat-item"><span class="time-emoji">⏱️</span><span class="stat-time"><span id="timer">0</span>s</span></div>
        <div class="stat-item">Best moves: <span class="best-label" id="best-moves">-</span></div>
        <div class="stat-item">Best time: <span class="best-label" id="best-time">-</span></div>
      </div>
      <div class="grid" id="grid" aria-label="Memory grid"></div>
    `;

    const movesDisplay = document.getElementById('moves');
    const timerDisplay = document.getElementById('timer');
    const bestMovesDisplay = document.getElementById('best-moves');
    const bestTimeDisplay = document.getElementById('best-time');
    const grid = document.getElementById('grid');

    const pool = [
      '🐶','🐱','🦊','🐻','🐼','🦁','🐨','🐵',
      '🍎','🍌','🍇','🍓','🍉','🍍','🍒','🥝',
      '🔧','🔨','🪛','🧰','🚀','🛠️','⚙️','🔩'
    ];

    let cols = gridColumnsForWidth();
    const rows = 4;
    let pairCount = Math.min(Math.floor((cols * rows) / 2), pool.length);

    const lsMovesKey = `memoryBestMoves_pairs${pairCount}`;
    const lsTimeKey = `memoryBestTime_pairs${pairCount}`;

    let bestMoves = parseInt(localStorage.getItem(lsMovesKey) || '0', 10);
    if (!bestMoves || bestMoves <= 0) bestMoves = null;
    let bestTime = parseInt(localStorage.getItem(lsTimeKey) || '0', 10);
    if (!bestTime || bestTime <= 0) bestTime = null;

    bestMovesDisplay.textContent = bestMoves === null ? '-' : bestMoves;
    bestTimeDisplay.textContent = bestTime === null ? '-' : bestTime + 's';

    let cards = [...pool.slice(0, pairCount), ...pool.slice(0, pairCount)];
    shuffle(cards);

    grid.classList.remove('cols-4', 'cols-5');
    grid.classList.add(cols === 5 ? 'cols-5' : 'cols-4');

    let firstCard = null, secondCard = null, lock = false;
    let moves = 0, time = 0, timerId = null;

    function createBoard() {
      shuffle(cards);
      grid.innerHTML = '';
      cards.forEach((sym, index) => {
        const card = document.createElement('button');
        card.className = 'card';
        card.type = 'button';
        card.dataset.symbol = sym;
        card.dataset.index = index;
        card.setAttribute('aria-label', 'Memory card');

        const inner = document.createElement('div');
        inner.className = 'inner';
        const emoji = document.createElement('div');
        emoji.className = 'emoji';
        emoji.textContent = sym;

        inner.appendChild(emoji);
        card.appendChild(inner);

        card.addEventListener('click', () => flipCard(card));
        grid.appendChild(card);
      });
    }

    function flipCard(card) {
      if (lock || card === firstCard || card.classList.contains('matched')) return;
      card.classList.add('flipped');

      if (!firstCard) {
        firstCard = card;
        return;
      }

      secondCard = card;
      moves++;
      movesDisplay.textContent = moves;

      if (firstCard.dataset.symbol === secondCard.dataset.symbol) {
        firstCard.classList.add('matched');
        secondCard.classList.add('matched');

        setTimeout(() => {
          firstCard = secondCard = null;
          if (grid.querySelectorAll('.matched').length === cards.length) {
            clearInterval(timerId);
            if (bestMoves === null || moves < bestMoves) {
              bestMoves = moves;
              localStorage.setItem(lsMovesKey, String(bestMoves));
            }
            if (bestTime === null || time < bestTime) {
              bestTime = time;
              localStorage.setItem(lsTimeKey, String(bestTime));
            }
            bestMovesDisplay.textContent = bestMoves;
            bestTimeDisplay.textContent = bestTime;
            showModal(`You finished the game in ${moves} moves and ${time}s.\nBest (fewest moves): ${bestMoves}`, 'Play again', () => resetGame());
          }
        }, 220);
      } else {
        lock = true;
        setTimeout(() => {
          firstCard.classList.remove('flipped');
          secondCard.classList.remove('flipped');
          firstCard = secondCard = null;
          lock = false;
        }, 700);
      }
    }

    function startTimer() {
      time = 0;
      timerDisplay.textContent = time;
      clearInterval(timerId);
      timerId = setInterval(() => {
        time++;
        timerDisplay.textContent = time;
      }, 1000);
    }

    function resetGame() {
      cols = gridColumnsForWidth();
      pairCount = Math.min(Math.floor((cols * rows) / 2), pool.length);

      const newLsKey = `memoryBestMoves_pairs${pairCount}`;
      const stored = parseInt(localStorage.getItem(newLsKey) || '0', 10);
      bestMoves = stored > 0 ? stored : null;
      bestMovesDisplay.textContent = bestMoves === null ? '-' : bestMoves;

      cards = [...pool.slice(0, pairCount), ...pool.slice(0, pairCount)];
      shuffle(cards);

      grid.classList.remove('cols-4', 'cols-5');
      grid.classList.add(cols === 5 ? 'cols-5' : 'cols-4');

      clearInterval(timerId);
      moves = 0; movesDisplay.textContent = moves;

      createBoard();
      startTimer();
    }

    createBoard();
    startTimer();

    function onResize() {
      const newCols = gridColumnsForWidth();
      if (newCols !== cols) {
        cols = newCols;
        resetGame();
      }
    }
    window.addEventListener('resize', onResize);

    return function destroyMemory() {
      clearInterval(timerId);
      window.removeEventListener('resize', onResize);
      grid.querySelectorAll('.card').forEach(c => c.replaceWith(c.cloneNode(true)));
      grid.innerHTML = '';
      gameContainer.innerHTML = '';
    };
  }

  // Modal (original)
  function showModal(message, buttonText = 'OK', onAction) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<h3>Result</h3>`;

    const body = document.createElement('div');
    body.className = 'modal-body';

    message.split('\n').forEach(line => {
      const lineEl = document.createElement('div');
      lineEl.className = 'modal-line';
      lineEl.textContent = line;
      body.appendChild(lineEl);
    });

    modal.appendChild(body);

    const btn = document.createElement('button');
    btn.textContent = buttonText;
    btn.addEventListener('click', () => {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (onAction) onAction();
    });

    modal.appendChild(btn);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    btn.focus();
  }

  // COLOR game (restored original)
  function loadColorGame() {
    gameContainer.innerHTML = `
      <div class="choose-wrap">
        <button class="choose-btn" id="choose-diff">Choose difficulty</button>
        <div class="duration-row" id="duration-row">
          <button class="duration-btn" data-seconds="30">30 seconds</button>
          <button class="duration-btn" data-seconds="60">60 seconds</button>
          <button class="duration-btn" data-seconds="120">120 seconds</button>
        </div>
      </div>
    `;
    const durationBtns = Array.from(document.querySelectorAll('.duration-btn'));
    durationBtns.forEach(b => b.addEventListener('click', () => {
      const s = parseInt(b.dataset.seconds,10);
      if (currentDestroy) { try { currentDestroy(); } catch (e) {} }
      currentDestroy = startColorTimedGame(s);
    }));
    return function destroyChooser() { durationBtns.forEach(b => { try { b.replaceWith(b.cloneNode(true)); } catch (e) {} }); gameContainer.innerHTML=''; };
  }

  function startColorTimedGame(durationSeconds) {
    gameContainer.innerHTML = `
      <div class="word-box" id="word-box">
        <div class="word-large" id="word-large">WORD</div>
        <div class="timer-row">
          <div class="timer-text"><span class="time-emoji big-time" id="big-time-emoji">⏱️</span> <span id="timer-num">${durationSeconds}</span>s</div>
          <div class="timer-bar"><div class="timer-fill" id="timer-fill" style="width:100%"></div></div>
        </div>
      </div>

      <div class="colors-grid" id="colors-grid"></div>

      <div class="stats-row">
        <div class="stat">Time limit: <strong>${durationSeconds}s</strong></div>
        <div class="stat">Correct: <span id="stat-correct">0</span></div>
        <div class="stat">Attempts: <span id="stat-attempts">0</span></div>
      </div>
    `;

    const COLORS = [
      { name: 'RED', hex: '#ff4d4d' },
      { name: 'BLUE', hex: '#3b82f6' },
      { name: 'GREEN', hex: '#10b981' },
      { name: 'ORANGE', hex: '#ffb703' },
      { name: 'PURPLE', hex: '#9d4edd' },
      { name: 'YELLOW', hex: '#ffd166' }
    ];

    const wordLarge = document.getElementById('word-large');
    const colorsGrid = document.getElementById('colors-grid');
    const timerNum = document.getElementById('timer-num');
    const timerFill = document.getElementById('timer-fill');
    const statCorrectEl = document.getElementById('stat-correct');
    const statAttemptsEl = document.getElementById('stat-attempts');

    colorsGrid.innerHTML = '';
    COLORS.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'color-btn';
      btn.dataset.colorName = c.name;
      btn.innerHTML = `<span class="swatch" style="background:${c.hex}"></span><span class="label">${c.name}</span>`;
      btn.style.background = 'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(255,255,255,0.92))';
      btn.style.border = '2px solid rgba(0,0,0,0.06)';
      colorsGrid.appendChild(btn);
    });

    const buttons = Array.from(colorsGrid.querySelectorAll('.color-btn'));
    let correct = 0, attempts = 0, destroyed = false, currentDisplay = null;
    let gameEndTimeout = null, fillInterval = null, startTime = Date.now();

    function randInt(max) { return Math.floor(Math.random() * max); }
    function pickRound() { const wordIdx = randInt(COLORS.length); const colorIdx = randInt(COLORS.length); return { word: COLORS[wordIdx], display: COLORS[colorIdx] }; }
    function nextRound() { if (destroyed) return; const { word, display } = pickRound(); currentDisplay = display; wordLarge.textContent = word.name; wordLarge.style.color = display.hex; buttons.forEach(b => { b.disabled = false; b.classList.remove('correct','wrong'); }); }
    function handleAnswer(selectedName) { if (destroyed) return; attempts++; statAttemptsEl.textContent = attempts; const isCorrect = selectedName === currentDisplay.name; if (isCorrect) { correct++; statCorrectEl.textContent = correct; } buttons.forEach(b => { const name = b.dataset.colorName; if (name === currentDisplay.name) b.classList.add('correct'); else if (selectedName && name === selectedName && !isCorrect) b.classList.add('wrong'); b.disabled = true; }); setTimeout(()=>{ if(!destroyed) nextRound(); },220); }
    buttons.forEach(btn => btn.addEventListener('click', ()=> handleAnswer(btn.dataset.colorName)));

    timerFill.style.width = '100%'; timerNum.textContent = Math.ceil(durationSeconds);
    startTime = Date.now();
    fillInterval = setInterval(()=>{ const elapsed = Date.now() - startTime; const remainingMs = Math.max(0, durationSeconds*1000 - elapsed); const ratio = Math.max(0, remainingMs/(durationSeconds*1000)); timerFill.style.width = `${ratio*100}%`; timerNum.textContent = Math.ceil(remainingMs/1000); if(remainingMs<=0) clearInterval(fillInterval); },100);
    gameEndTimeout = setTimeout(()=> finishTimedGame(), durationSeconds*1000);
    nextRound();

    function finishTimedGame() {
      if (destroyed) return; destroyed = true; buttons.forEach(b=>{ b.disabled = true; b.onclick = null; }); if(fillInterval) clearInterval(fillInterval); if(gameEndTimeout) clearTimeout(gameEndTimeout);
      const key = `crc_best_${durationSeconds}`; const prev = parseInt(localStorage.getItem(key)||'0',10); const best = prev>0?prev:0; if(correct>best) localStorage.setItem(key,String(correct)); const bestNow = Math.max(best,correct);
      const accuracy = attempts>0?Math.round((correct/attempts)*100):0; const body = `Correct: ${correct}\nAttempts: ${attempts}\nAccuracy: ${accuracy}%\nTime limit: ${durationSeconds}s\nBest (for ${durationSeconds}s): ${bestNow}`;
      showModal(body, 'Play again', ()=> { if(currentDestroy){ try{ currentDestroy(); }catch(e){} currentDestroy=null; } currentDestroy = loadColorGame(); });
    }

    return function destroyTimed() { destroyed = true; if(fillInterval) clearInterval(fillInterval); if(gameEndTimeout) clearTimeout(gameEndTimeout); buttons.forEach(b=>{ try{ b.onclick=null }catch(e){} }); gameContainer.innerHTML=''; };
  }

  function startGameByName(name) {
    if (currentDestroy) { try{ currentDestroy(); } catch(e){} currentDestroy=null; }
    if (name === 'memory') currentDestroy = loadMemoryGame();
    else if (name === 'color') currentDestroy = loadColorGame();
  }

  // Footer visibility: show on lobby, hide when entering a game
  if (footer) footer.style.display = 'flex';

  playMemoryBtn.addEventListener('click', () => {
    if (footer) footer.style.display = 'none';
    playTransition(()=>{ lobby.classList.remove('active'); gameScreen.classList.add('active'); startGameByName('memory'); });
  });

  playColorBtn.addEventListener('click', () => {
    if (footer) footer.style.display = 'none';
    playTransition(()=>{ lobby.classList.remove('active'); gameScreen.classList.add('active'); startGameByName('color'); });
  });

  backBtn.addEventListener('click', ()=> {
    if (currentDestroy) { try { currentDestroy(); } catch(e){} currentDestroy=null; }
    gameScreen.classList.remove('active');
    gameContainer.innerHTML = '';
    playTransition(()=> { lobby.classList.add('active'); if (footer) footer.style.display = 'flex'; });
  });

  // ensure brain visible
  const brainIcon = document.querySelector('.brain-icon');
  if (brainIcon) brainIcon.style.visibility='visible';

})();