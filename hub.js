// Gamer Hub polish pack: dark/light theme, per-game star ratings, a daily challenge, achievements, and search.
// Everything is saved on the visitor's own device (localStorage); nothing is uploaded.
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  // ---- theme ----
  const THEME_KEY = 'gamerhub_theme';
  const body = document.body;
  function applyTheme(t) { body.setAttribute('data-theme', t); const b = $('#themeBtn'); if (b) b.innerHTML = t === 'light' ? '🌙 Dark' : '☀️ Light'; }
  applyTheme(get(THEME_KEY, 'dark'));
  window.__toggleTheme = () => { const t = body.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; set(THEME_KEY, t); applyTheme(t); };

  // ---- gather the game cards already in the HTML ----
  const cards = $$('.game-card');
  const games = cards.map(c => ({ el: c, file: c.getAttribute('href'), title: c.querySelector('h3').textContent.trim(), emoji: c.querySelector('.emoji').textContent.trim() }));

  // ---- ratings (the visitor's own, saved locally) ----
  const RATE_KEY = 'gamerhub_ratings';
  let ratings = get(RATE_KEY, {});
  function renderStars(g) {
    let box = g.el.querySelector('.stars');
    if (!box) { box = document.createElement('div'); box.className = 'stars'; box.title = 'Rate this game'; g.el.appendChild(box); }
    const r = ratings[g.file] || 0;
    box.innerHTML = [1, 2, 3, 4, 5].map(i => `<span data-i="${i}" class="${i <= r ? 'lit' : ''}">★</span>`).join('');
    box.querySelectorAll('span').forEach(s => s.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const i = +s.dataset.i; ratings[g.file] = ratings[g.file] === i ? 0 : i; set(RATE_KEY, ratings); renderStars(g); refreshAchievements();
    }));
  }
  games.forEach(renderStars);

  // ---- track which games were opened (for achievements) ----
  const PLAYED_KEY = 'gamerhub_played';
  let played = get(PLAYED_KEY, []);
  games.forEach(g => g.el.addEventListener('click', () => { if (!played.includes(g.file)) { played.push(g.file); set(PLAYED_KEY, played); } }));
  // mark already-played cards
  function markPlayed() { games.forEach(g => { if (played.includes(g.file) && !g.el.querySelector('.newtag')) { let p = g.el.querySelector('.played'); if (!p) { p = document.createElement('span'); p.className = 'played'; p.textContent = '✓'; p.title = 'Played'; g.el.appendChild(p); } } }); }
  markPlayed();

  // ---- daily challenge (same for everyone on a given day; based on the date) ----
  const day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
  if (games.length) {
    const pickable = games.filter(g => !/visualizer|draw/.test(g.file)); // a game, not an app
    const g = (pickable.length ? pickable : games)[day % (pickable.length || games.length)];
    const d = $('#daily');
    if (d) { d.href = g.file; d.querySelector('.ico').textContent = g.emoji; d.querySelector('h3').textContent = `Play ${g.title}`; }
  }

  // ---- achievements ----
  const ACH = [
    { id: 'first', ico: '🎮', nm: 'First Play', test: () => played.length >= 1 },
    { id: 'five', ico: '🕹️', nm: 'Gamer', test: () => played.length >= 5 },
    { id: 'ten', ico: '🔥', nm: 'Addicted', test: () => played.length >= 10 },
    { id: 'all', ico: '🏆', nm: 'Completionist', test: () => games.every(g => played.includes(g.file)) },
    { id: 'artist', ico: '🎨', nm: 'Artist', test: () => played.some(f => /draw/.test(f)) },
    { id: 'dj', ico: '🎵', nm: 'DJ', test: () => played.some(f => /visualizer/.test(f)) },
    { id: 'critic', ico: '⭐', nm: 'Critic', test: () => Object.values(ratings).filter(Boolean).length >= 3 },
    { id: 'owl', ico: '🌙', nm: 'Night Owl', test: () => { const h = new Date().getHours(); return h >= 22 || h < 5; } },
  ];
  function refreshAchievements() {
    const row = $('#achRow'); if (!row) return;
    let unlocked = 0;
    row.innerHTML = ACH.map(a => { const on = a.test(); if (on) unlocked++; return `<div class="badge ${on ? 'on' : ''}" title="${on ? 'Unlocked!' : 'Locked'}"><div class="ico">${a.ico}</div><div class="nm">${a.nm}</div></div>`; }).join('');
    const c = $('#achCount'); if (c) c.textContent = `${unlocked} / ${ACH.length} unlocked`;
  }
  refreshAchievements();

  // ---- search / filter ----
  const search = $('#search');
  if (search) search.addEventListener('input', () => {
    const q = search.value.toLowerCase().trim();
    games.forEach(g => { const hit = !q || g.title.toLowerCase().includes(q) || (g.el.querySelector('p')?.textContent.toLowerCase().includes(q)); g.el.classList.toggle('hidden', !hit); });
  });
})();
