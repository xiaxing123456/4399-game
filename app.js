// app.js - PlayBun 策展逻辑
window.APP_VERSION = '1.1.0';

const GAMES_DATA = Array.isArray(window.ASTRA_GAMES) ? window.ASTRA_GAMES.slice() : [];
const FAV_KEY = 'playbun.favorites.v1';
const PAGE_SIZE = 20;
const SPOTLIGHT_SLUG = 'astra-aftershock';

const VIEWS = [
  { slug: 'picked', name: '编辑精选', icon: 'sparkles', color: '#FFFFFF' },
  { slug: 'hot', name: '本周热门', icon: 'flame', color: '#FFE3D6' },
  { slug: 'new', name: '最新上线', icon: 'clock', color: 'var(--pastel-mint)' },
  { slug: 'favorites', name: '我的收藏', icon: 'bookmark', color: 'var(--pastel-periwinkle)' },
  { slug: 'all', name: '全部游戏', icon: 'layout-grid', color: '#FFFFFF' },
];

const TYPE_INFO = {
  '沙盒拆建': { note: '没有标准答案，进去先拆两栋楼再说。', audience: '喜欢自由发挥的人', time: '5-15 分钟', device: '电脑更顺手' },
  '竞速驾驶': { note: '上手快，适合来一局短平快的速度比拼。', audience: '想直接开一把的人', time: '3-10 分钟', device: '电脑 / 触屏均可' },
  '射击动作': { note: '爽感优先，适合想活动手指的时候点开。', audience: '喜欢轻度刺激的人', time: '3-8 分钟', device: '电脑更顺手' },
  '解谜挑战': { note: '想动脑几分钟，这款适合先试试。', audience: '喜欢琢磨机制的人', time: '5-12 分钟', device: '电脑 / 触屏均可' },
  '像素复古': { note: '复古味很足，怀旧玩家大概率会对胃口。', audience: '像素风爱好者', time: '5-15 分钟', device: '电脑 / 触屏均可' },
  '模拟生活': { note: '节奏慢一点，适合随便逛逛看看。', audience: '喜欢经营与小镇的人', time: '10 分钟以上', device: '电脑更顺手' },
  '休闲小品': { note: '规则不重，打开就能懂，适合随手玩。', audience: '想轻松一下的人', time: '2-6 分钟', device: '手机也能玩' },
  'AI 实验': { note: '更像一个 AI 创意实验，看看现在还能这么玩。', audience: '想看 AI 新玩法的人', time: '2-8 分钟', device: '浏览器即可' },
};

const COLLECTIONS = [
  { slug: 'sandbox', name: '沙盒拆建', type: '沙盒拆建', icon: 'hammer', tint: 'var(--pastel-pink)', desc: '没有目标，自己找乐子' },
  { slug: 'racing', name: '竞速驾驶', type: '竞速驾驶', icon: 'car', tint: 'var(--pastel-lavender)', desc: '方向盘握好，直接出发' },
  { slug: 'shooter', name: '射击动作', type: '射击动作', icon: 'crosshair', tint: '#FFE3D6', desc: '短平快，爽感优先' },
  { slug: 'life', name: '模拟生活', type: '模拟生活', icon: 'home', tint: 'var(--pastel-mint)', desc: '慢慢经营，随便逛逛' },
  { slug: 'casual', name: '休闲小品', type: '休闲小品', icon: 'coffee', tint: 'var(--pastel-sage)', desc: '打开就懂，随手一玩' },
  { slug: 'pixel', name: '像素复古', type: '像素复古', icon: 'gamepad-2', tint: 'var(--pastel-periwinkle)', desc: '老玩家熟悉的味道' },
  { slug: 'puzzle', name: '解谜挑战', type: '解谜挑战', icon: 'puzzle', tint: '#FFF1CC', desc: '给大脑五分钟' },
  { slug: 'experiment', name: 'AI 实验', type: 'AI 实验', icon: 'bot', tint: '#F3E8FF', desc: '看看 AI 还能怎么玩' },
];

const WEEKLY_PICKS = [
  { slug: 'astra-aftershock', note: '城市沙盒里拆楼、摆荡、共建，最像“随便玩玩就很快乐”的一款。' },
  { slug: 'astra-koharu-village', note: '慢节奏村庄模拟，适合不想被输赢追着跑的时候。' },
  { slug: 'astra-black-rain', note: '浏览量和完成度都很高，想看 3D 动作实验先从它开始。' },
  { slug: 'astra-shuto-edenfall', note: '赛博开放世界赛车，画面野心很大，适合大屏体验。' },
  { slug: 'astra-guizang-isle', note: '中文氛围很浓的休闲小品，点开就能静静逛一会儿。' },
];

let activeView = 'picked';
let activeCollection = null;
let searchQuery = '';
let currentFiltered = [];
let visibleCount = PAGE_SIZE;
let favorites = loadFavorites();
let suppressHash = false;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function safeUrl(value) {
  const url = typeof value === 'string' ? value.trim() : '';
  if (!url || url.startsWith('//')) return '#';
  if (/^(assets\/|\.\/|\/)[^/]/.test(url)) return url;
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? url : '#';
  } catch (e) {
    return '#';
  }
}

function formatViews(value) {
  if (value === null || value === undefined) return '暂无数据';
  if (value >= 1000000) return (value / 1000000).toFixed(value >= 10000000 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (value >= 1000) return (value / 1000).toFixed(value >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'K';
  return String(value);
}

function loadFavorites() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(FAV_KEY) || '[]');
    return new Set(Array.isArray(saved) ? saved : []);
  } catch (e) {
    return new Set();
  }
}

function saveFavorites() {
  try {
    window.localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(favorites)));
  } catch (e) {
    // 本地存储不可用时，收藏仅保留在当前页面会话中
  }
}

function textOf(game) {
  return [game.title, game.tagline, game.description, game.author, game.categoryLabel]
    .concat(Array.isArray(game.tags) ? game.tags : [])
    .join(' ')
    .toLowerCase();
}

function primaryType(game) {
  const text = textOf(game);
  const tags = (Array.isArray(game.tags) ? game.tags : []).map(t => String(t).toLowerCase());

  if (/沙盒|拆楼|共建|开放世界|建造/.test(text)) return '沙盒拆建';
  if (/竞速|赛车|驾驶|漂移|rally|racer|drive/.test(text) || tags.includes('竞速')) return '竞速驾驶';
  if (tags.includes('射击') || /射击|枪|激光|无人机|蜘蛛|战斗/.test(text)) return '射击动作';
  if (/解谜|谜题|逃脱|puzzle|brain/.test(text)) return '解谜挑战';
  if (/像素|复古|pixel|8bit|retro/.test(text)) return '像素复古';
  if (/村庄|小镇|经营|生活|模拟|养成/.test(text) || tags.includes('模拟')) return '模拟生活';
  if (tags.includes('休闲')) return '休闲小品';
  return 'AI 实验';
}

function typeInfo(game) {
  return TYPE_INFO[primaryType(game)] || TYPE_INFO['AI 实验'];
}

function gameBySlug(slug) {
  return GAMES_DATA.find(game => game.slug === slug);
}

function displayTags(game) {
  const tags = (Array.isArray(game.tags) ? game.tags : [])
    .filter(tag => !String(tag).includes('/'))
    .slice(0, 3);
  return tags.length ? tags : [primaryType(game)];
}

function coverHtml(game, className, eager) {
  if (!game.coverUrl) {
    return `<div class="cover-fallback ${className || 'cover-img'}"><i data-lucide="image-off" style="width:32px;height:32px;color:#B8A7D6;"></i></div>`;
  }
  return `<img class="${className || 'cover-img'}" src="${escapeHtml(safeUrl(game.coverUrl))}" alt="${escapeHtml(game.title)}封面" loading="${eager ? 'eager' : 'lazy'}" referrerpolicy="no-referrer">`;
}

function favoriteButtonHtml(game, compact) {
  const active = favorites.has(game.slug);
  const cls = compact ? 'fav-btn' : 'btn-favorite';
  return `
    <button class="${cls} ${active ? 'is-active' : ''}" data-action="favorite" data-fav-slug="${escapeHtml(game.slug)}" aria-pressed="${active ? 'true' : 'false'}" aria-label="${active ? '取消收藏' : '收藏'} ${escapeHtml(game.title)}">
      <i data-lucide="heart" style="width:${compact ? 15 : 18}px;height:${compact ? 15 : 18}px;"></i>
      ${compact ? '' : `<span class="fav-label">${active ? '已收藏' : '收藏'}</span>`}
    </button>
  `;
}

function renderViews() {
  const bar = document.getElementById('categoryBar');
  bar.innerHTML = VIEWS.map(view => `
    <button class="view-btn ${activeView === view.slug && !activeCollection ? 'active' : ''}" data-action="view" data-value="${view.slug}" style="--chip:${view.color}">
      <i data-lucide="${view.icon}" style="width:16px;height:16px;"></i>
      <span>${view.name}</span>
      ${view.slug === 'favorites' ? `<b>${favorites.size}</b>` : ''}
    </button>
  `).join('');
}

function renderCollections() {
  const bar = document.getElementById('collectionsBar');
  bar.innerHTML = COLLECTIONS.map(item => {
    const count = GAMES_DATA.filter(game => primaryType(game) === item.type).length;
    return `
      <button class="collection-card ${activeCollection === item.slug ? 'active' : ''}" data-action="collection" data-value="${item.slug}" style="--tint:${item.tint}">
        <span class="collection-icon"><i data-lucide="${item.icon}" style="width:18px;height:18px;"></i></span>
        <strong>${item.name}</strong>
        <span>${item.desc}</span>
        <em>${count} 款</em>
      </button>
    `;
  }).join('');
}

function renderAuthors() {
  const bar = document.getElementById('authorsBar');
  const counts = {};
  GAMES_DATA.forEach(game => {
    const author = game.author || '未知作者';
    counts[author] = (counts[author] || 0) + 1;
  });
  const authors = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10);

  bar.innerHTML = authors.map(([author, count]) => `
    <button class="author-card" data-action="author" data-value="${escapeHtml(author)}">
      <span class="author-avatar">${escapeHtml(String(author).replace(' 推荐', '').charAt(0).toUpperCase())}</span>
      <strong>@${escapeHtml(String(author).replace(' 推荐', ''))}</strong>
      <em>${count} 款</em>
    </button>
  `).join('');
}

function renderSpotlight() {
  const game = gameBySlug(SPOTLIGHT_SLUG) || GAMES_DATA[0];
  if (!game) return;
  const info = typeInfo(game);

  document.getElementById('spotlightCard').innerHTML = `
    <div class="spotlight-card">
      <div class="spotlight-cover">${coverHtml(game, 'cover-img', true)}</div>
      <div class="spotlight-body">
        <span class="eyebrow">BUN 今日主打 · ${escapeHtml(primaryType(game))}</span>
        <h3>${escapeHtml(game.title)}</h3>
        <p class="spotlight-note">${escapeHtml(WEEKLY_PICKS[0] && WEEKLY_PICKS[0].slug === game.slug ? WEEKLY_PICKS[0].note : info.note)}</p>
        <div class="decision-chips">
          <span class="decision-chip">适合：${escapeHtml(info.audience)}</span>
          <span class="decision-chip">耗时：${escapeHtml(info.time)}</span>
          <span class="decision-chip">设备：${escapeHtml(info.device)}</span>
        </div>
        <div class="spotlight-actions">
          <button class="btn-soft primary" data-action="detail" data-slug="${escapeHtml(game.slug)}">看看这款</button>
          <button class="btn-soft" data-action="random"><i data-lucide="shuffle" style="width:15px;height:15px;"></i> 换一个</button>
        </div>
      </div>
    </div>
  `;
}

function renderWeekly() {
  document.getElementById('weeklyPicks').innerHTML = WEEKLY_PICKS.map((pick, index) => {
    const game = gameBySlug(pick.slug);
    if (!game) return '';
    return `
      <button class="pick-card" data-action="detail" data-slug="${escapeHtml(game.slug)}">
        <span class="pick-rank">${String(index + 1).padStart(2, '0')}</span>
        ${coverHtml(game, 'pick-cover', false)}
        <span class="pick-text">
          <strong>${escapeHtml(game.title)}</strong>
          <small>${escapeHtml(pick.note)}</small>
        </span>
      </button>
    `;
  }).join('');
}

function gameCardHtml(game) {
  const type = primaryType(game);
  const info = typeInfo(game);
  const actionLabel = game.playUrl ? '去试玩' : '看原帖';
  const gradient = game.bgGradient || 'linear-gradient(135deg, #F4D2F1 0%, #D3C1EE 100%)';

  return `
    <article class="game-card" data-action="detail" data-slug="${escapeHtml(game.slug)}" tabindex="0" role="button" aria-label="查看 ${escapeHtml(game.title)} 详情">
      <div class="card-thumb" style="background:${escapeHtml(gradient)};">
        <span class="card-badge">${escapeHtml(type)}</span>
        <span class="card-rating"><i data-lucide="eye" style="width:13px;height:13px;"></i>${formatViews(game.views)}</span>
        ${favoriteButtonHtml(game, true)}
        ${coverHtml(game, 'cover-img', false)}
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(game.title)}</h3>
        <button class="author-line" data-action="author" data-value="${escapeHtml(game.author || '未知作者')}">@${escapeHtml(game.author || '未知作者')}${game.postDate ? ' · ' + escapeHtml(game.postDate) : ''}</button>
        <p class="card-tagline">${escapeHtml(game.tagline || game.description || '')}</p>
        <p class="editor-note"><i data-lucide="sparkles"></i><span>${escapeHtml(info.note)}</span></p>
        <div class="card-tags">
          ${displayTags(game).map(tag => `<button class="mini-tag-button" data-action="tag" data-value="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`).join('')}
        </div>
        <div class="card-actions">
          <button class="btn-detail" data-action="detail" data-slug="${escapeHtml(game.slug)}">详情</button>
          <a href="${escapeHtml(safeUrl(game.externalUrl))}" target="_blank" rel="noopener noreferrer nofollow" class="btn-play" data-action="external">
            <span>${actionLabel}</span>
            <i data-lucide="external-link" style="width:14px;height:14px;"></i>
          </a>
        </div>
      </div>
    </article>
  `;
}

function miniGameCardHtml(game) {
  return `
    <button class="mini-card" data-action="detail" data-slug="${escapeHtml(game.slug)}">
      ${coverHtml(game, 'mini-cover', false)}
      <span>
        <strong>${escapeHtml(game.title)}</strong>
        <small>${escapeHtml(primaryType(game))}</small>
      </span>
    </button>
  `;
}

function getViewGames() {
  let list = GAMES_DATA.slice();

  if (activeCollection) {
    const collection = COLLECTIONS.find(item => item.slug === activeCollection);
    list = list.filter(game => primaryType(game) === (collection ? collection.type : activeCollection));
  } else if (!searchQuery.trim()) {
    if (activeView === 'picked') {
      list = WEEKLY_PICKS.map(pick => gameBySlug(pick.slug)).filter(Boolean);
    } else if (activeView === 'hot') {
      list.sort((a, b) => (Number(b.views) || 0) - (Number(a.views) || 0));
    } else if (activeView === 'new') {
      list.sort((a, b) => String(b.publishedAt || b.postDate || '').localeCompare(String(a.publishedAt || a.postDate || '')));
    } else if (activeView === 'favorites') {
      list = list.filter(game => favorites.has(game.slug));
    }
  }

  const query = searchQuery.toLowerCase().trim();
  if (query) {
    list = list.filter(game => textOf(game).includes(query) || primaryType(game).toLowerCase().includes(query));
  }

  return list;
}

function currentHeading() {
  if (searchQuery.trim()) return `搜索：${searchQuery.trim()}`;
  if (activeCollection) {
    const collection = COLLECTIONS.find(item => item.slug === activeCollection);
    return collection ? collection.name : '全部游戏';
  }
  const view = VIEWS.find(item => item.slug === activeView);
  return view ? view.name : '编辑精选';
}

function updateLoadMoreButton() {
  const wrap = document.getElementById('loadMoreWrap');
  const text = document.getElementById('loadMoreText');
  const remaining = currentFiltered.length - visibleCount;
  wrap.style.display = remaining > 0 ? 'flex' : 'none';
  if (remaining > 0) text.textContent = `加载更多（剩余 ${remaining} 个）`;
}

function renderGames() {
  const grid = document.getElementById('gamesGrid');
  const emptyState = document.getElementById('emptyState');
  const emptyTitle = document.getElementById('emptyTitle');
  const emptyDesc = document.getElementById('emptyDesc');
  const countEl = document.getElementById('gameCount');
  const headingEl = document.getElementById('sectionHeading');
  const astraNote = document.getElementById('astraNote');

  astraNote.style.display = 'flex';
  currentFiltered = getViewGames();
  visibleCount = PAGE_SIZE;

  headingEl.textContent = currentHeading();
  countEl.textContent = `${currentFiltered.length} 款游戏`;

  if (!currentFiltered.length) {
    grid.innerHTML = '';
    emptyTitle.textContent = activeView === 'favorites' && !searchQuery && !activeCollection ? '收藏夹还是空的' : '没有找到匹配的游戏';
    emptyDesc.textContent = activeView === 'favorites' && !searchQuery && !activeCollection
      ? '点卡片右上角的小心心，喜欢的游戏就会出现在这里。'
      : '换个关键词，或者去「编辑精选」看看。';
    emptyState.style.display = 'block';
    updateLoadMoreButton();
    syncFavoriteButtons();
    lucide.createIcons();
    return;
  }

  emptyState.style.display = 'none';
  grid.innerHTML = currentFiltered.slice(0, visibleCount).map(gameCardHtml).join('');
  updateLoadMoreButton();
  syncFavoriteButtons();
  lucide.createIcons();
}

function loadMoreGames() {
  const nextItems = currentFiltered.slice(visibleCount, visibleCount + PAGE_SIZE);
  if (!nextItems.length) return;
  document.getElementById('gamesGrid').insertAdjacentHTML('beforeend', nextItems.map(gameCardHtml).join(''));
  visibleCount += nextItems.length;
  updateLoadMoreButton();
  syncFavoriteButtons();
  lucide.createIcons();
}

function renderAll() {
  renderViews();
  renderCollections();
  renderAuthors();
  renderSpotlight();
  renderWeekly();
  renderGames();
  syncFavoriteButtons();
  lucide.createIcons();
}

function scrollToId(id) {
  const target = document.getElementById(id);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function selectView(slug) {
  activeView = slug;
  activeCollection = null;
  searchQuery = '';
  document.getElementById('searchInput').value = '';
  renderViews();
  renderCollections();
  renderGames();
  scrollToId('library');
}

function selectCollection(slug) {
  activeCollection = activeCollection === slug ? null : slug;
  activeView = 'all';
  searchQuery = '';
  document.getElementById('searchInput').value = '';
  renderViews();
  renderCollections();
  renderGames();
  scrollToId('library');
}

function selectAuthor(author) {
  searchQuery = author;
  activeView = 'all';
  activeCollection = null;
  document.getElementById('searchInput').value = author;
  renderViews();
  renderCollections();
  renderGames();
  scrollToId('library');
}

function selectTag(tag) {
  searchQuery = tag;
  activeView = 'all';
  activeCollection = null;
  document.getElementById('searchInput').value = tag;
  renderViews();
  renderCollections();
  renderGames();
  scrollToId('library');
}

function handleSearch() {
  searchQuery = document.getElementById('searchInput').value;
  activeView = 'all';
  activeCollection = null;
  if (document.getElementById('detail-view').style.display !== 'none') showHome(false);
  renderViews();
  renderCollections();
  renderGames();
}

function toggleFavorite(slug) {
  if (favorites.has(slug)) favorites.delete(slug);
  else favorites.add(slug);
  saveFavorites();
  renderViews();
  if (activeView === 'favorites' && !searchQuery && !activeCollection) renderGames();
  syncFavoriteButtons();
}

function syncFavoriteButtons() {
  document.querySelectorAll('[data-fav-slug]').forEach(button => {
    const active = favorites.has(button.dataset.favSlug);
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    const label = button.querySelector('.fav-label');
    if (label) label.textContent = active ? '已收藏' : '收藏';
  });
}

function randomGame() {
  const pool = currentFiltered.length ? currentFiltered : GAMES_DATA;
  if (!pool.length) return;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  openDetail(pick.slug);
}

function relatedHtml(title, icon, list) {
  if (!list.length) return '';
  return `
    <section class="related-section">
      <div class="section-heading-row">
        <h2><i data-lucide="${icon}" style="color:#7D63B8;"></i> ${title}</h2>
        <span>再看一眼，说不定更对胃口</span>
      </div>
      <div class="related-grid">${list.slice(0, 4).map(miniGameCardHtml).join('')}</div>
    </section>
  `;
}

function openDetail(slug, updateHash) {
  const game = gameBySlug(slug);
  if (!game) return;

  const type = primaryType(game);
  const info = typeInfo(game);
  const gradient = game.bgGradient || 'linear-gradient(135deg, #F4D2F1 0%, #D3C1EE 100%)';
  const samePost = GAMES_DATA.filter(item => item.slug !== game.slug && item.postUrl && item.postUrl === game.postUrl);
  const sameAuthor = GAMES_DATA.filter(item => item.slug !== game.slug && item.author === game.author);
  const similar = GAMES_DATA.filter(item => item.slug !== game.slug && primaryType(item) === type);
  const primaryLabel = game.playUrl ? '前往试玩' : '查看原帖';

  document.title = `${game.title} - PlayBun AI 小游戏`;
  document.getElementById('home-view').style.display = 'none';
  document.getElementById('detail-view').style.display = 'block';

  document.getElementById('detailContent').innerHTML = `
    <div class="detail-card">
      <div class="detail-artwork" style="background:${escapeHtml(gradient)};">
        ${coverHtml(game, 'cover-img', true)}
        <span class="detail-art-label">${escapeHtml(type)}</span>
      </div>

      <div>
        <div class="card-tags">
          <span class="mini-tag type-tag">${escapeHtml(type)}</span>
          ${displayTags(game).map(tag => `<button class="mini-tag-button" data-action="tag" data-value="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`).join('')}
        </div>

        <h1 class="detail-title">${escapeHtml(game.title)}</h1>
        <div class="editor-banner"><i data-lucide="sparkles" style="width:16px;height:16px;display:inline;vertical-align:-2px;margin-right:6px;"></i>${escapeHtml(info.note)}</div>
        <p style="font-size:15px;color:var(--color-text-muted);">${escapeHtml(game.description || game.tagline || '')}</p>

        <div class="detail-meta">
          <button class="meta-chip meta-button" data-action="author" data-value="${escapeHtml(game.author || '未知作者')}"><i data-lucide="user" style="width:16px;height:16px;color:#FF7E9D;"></i>@${escapeHtml(game.author || '未知作者')}</button>
          <span class="meta-chip"><i data-lucide="eye" style="width:16px;height:16px;color:#FF8E3C;"></i>${formatViews(game.views)} 浏览</span>
          <span class="meta-chip"><i data-lucide="clock" style="width:16px;height:16px;color:#7D63B8;"></i>${escapeHtml(game.postDate || game.publishedAt || '日期未知')}</span>
          <span class="meta-chip"><i data-lucide="globe" style="width:16px;height:16px;color:#7D63B8;"></i>${escapeHtml(game.sourceSite || '深蓝AI游戏')}</span>
        </div>

        <div class="decision-chips detail-decision">
          <span class="decision-chip">适合：${escapeHtml(info.audience)}</span>
          <span class="decision-chip">耗时：${escapeHtml(info.time)}</span>
          <span class="decision-chip">设备：${escapeHtml(info.device)}</span>
        </div>

        <div class="detail-actions">
          <a href="${escapeHtml(safeUrl(game.externalUrl))}" target="_blank" rel="noopener noreferrer nofollow" class="btn-play-huge" data-action="external">
            <i data-lucide="${game.playUrl ? 'play' : 'external-link'}" style="width:21px;height:21px;fill:currentColor;"></i>
            <span>${primaryLabel}</span>
            <i data-lucide="external-link" style="width:17px;height:17px;"></i>
          </a>
          ${favoriteButtonHtml(game, false)}
        </div>

        <div class="astra-detail-links">
          ${game.postUrl ? `<a href="${escapeHtml(safeUrl(game.postUrl))}" target="_blank" rel="noopener noreferrer nofollow" data-action="external"><i data-lucide="external-link" style="width:14px;height:14px;"></i>原帖</a>` : ''}
          ${game.repoUrl ? `<a href="${escapeHtml(safeUrl(game.repoUrl))}" target="_blank" rel="noopener noreferrer nofollow" data-action="external"><i data-lucide="github" style="width:14px;height:14px;"></i>源码</a>` : ''}
          ${game.sourceUrl ? `<a href="${escapeHtml(safeUrl(game.sourceUrl))}" target="_blank" rel="noopener noreferrer nofollow" data-action="external"><i data-lucide="library" style="width:14px;height:14px;"></i>来源目录</a>` : ''}
        </div>

        <p class="external-notice"><i data-lucide="shield-check" style="width:15px;height:15px;color:#2E9E6B;"></i>试玩链接会前往第三方页面，版权归原作者所有。</p>
      </div>
    </div>

    ${relatedHtml('同原帖的其他游戏', 'layers', samePost)}
    ${relatedHtml('这位作者的其他作品', 'user', sameAuthor)}
    ${relatedHtml('玩法相近，也可以试试', 'sparkles', similar)}
  `;

  window.scrollTo({ top: 0, behavior: 'smooth' });
  syncFavoriteButtons();
  lucide.createIcons();

  if (updateHash !== false) {
    suppressHash = true;
    window.location.hash = '#/game/' + encodeURIComponent(game.slug);
    window.setTimeout(() => { suppressHash = false; }, 80);
  }
}

function showHome(updateHash) {
  document.title = 'PlayBun - 每天挑点值得玩的 AI 小游戏';
  document.getElementById('detail-view').style.display = 'none';
  document.getElementById('home-view').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (updateHash !== false && window.location.hash && window.location.hash !== '#/') {
    suppressHash = true;
    window.location.hash = '#/';
    window.setTimeout(() => { suppressHash = false; }, 80);
  }
}

function routeFromHash() {
  if (suppressHash) return;
  let hash = '';
  try {
    hash = decodeURIComponent(window.location.hash || '');
  } catch (e) {
    hash = window.location.hash || '';
  }
  const match = hash.match(/^#\/game\/(.+)$/);
  if (match && gameBySlug(match[1])) openDetail(match[1], false);
  else showHome(false);
}

function onDelegatedClick(event) {
  const target = event.target.closest('[data-action]');
  if (!target) return;

  const action = target.dataset.action;
  if (action === 'external') return;

  if (action === 'home') {
    event.preventDefault();
    showHome();
  } else if (action === 'detail') {
    openDetail(target.dataset.slug);
  } else if (action === 'view') {
    selectView(target.dataset.value);
  } else if (action === 'collection') {
    selectCollection(target.dataset.value);
  } else if (action === 'author') {
    selectAuthor(target.dataset.value);
  } else if (action === 'tag') {
    selectTag(target.dataset.value);
  } else if (action === 'favorite') {
    event.preventDefault();
    event.stopPropagation();
    toggleFavorite(target.dataset.favSlug);
  } else if (action === 'random') {
    randomGame();
  } else if (action === 'load-more') {
    loadMoreGames();
  } else if (action === 'scroll') {
    scrollToId(target.dataset.value);
  }
}

function onDelegatedKeydown(event) {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const card = event.target.closest('.game-card[data-action="detail"]');
  if (!card || event.target !== card) return;
  event.preventDefault();
  openDetail(card.dataset.slug);
}

document.addEventListener('click', onDelegatedClick);
document.addEventListener('keydown', onDelegatedKeydown);
window.addEventListener('hashchange', routeFromHash);

renderAll();
routeFromHash();
