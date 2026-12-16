// app.js - PlayBun 页面逻辑
window.APP_VERSION = '1.0.0';

// 1. Local JSON Data Structure (Matches Vue 3 games.json & categories.json)
    const CATEGORIES = [
      { slug: 'all', name: 'All Games', icon: 'sparkles', color: '#FFFFFF' },
      { slug: 'astra', name: 'GPT-6.3 Astra', icon: 'bot', color: 'var(--pastel-lavender)' },
    ];

    const GAMES_DATA = [];

    if (Array.isArray(window.ASTRA_GAMES)) {
      window.ASTRA_GAMES.forEach(game => GAMES_DATA.push(game));
    }

    let activeCategory = 'all';
    let searchQuery = '';
    const PAGE_SIZE = 20;
    let visibleCount = PAGE_SIZE;
    let currentFiltered = [];

    function escapeHtml(value) {
      return String(value ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[ch]));
    }

    function safeUrl(value) {
      const url = typeof value === 'string' ? value.trim() : '';
      return /^(https?:\/\/|\.\/|\/|assets\/)/i.test(url) ? url : '#';
    }

    function formatViews(value) {
      if (value === null || value === undefined) return '—';
      if (value >= 1000000) return (value / 1000000).toFixed(value >= 10000000 ? 0 : 1).replace(/\.0$/, '') + 'M';
      if (value >= 1000) return (value / 1000).toFixed(value >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'K';
      return String(value);
    }

    // 2. Render Category Pills
    function renderCategories() {
      const bar = document.getElementById('categoryBar');
      bar.innerHTML = CATEGORIES.map(cat => `
        <button 
          class="cat-btn ${activeCategory === cat.slug ? 'active' : ''}" 
          style="background-color: ${cat.color};"
          onclick="selectCategory('${cat.slug}')"
        >
          <i data-lucide="${cat.icon}" style="width:16px;height:16px;"></i>
          <span>${cat.name}</span>
        </button>
      `).join('');
      lucide.createIcons();
    }

    // 3. Render Filtered Game Cards
    function gameCardHtml(game) {
      const isAstra = game.isAstra === true;
      const artwork = game.coverUrl
        ? `<img class="cover-img" src="${escapeHtml(safeUrl(game.coverUrl))}" alt="" loading="lazy" referrerpolicy="no-referrer">`
        : `<i data-lucide="${isAstra ? 'image-off' : escapeHtml(game.icon)}" style="color:${isAstra ? '#B8A7D6' : escapeHtml(game.iconColor)};"></i>`;
      const metric = isAstra
        ? `<span class="card-rating"><i data-lucide="eye" style="width:13px;height:13px;"></i>${formatViews(game.views)}</span>`
        : `<span class="card-rating"><i data-lucide="star" style="width:13px;height:13px;fill:#FF8E3C;"></i>${escapeHtml(game.rating)}</span>`;
      const authorLine = isAstra
        ? `<p class="astra-author">@${escapeHtml(game.author || '未知作者')}${game.postDate ? ' · ' + escapeHtml(game.postDate) : ''}</p>`
        : '';
      const actionLabel = isAstra ? (game.playUrl ? '试玩' : '看原帖') : 'Play Now';
      const gradient = game.bgGradient || 'linear-gradient(135deg, #F4D2F1 0%, #D3C1EE 100%)';

      return `
      <article class="game-card" onclick="openDetail('${game.slug}')">
        <div class="card-thumb" style="background: ${escapeHtml(gradient)};">
          <span class="card-badge">${escapeHtml(game.categoryLabel)}</span>
          ${metric}
          ${artwork}
        </div>
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(game.title)}</h3>
          ${authorLine}
          <p class="card-tagline">${escapeHtml(game.tagline)}</p>
          <div class="card-tags">
            ${game.tags.map(tag => `<span class="mini-tag">#${escapeHtml(tag)}</span>`).join('')}
          </div>
          <div class="card-actions" onclick="event.stopPropagation()">
            <button class="btn-detail" onclick="openDetail('${game.slug}')">Details</button>
            <a 
              href="${escapeHtml(safeUrl(game.externalUrl))}" 
              target="_blank" 
              rel="noopener noreferrer nofollow" 
              class="btn-play"
            >
              <span>${actionLabel}</span>
              <i data-lucide="external-link" style="width:14px;height:14px;"></i>
            </a>
          </div>
        </div>
      </article>
    `;
    }

    function updateLoadMoreButton() {
      const wrap = document.getElementById('loadMoreWrap');
      const text = document.getElementById('loadMoreText');
      const remaining = currentFiltered.length - visibleCount;
      wrap.style.display = remaining > 0 ? 'flex' : 'none';
      if (remaining > 0) {
        text.textContent = `加载更多（剩余 ${remaining} 个）`;
      }
    }

    function loadMoreGames() {
      const nextItems = currentFiltered.slice(visibleCount, visibleCount + PAGE_SIZE);
      if (!nextItems.length) return;
      const grid = document.getElementById('gamesGrid');
      grid.insertAdjacentHTML('beforeend', nextItems.map(gameCardHtml).join(''));
      visibleCount += nextItems.length;
      updateLoadMoreButton();
      lucide.createIcons();
    }

    function renderGames() {
      const grid = document.getElementById('gamesGrid');
      const emptyState = document.getElementById('emptyState');
      const countEl = document.getElementById('gameCount');
      const headingEl = document.getElementById('sectionHeading');
      const astraNote = document.getElementById('astraNote');
      astraNote.style.display = activeCategory === 'astra' && !searchQuery.trim() ? 'flex' : 'none';

      const filtered = GAMES_DATA.filter(game => {
        const matchCat = activeCategory === 'all' || game.category === activeCategory;
        const q = searchQuery.toLowerCase().trim();
        const matchSearch = !q ||
          game.title.toLowerCase().includes(q) ||
          game.tagline.toLowerCase().includes(q) ||
          (game.author && game.author.toLowerCase().includes(q)) ||
          game.tags.some(t => t.toLowerCase().includes(q));
        return matchCat && matchSearch;
      });

      currentFiltered = filtered;
      visibleCount = PAGE_SIZE;

      const currentCatObj = CATEGORIES.find(c => c.slug === activeCategory);
      headingEl.textContent = searchQuery ? `Search: "${searchQuery}"` : (currentCatObj ? currentCatObj.name : 'All Games');
      countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'game' : 'games'}`;

      if (filtered.length === 0) {
        grid.innerHTML = '';
        emptyState.style.display = 'block';
        updateLoadMoreButton();
        lucide.createIcons();
        return;
      }

      emptyState.style.display = 'none';
      grid.innerHTML = filtered.slice(0, visibleCount).map(gameCardHtml).join('');
      updateLoadMoreButton();
      lucide.createIcons();
    }

    // 4. Navigation & Filtering Handlers
    function selectCategory(slug) {
      activeCategory = slug;
      renderCategories();
      renderGames();
    }

    function handleSearch() {
      searchQuery = document.getElementById('searchInput').value;
      // Ensure we are on home view when searching
      document.getElementById('detail-view').style.display = 'none';
      document.getElementById('home-view').style.display = 'block';
      renderGames();
    }

    function openDetail(slug) {
      const game = GAMES_DATA.find(g => g.slug === slug);
      if (!game) return;

      const isAstra = game.isAstra === true;
      const gradient = game.bgGradient || 'linear-gradient(135deg, #F4D2F1 0%, #D3C1EE 100%)';
      const artHtml = game.coverUrl
        ? `<img class="cover-img" src="${escapeHtml(safeUrl(game.coverUrl))}" alt="" referrerpolicy="no-referrer">`
        : `<i data-lucide="${isAstra ? 'image-off' : escapeHtml(game.icon)}" style="color:${isAstra ? '#B8A7D6' : escapeHtml(game.iconColor)};"></i>`;
      const artLabel = isAstra ? 'GPT-6.3 Astra 游戏' : '100% Free HTML5';

      const metaHtml = isAstra
        ? `
            <div class="meta-chip">
              <i data-lucide="user" style="width:17px;height:17px;color:#FF7E9D;"></i>
              <span>@${escapeHtml(game.author || '未知作者')}</span>
            </div>
            <div class="meta-chip">
              <i data-lucide="eye" style="width:17px;height:17px;color:#FF8E3C;"></i>
              <span>${formatViews(game.views)} 浏览</span>
            </div>
            <div class="meta-chip">
              <i data-lucide="calendar-days" style="width:17px;height:17px;color:#7D63B8;"></i>
              <span>${escapeHtml(game.postDate || game.publishedAt || '日期未知')}</span>
            </div>
            <div class="meta-chip">
              <i data-lucide="globe" style="width:17px;height:17px;color:#7D63B8;"></i>
              <span>${escapeHtml(game.sourceSite)}</span>
            </div>
          `
        : `
            <div class="meta-chip">
              <i data-lucide="gamepad-2" style="width:17px;height:17px;color:#FF7E9D;"></i>
              <span>Controls: ${escapeHtml(game.controls)}</span>
            </div>
            <div class="meta-chip">
              <i data-lucide="star" style="width:17px;height:17px;color:#FF8E3C;"></i>
              <span>Rating: ${escapeHtml(game.rating)} / 5.0</span>
            </div>
            <div class="meta-chip">
              <i data-lucide="globe" style="width:17px;height:17px;color:#7D63B8;"></i>
              <span>Host: ${escapeHtml(game.sourceSite)}</span>
            </div>
          `;

      const linksHtml = isAstra
        ? `
            <div class="astra-detail-links">
              ${game.postUrl ? `<a href="${escapeHtml(safeUrl(game.postUrl))}" target="_blank" rel="noopener noreferrer nofollow"><i data-lucide="external-link" style="width:14px;height:14px;"></i>原帖</a>` : ''}
              ${game.repoUrl ? `<a href="${escapeHtml(safeUrl(game.repoUrl))}" target="_blank" rel="noopener noreferrer nofollow"><i data-lucide="github" style="width:14px;height:14px;"></i>源码</a>` : ''}
              <a href="${escapeHtml(safeUrl(game.sourceUrl))}" target="_blank" rel="noopener noreferrer nofollow"><i data-lucide="library" style="width:14px;height:14px;"></i>来源目录</a>
            </div>
          `
        : '';

      const primaryLabel = isAstra ? (game.playUrl ? '前往试玩' : '查看原帖') : 'Play Now on Official Site';
      const noticeHtml = isAstra
        ? `<p class="external-notice"><i data-lucide="shield-check" style="width:15px;height:15px;color:#2E9E6B;"></i>帖子来自深蓝AI游戏，版权归原作者所有；链接在新标签页打开。</p>`
        : `<p class="external-notice"><i data-lucide="shield-check" style="width:15px;height:15px;color:#2E9E6B;"></i>Opens directly on the third-party game site in a new tab (No iframe, no downloads).</p>`;

      document.title = isAstra
        ? `${game.title} - GPT-6.3 Astra - PlayBun`
        : `Play ${game.title} Online Free - PlayBun`;
      document.getElementById('home-view').style.display = 'none';
      document.getElementById('detail-view').style.display = 'block';

      document.getElementById('detailContent').innerHTML = `
        <div class="detail-artwork" style="background: ${escapeHtml(gradient)};">
          ${artHtml}
          <span style="position:relative;z-index:1;margin-top:12px;font-weight:800;font-size:13px;background:rgba(255,255,255,0.85);padding:5px 14px;border-radius:999px;">
            ${artLabel}
          </span>
        </div>

        <div>
          <div class="card-tags" style="margin-bottom:8px;">
            <span class="mini-tag" style="background:#F3E8FF;color:#7D63B8;">${escapeHtml(game.categoryLabel)}</span>
            ${game.tags.map(t => `<span class="mini-tag">#${escapeHtml(t)}</span>`).join('')}
          </div>

          <h1 class="detail-title">${escapeHtml(game.title)}</h1>
          <p style="font-size:16px;color:var(--color-text-muted);">${escapeHtml(game.description)}</p>

          <div class="detail-meta">
            ${metaHtml}
          </div>

          <a 
            href="${escapeHtml(safeUrl(game.externalUrl))}" 
            target="_blank" 
            rel="noopener noreferrer nofollow" 
            class="btn-play-huge"
          >
            <i data-lucide="${isAstra ? (game.playUrl ? 'play' : 'external-link') : 'play'}" style="width:22px;height:22px;fill:currentColor;"></i>
            <span>${primaryLabel}</span>
            <i data-lucide="external-link" style="width:18px;height:18px;"></i>
          </a>

          ${linksHtml}
          ${noticeHtml}
        </div>
      `;

      window.scrollTo({ top: 0, behavior: 'smooth' });
      lucide.createIcons();
    }

    function showHome(e) {
      if (e) e.preventDefault();
      document.title = 'PlayBun - GPT-6.3 Astra Games';
      document.getElementById('detail-view').style.display = 'none';
      document.getElementById('home-view').style.display = 'block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Initialize
    renderCategories();
    renderGames();
