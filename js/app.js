(() => {
  const STORAGE_KEY = 'vibemate_state_v2';
  const DATA = window.VIBEMATE_DATA;
  const Vault = window.VibemateStorage;
  const Engine = window.VibemateMediaEngine;

  let customItems = [];

  const allCatalog = () => {
    const featured = Object.values(DATA.featuredByCategory);
    const merged = [...customItems, ...featured, ...DATA.mediaItems, ...DATA.liveChannels];
    const seen = new Set();
    return merged.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  };

  const defaultState = {
    activeTab: 'home',
    activeCategory: 'For you',
    searchQuery: '',
    showAllTrending: false,
    downloads: [], // [{ id, status: 'downloading' | 'completed', progress: 0..100, sizeBytes }]
    favorites: ['tr-city-lights'],
    history: [],
    profile: {
      name: 'Vibemate Member',
      initials: 'VM',
    },
    settings: {
      wifiOnly: true,
      quality: '4K',
      lossless: true,
    },
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      const validTabs = ['home', 'discover', 'downloads', 'library', 'settings'];
      const validCategories = ['For you', 'Music', 'Movies', 'Sports', 'News'];
      return {
        ...structuredClone(defaultState),
        ...parsed,
        activeTab: validTabs.includes(parsed.activeTab) ? parsed.activeTab : 'home',
        activeCategory: validCategories.includes(parsed.activeCategory) ? parsed.activeCategory : 'For you',
        searchQuery: typeof parsed.searchQuery === 'string' ? parsed.searchQuery : '',
        downloads: Array.isArray(parsed.downloads) ? parsed.downloads : [],
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [...defaultState.favorites],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        profile: { ...defaultState.profile, ...(parsed.profile || {}) },
        settings: {
          ...defaultState.settings,
          ...(parsed.settings || {}),
          quality: ['4K', '1080p', '720p'].includes(parsed.settings?.quality)
            ? parsed.settings.quality
            : defaultState.settings.quality,
        },
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues
    }
  }

  const playerState = {
    currentItem: null,
    isPlaying: false,
    isMuted: false,
    volume: 0.85,
    rate: 1,
    durationSec: 24,
    currentSec: 0,
  };

  const SPEEDS = [1, 1.25, 1.5, 2, 0.75];

  const el = {
    toggleFrameBtn: document.getElementById('toggleFrameBtn'),
    desktopImportBtn: document.getElementById('desktopImportBtn'),
    networkStatusPill: document.getElementById('networkStatusPill'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    openImportBtn: document.getElementById('openImportBtn'),
    profileBtn: document.getElementById('profileBtn'),
    avatarInitials: document.getElementById('avatarInitials'),
    mainScroll: document.getElementById('mainScroll'),
    searchForm: document.getElementById('searchForm'),
    searchInput: document.getElementById('searchInput'),
    searchClearBtn: document.getElementById('searchClearBtn'),
    searchBanner: document.getElementById('searchBanner'),
    searchBannerText: document.getElementById('searchBannerText'),
    resetSearchLink: document.getElementById('resetSearchLink'),
    categoryRow: document.getElementById('categoryRow'),
    featuredCard: document.getElementById('featuredCard'),
    featuredPlayArea: document.getElementById('featuredPlayArea'),
    featuredBadge: document.getElementById('featuredBadge'),
    featuredTitle: document.getElementById('featuredTitle'),
    featuredMeta: document.getElementById('featuredMeta'),
    featuredDownloadBtn: document.getElementById('featuredDownloadBtn'),
    seeAllFeaturedBtn: document.getElementById('seeAllFeaturedBtn'),
    trendingGrid: document.getElementById('trendingGrid'),
    viewMoreTrendingBtn: document.getElementById('viewMoreTrendingBtn'),
    liveChannelsList: document.getElementById('liveChannelsList'),
    discoverList: document.getElementById('discoverList'),
    discoverAddBtn: document.getElementById('discoverAddBtn'),
    downloadsList: document.getElementById('downloadsList'),
    downloadsImportBtn: document.getElementById('downloadsImportBtn'),
    downloadsBadge: document.getElementById('downloadsBadge'),
    storageSummary: document.getElementById('storageSummary'),
    storagePercentLabel: document.getElementById('storagePercentLabel'),
    storageFill: document.getElementById('storageFill'),
    libraryList: document.getElementById('libraryList'),
    libraryImportBtn: document.getElementById('libraryImportBtn'),
    libSavedCount: document.getElementById('libSavedCount'),
    libOfflineCount: document.getElementById('libOfflineCount'),
    libHistoryCount: document.getElementById('libHistoryCount'),
    settingWifiOnly: document.getElementById('settingWifiOnly'),
    settingQuality: document.getElementById('settingQuality'),
    settingLossless: document.getElementById('settingLossless'),
    clearDownloadsBtn: document.getElementById('clearDownloadsBtn'),
    swStatusNote: document.getElementById('swStatusNote'),
    miniPlayer: document.getElementById('miniPlayer'),
    miniPlayerOpenBtn: document.getElementById('miniPlayerOpenBtn'),
    miniTitle: document.getElementById('miniTitle'),
    miniMeta: document.getElementById('miniMeta'),
    miniPlayPauseBtn: document.getElementById('miniPlayPauseBtn'),
    miniPlayIcon: document.getElementById('miniPlayIcon'),
    playerSheet: document.getElementById('playerSheet'),
    closePlayerBtn: document.getElementById('closePlayerBtn'),
    playerContextLabel: document.getElementById('playerContextLabel'),
    playerQualityBadge: document.getElementById('playerQualityBadge'),
    playerCategoryTag: document.getElementById('playerCategoryTag'),
    playerSourceTag: document.getElementById('playerSourceTag'),
    playerTitle: document.getElementById('playerTitle'),
    playerSubtitle: document.getElementById('playerSubtitle'),
    playerVideo: document.getElementById('playerVideo'),
    playerAudio: document.getElementById('playerAudio'),
    visualizerCanvas: document.getElementById('visualizerCanvas'),
    playerScrubber: document.getElementById('playerScrubber'),
    currentTimeLabel: document.getElementById('currentTimeLabel'),
    totalTimeLabel: document.getElementById('totalTimeLabel'),
    skipBackBtn: document.getElementById('skipBackBtn'),
    skipForwardBtn: document.getElementById('skipForwardBtn'),
    mainPlayPauseBtn: document.getElementById('mainPlayPauseBtn'),
    mainPlayIcon: document.getElementById('mainPlayIcon'),
    muteBtn: document.getElementById('muteBtn'),
    volumeSlider: document.getElementById('volumeSlider'),
    speedBtn: document.getElementById('speedBtn'),
    playerSaveBtn: document.getElementById('playerSaveBtn'),
    playerSaveLabel: document.getElementById('playerSaveLabel'),
    playerDownloadBtn: document.getElementById('playerDownloadBtn'),
    playerDownloadLabel: document.getElementById('playerDownloadLabel'),
    importSheet: document.getElementById('importSheet'),
    closeImportBtn: document.getElementById('closeImportBtn'),
    localFileInput: document.getElementById('localFileInput'),
    fileDropZone: document.getElementById('fileDropZone'),
    addUrlForm: document.getElementById('addUrlForm'),
    urlTitleInput: document.getElementById('urlTitleInput'),
    urlSourceInput: document.getElementById('urlSourceInput'),
    urlCategorySelect: document.getElementById('urlCategorySelect'),
    profileSheet: document.getElementById('profileSheet'),
    closeProfileBtn: document.getElementById('closeProfileBtn'),
    profileAvatarPreview: document.getElementById('profileAvatarPreview'),
    profileConnectionText: document.getElementById('profileConnectionText'),
    profileForm: document.getElementById('profileForm'),
    profileNameInput: document.getElementById('profileNameInput'),
    profileInitialsInput: document.getElementById('profileInitialsInput'),
    toast: document.getElementById('toast'),
  };

  let toastTimeout = null;
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.toast.hidden = true;
    }, 2500);
  }

  function findItemById(id) {
    return allCatalog().find((item) => item.id === id) || null;
  }

  function formatTime(totalSeconds) {
    const sec = Math.max(0, Math.floor(totalSeconds || 0));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const rem = sec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(rem)}` : `${mins}:${pad(rem)}`;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[char]);
  }

  function getDownloadEntry(id) {
    return state.downloads.find((d) => d.id === id) || null;
  }

  async function startDownload(id) {
    const item = findItemById(id);
    if (!item || item.format === 'LIVE') {
      showToast('Live broadcasts cannot be downloaded');
      return;
    }

    const existing = getDownloadEntry(id);
    if (existing?.status === 'completed') {
      showToast(`"${item.title}" is already in Offline Vault`);
      return;
    }
    if (existing?.status === 'downloading') {
      showToast(`Downloading "${item.title}" (${existing.progress}%)`);
      return;
    }

    if (state.settings.wifiOnly && !navigator.onLine && item.mediaUrl) {
      showToast('Offline right now — remote stream queued');
    }

    const entry = { id, status: 'downloading', progress: 10, sizeBytes: 0 };
    state.downloads.unshift(entry);
    saveState();
    renderAll();
    showToast(`Saving "${item.title}" to Offline Vault...`);

    try {
      const record = await Vault.downloadWithProgress(item, (pct) => {
        const target = getDownloadEntry(id);
        if (!target) return;
        target.progress = pct;
        saveState();
        renderDownloads();
        renderHomeFeatured();
        updatePlayerDownloadButton();
      });

      const target = getDownloadEntry(id);
      if (target) {
        target.status = 'completed';
        target.progress = 100;
        target.sizeBytes = record?.sizeBytes || 0;
        saveState();
        renderAll();
        updatePlayerDownloadButton();
        showToast(`Saved "${item.title}" (${formatBytes(target.sizeBytes)})`);
      }
    } catch {
      state.downloads = state.downloads.filter((d) => d.id !== id);
      saveState();
      renderAll();
      showToast('Download failed');
    }
  }

  async function removeDownload(id) {
    try {
      const item = findItemById(id);
      await Vault.deleteBlob(id);
      state.downloads = state.downloads.filter((d) => d.id !== id);
      if (item?.isLocal) {
        await Vault.deleteCustomItem(id);
        customItems = customItems.filter((customItem) => customItem.id !== id);
        state.favorites = state.favorites.filter((favoriteId) => favoriteId !== id);
        state.history = state.history.filter((historyId) => historyId !== id);
      }
      saveState();
      renderAll();
      updatePlayerDownloadButton();
      showToast(item?.isLocal ? 'Imported media removed' : 'Removed from Offline Vault');
    } catch {
      showToast('Could not remove this item from the Offline Vault');
    }
  }

  async function exportDownload(id) {
    const record = await Vault.getBlobRecord(id);
    if (!record || !record.blob) {
      showToast('No offline file cached for this item');
      return;
    }
    const url = URL.createObjectURL(record.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = record.filename || `${id}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${a.download}`);
  }

  function toggleFavorite(id) {
    if (state.favorites.includes(id)) {
      state.favorites = state.favorites.filter((fid) => fid !== id);
      showToast('Removed from Library');
    } else {
      state.favorites.unshift(id);
      showToast('Saved to Library');
    }
    saveState();
    renderLibrary();
    updatePlayerSaveButton();
  }

  // Import Local Files -> IndexedDB
  async function handleLocalFiles(fileList) {
    const files = Array.from(fileList || []).filter(
      (f) => f.type.startsWith('video/') || f.type.startsWith('audio/')
    );
    if (files.length === 0) {
      showToast('Please select a video or audio file');
      return;
    }

    for (const file of files) {
      const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const isVideo = file.type.startsWith('video/');
      const ext = (file.name.split('.').pop() || (isVideo ? 'MP4' : 'MP3')).toUpperCase();
      const title = file.name.replace(/\.[^/.]+$/, '');

      const item = {
        id,
        title,
        category: isVideo ? 'Movies' : 'Music',
        format: ext.slice(0, 5),
        views: 'Local File',
        durationLabel: formatBytes(file.size),
        durationSec: 0,
        sizeMb: Math.max(1, Math.round(file.size / (1024 * 1024))),
        creator: 'Imported Media',
        variant: isVideo ? '' : 'variant-alt',
        isLocal: true,
      };

      await Vault.saveBlob(id, file, { mimeType: file.type, filename: file.name });
      await Vault.saveCustomItem(item);
      customItems.unshift(item);

      state.downloads.unshift({
        id,
        status: 'completed',
        progress: 100,
        sizeBytes: file.size,
      });
      if (!state.favorites.includes(id)) state.favorites.unshift(id);
    }

    saveState();
    renderAll();
    el.importSheet.hidden = true;
    showToast(`Imported ${files.length} file${files.length === 1 ? '' : 's'} into Offline Vault`);
    if (customItems[0]) openPlayer(customItems[0].id);
  }

  // Navigation
  function switchTab(tabName) {
    state.activeTab = tabName;
    saveState();

    document.querySelectorAll('.tab-view').forEach((view) => {
      const isMatch = view.dataset.view === tabName;
      view.hidden = !isMatch;
      view.classList.toggle('active', isMatch);
    });

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    el.mainScroll.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderProfileBadge() {
    const initials = (state.profile.initials || 'VM').toUpperCase().slice(0, 2);
    el.avatarInitials.textContent = initials;
    el.profileAvatarPreview.textContent = initials;
    el.profileNameInput.value = state.profile.name || 'Vibemate Member';
    el.profileInitialsInput.value = initials;
  }

  function updateNetworkIndicator() {
    const online = navigator.onLine;
    el.networkStatusPill.textContent = online ? 'Online' : 'Offline';
    el.networkStatusPill.classList.toggle('offline', !online);
    el.profileConnectionText.textContent = online
      ? 'Online · Offline Vault synced'
      : 'Offline mode · Playing from IndexedDB Vault';
  }

  function renderHomeFeatured() {
    const feat =
      DATA.featuredByCategory[state.activeCategory] || DATA.featuredByCategory['For you'];
    el.featuredCard.dataset.id = feat.id;
    el.featuredBadge.textContent = feat.badge;
    el.featuredTitle.textContent = feat.title;
    el.featuredMeta.textContent = feat.subtitle;

    const dl = getDownloadEntry(feat.id);
    const labelEl = el.featuredDownloadBtn.querySelector('.dl-label');
    if (dl?.status === 'completed') {
      el.featuredDownloadBtn.classList.add('saved');
      labelEl.textContent = 'Saved ✓';
    } else if (dl?.status === 'downloading') {
      el.featuredDownloadBtn.classList.remove('saved');
      labelEl.textContent = `${dl.progress}%`;
    } else {
      el.featuredDownloadBtn.classList.remove('saved');
      labelEl.textContent = 'Download';
    }
  }

  function renderHomeTrending() {
    const q = state.searchQuery.trim().toLowerCase();
    let items = [...customItems, ...DATA.mediaItems];

    if (q) {
      items = allCatalog().filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.creator.toLowerCase().includes(q) ||
          item.format.toLowerCase().includes(q)
      );
      el.searchBanner.hidden = false;
      el.searchBannerText.textContent = `${items.length} result${items.length === 1 ? '' : 's'} for "${state.searchQuery}"`;
    } else {
      el.searchBanner.hidden = true;
      if (state.activeCategory !== 'For you') {
        items = items.filter((item) => item.category === state.activeCategory);
      }
      if (!state.showAllTrending && items.length > 2) {
        items = items.slice(0, 2);
      }
    }

    el.viewMoreTrendingBtn.textContent = state.showAllTrending ? 'Show less' : 'View more';

    if (items.length === 0) {
      el.trendingGrid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">No matching videos or audio mixes found. Try importing your own file with <strong>+</strong>.</div>`;
      return;
    }

    el.trendingGrid.innerHTML = items
      .map(
        (item) => `
      <button class="media-card" data-play-id="${escapeHtml(item.id)}" type="button">
        <div class="media-thumb ${escapeHtml(item.variant || '')}">
          <span class="media-format-badge">${escapeHtml(item.format)}</span>
          <span class="thumb-play-btn" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M8.5 6.8v10.4L17.5 12 8.5 6.8z" />
            </svg>
          </span>
        </div>
        <div class="media-title">${escapeHtml(item.title)}</div>
        <div class="media-meta">${escapeHtml(item.views)} · ${escapeHtml(item.durationLabel)}</div>
      </button>
    `
      )
      .join('');
  }

  function renderDiscover() {
    el.liveChannelsList.innerHTML = DATA.liveChannels
      .map(
        (ch) => `
      <div class="row-card">
        <div class="row-thumb">LIVE</div>
        <div class="row-info">
          <strong>${escapeHtml(ch.title)}</strong>
          <span>${escapeHtml(ch.creator)} · ${escapeHtml(ch.views)}</span>
        </div>
        <div class="row-actions">
          <button class="icon-chip-btn" data-play-id="${escapeHtml(ch.id)}" type="button" aria-label="Play ${escapeHtml(ch.title)}">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 6.8v10.4L17.5 12 8.5 6.8z" /></svg>
          </button>
        </div>
      </div>
    `
      )
      .join('');

    const releases = allCatalog().filter((i) => i.format !== 'LIVE');
    el.discoverList.innerHTML = releases
      .map((item) => {
        const dl = getDownloadEntry(item.id);
        const dlText = dl?.status === 'completed' ? '✓' : '↓';
        return `
      <div class="row-card">
          <div class="row-thumb">${escapeHtml(item.format)}</div>
        <div class="row-info">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.creator)} · ${escapeHtml(item.durationLabel)}</span>
        </div>
        <div class="row-actions">
          <button class="icon-chip-btn" data-dl-id="${escapeHtml(item.id)}" type="button" aria-label="Download ${escapeHtml(item.title)}">
            <span style="font-size:12px;font-weight:700">${dlText}</span>
          </button>
          <button class="icon-chip-btn" data-play-id="${escapeHtml(item.id)}" type="button" aria-label="Play ${escapeHtml(item.title)}">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 6.8v10.4L17.5 12 8.5 6.8z" /></svg>
          </button>
        </div>
      </div>
    `;
      })
      .join('');
  }

  async function renderDownloads() {
    const entries = state.downloads
      .map((d) => ({ ...d, item: findItemById(d.id) }))
      .filter((d) => d.item);

    const totalBytes = entries.reduce((sum, e) => sum + (e.sizeBytes || 0), 0);
    el.storageSummary.textContent = `${entries.length} item${entries.length === 1 ? '' : 's'} · ${formatBytes(totalBytes)} in IndexedDB`;

    let quotaPct = entries.length > 0 ? 4 : 0;
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        if (est.quota) {
          quotaPct = Math.min(100, Math.round(((totalBytes || 0) / est.quota) * 10000) / 100);
        }
        el.storagePercentLabel.textContent = `${formatBytes(totalBytes)} / ${formatBytes(est.quota)}`;
      } catch {
        el.storagePercentLabel.textContent = formatBytes(totalBytes);
      }
    } else {
      el.storagePercentLabel.textContent = formatBytes(totalBytes);
    }
    el.storageFill.style.width = `${Math.max(quotaPct, entries.length > 0 ? 5 : 0)}%`;

    if (entries.length === 0) {
      el.downloadsList.innerHTML = `<div class="empty-state">Offline Vault is empty. Tap <strong>Download</strong> on any item or import your own video/audio file.</div>`;
      return;
    }

    el.downloadsList.innerHTML = entries
      .map(
        ({ item, status, progress, sizeBytes }) => `
      <div class="row-card">
        <div class="row-thumb">${escapeHtml(item.format)}</div>
        <div class="row-info">
            <strong>${escapeHtml(item.title)}</strong>
          <span>${status === 'completed' ? `${formatBytes(sizeBytes)} · Ready offline` : `Saving · ${progress}%`}</span>
          ${
            status === 'downloading'
              ? `<div class="progress-inline"><div style="width:${progress}%"></div></div>`
              : ''
          }
        </div>
        <div class="row-actions">
          ${
            status === 'completed'
              ? `<button class="icon-chip-btn" data-export-dl="${escapeHtml(item.id)}" type="button" title="Save file to device" aria-label="Export ${escapeHtml(item.title)}">⤓</button>`
              : ''
          }
          <button class="icon-chip-btn" data-play-id="${escapeHtml(item.id)}" type="button" aria-label="Play ${escapeHtml(item.title)}">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 6.8v10.4L17.5 12 8.5 6.8z" /></svg>
          </button>
          <button class="icon-chip-btn" data-remove-dl="${escapeHtml(item.id)}" type="button" aria-label="Delete ${escapeHtml(item.title)}">
            ×
          </button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function updateDownloadsBadge() {
    const count = state.downloads.length;
    el.downloadsBadge.hidden = count === 0;
    el.downloadsBadge.textContent = String(count);
  }

  function renderLibrary() {
    const favItems = state.favorites.map(findItemById).filter(Boolean);
    const offlineCount = state.downloads.filter((d) => d.status === 'completed').length;

    el.libSavedCount.textContent = String(favItems.length);
    el.libOfflineCount.textContent = String(offlineCount);
    el.libHistoryCount.textContent = String(state.history.length);

    if (favItems.length === 0) {
      el.libraryList.innerHTML = `<div class="empty-state">Your Library is empty. Tap <strong>Save</strong> inside the player or import local files.</div>`;
      return;
    }

    el.libraryList.innerHTML = favItems
      .map(
        (item) => `
      <div class="row-card">
        <div class="row-thumb">${escapeHtml(item.format)}</div>
        <div class="row-info">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.creator)} · ${escapeHtml(item.durationLabel)}</span>
        </div>
        <div class="row-actions">
          <button class="icon-chip-btn" data-play-id="${escapeHtml(item.id)}" type="button" aria-label="Play ${escapeHtml(item.title)}">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 6.8v10.4L17.5 12 8.5 6.8z" /></svg>
          </button>
          <button class="icon-chip-btn" data-fav-id="${escapeHtml(item.id)}" type="button" aria-label="Unsave ${escapeHtml(item.title)}">
            ♥
          </button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function renderSettings() {
    el.settingWifiOnly.checked = state.settings.wifiOnly;
    el.settingQuality.value = state.settings.quality;
    el.settingLossless.checked = state.settings.lossless;
  }

  function renderAll() {
    renderProfileBadge();
    renderHomeFeatured();
    renderHomeTrending();
    renderDiscover();
    renderDownloads();
    renderLibrary();
    renderSettings();
    updateDownloadsBadge();
  }

  // Player UI Sync
  const PLAY_SVG = '<path d="M8.5 6.5v11l9-5.5-9-5.5z" />';
  const PAUSE_SVG = '<path d="M8 6h3v12H8V6zm5 0h3v12h-3V6z" />';

  function updatePlayIcons() {
    const svg = playerState.isPlaying ? PAUSE_SVG : PLAY_SVG;
    el.mainPlayIcon.innerHTML = svg;
    el.miniPlayIcon.innerHTML = svg;
    if (playerState.currentItem) {
      el.miniMeta.textContent = `${playerState.isPlaying ? 'Playing' : 'Paused'} · ${playerState.currentItem.format}`;
    }
  }

  function updatePlayerSaveButton() {
    if (!playerState.currentItem) return;
    const isSaved = state.favorites.includes(playerState.currentItem.id);
    el.playerSaveBtn.classList.toggle('active-heart', isSaved);
    el.playerSaveLabel.textContent = isSaved ? 'Saved' : 'Save';
  }

  function updatePlayerDownloadButton() {
    if (!playerState.currentItem) return;
    const dl = getDownloadEntry(playerState.currentItem.id);
    if (playerState.currentItem.format === 'LIVE') {
      el.playerDownloadLabel.textContent = 'Live Stream';
      return;
    }
    if (dl?.status === 'completed') {
      el.playerDownloadLabel.textContent = 'Offline Ready';
    } else if (dl?.status === 'downloading') {
      el.playerDownloadLabel.textContent = `${dl.progress}%`;
    } else {
      el.playerDownloadLabel.textContent = 'Download';
    }
  }

  Engine.setCallbacks({
    onTimeUpdate: (curr, dur) => {
      playerState.currentSec = curr;
      if (dur && Number.isFinite(dur)) {
        playerState.durationSec = dur;
        el.totalTimeLabel.textContent = formatTime(dur);
        el.playerScrubber.value = String(Math.round((curr / dur) * 1000));
      }
      el.currentTimeLabel.textContent = formatTime(curr);
    },
    onStateChange: (playing) => {
      playerState.isPlaying = playing;
      updatePlayIcons();
    },
    onSourceReady: ({ sourceOrigin }) => {
      el.playerSourceTag.textContent = sourceOrigin;
    },
    onError: () => {
      playerState.isPlaying = false;
      updatePlayIcons();
      showToast('This media could not be played. Check the file or stream URL.');
    },
  });

  async function openPlayer(id) {
    const item = findItemById(id);
    if (!item) return;

    playerState.currentItem = item;
    playerState.durationSec = item.durationSec || 24;
    playerState.currentSec = 0;

    if (!state.history.includes(id)) {
      state.history.unshift(id);
      saveState();
      renderLibrary();
    }

    el.playerContextLabel.textContent = item.format === 'LIVE' ? 'LIVE BROADCAST' : 'NOW PLAYING';
    el.playerQualityBadge.textContent = item.format;
    el.playerCategoryTag.textContent = item.category.toUpperCase();
    el.playerTitle.textContent = item.title;
    el.playerSubtitle.textContent = `${item.creator} · ${item.views}`;
    el.playerScrubber.value = '0';
    el.currentTimeLabel.textContent = '0:00';
    el.totalTimeLabel.textContent = formatTime(playerState.durationSec);

    el.miniTitle.textContent = item.title;
    el.miniPlayer.hidden = false;
    el.playerSheet.hidden = false;
    el.mainScroll.style.visibility = 'hidden';

    updatePlayIcons();
    updatePlayerSaveButton();
    updatePlayerDownloadButton();

    try {
      await Engine.loadAndPlay(item, {
        videoEl: el.playerVideo,
        audioEl: el.playerAudio,
        canvasEl: el.visualizerCanvas,
        volume: playerState.isMuted ? 0 : playerState.volume,
        rate: playerState.rate,
      });
    } catch {
      showToast('Unable to load this media. Your Offline Vault may be unavailable.');
    }
  }

  // Event Bindings
  el.toggleFrameBtn.addEventListener('click', () => {
    const isFrame = document.body.classList.toggle('frame-mode');
    el.toggleFrameBtn.textContent = isFrame ? 'Full Width' : 'Phone View';
  });

  const openImportModal = () => {
    el.importSheet.hidden = false;
  };
  el.openImportBtn.addEventListener('click', openImportModal);
  el.desktopImportBtn.addEventListener('click', openImportModal);
  el.discoverAddBtn.addEventListener('click', openImportModal);
  el.downloadsImportBtn.addEventListener('click', openImportModal);
  el.libraryImportBtn.addEventListener('click', openImportModal);
  el.closeImportBtn.addEventListener('click', () => {
    el.importSheet.hidden = true;
  });

  el.localFileInput.addEventListener('change', () => {
    handleLocalFiles(el.localFileInput.files);
    el.localFileInput.value = '';
  });

  el.fileDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  el.fileDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    handleLocalFiles(e.dataTransfer?.files);
  });

  el.addUrlForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = el.urlTitleInput.value.trim();
    const mediaUrl = el.urlSourceInput.value.trim();
    const category = el.urlCategorySelect.value;
    if (!title || !mediaUrl) return;
    let parsedUrl;
    try {
      parsedUrl = new URL(mediaUrl);
    } catch {
      showToast('Enter a valid media URL');
      return;
    }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      showToast('Media URLs must use HTTP or HTTPS');
      return;
    }

    const isAudio = /\.(mp3|wav|ogg|m4a|flac)(\?|$)/i.test(mediaUrl) || category === 'Music';
    const id = `url-${Date.now()}`;
    const item = {
      id,
      title,
      category,
      format: isAudio ? 'AUDIO' : 'HD',
      views: 'Custom Stream',
      durationLabel: 'Stream',
      durationSec: 120,
      sizeMb: 25,
      creator: 'Saved URL',
      mediaUrl,
      mediaKind: isAudio ? 'audio' : 'video',
      variant: isAudio ? 'variant-alt' : '',
    };

    await Vault.saveCustomItem(item);
    customItems.unshift(item);
    if (!state.favorites.includes(id)) state.favorites.unshift(id);
    saveState();
    renderAll();

    el.urlTitleInput.value = '';
    el.urlSourceInput.value = '';
    el.importSheet.hidden = true;
    showToast(`Added "${title}" to Vibemate`);
    openPlayer(id);
  });

  el.brandHomeBtn.addEventListener('click', () => switchTab('home'));
  el.profileBtn.addEventListener('click', () => {
    updateNetworkIndicator();
    el.profileSheet.hidden = false;
  });
  el.closeProfileBtn.addEventListener('click', () => {
    el.profileSheet.hidden = true;
  });
  el.profileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.profile.name = el.profileNameInput.value.trim() || 'Vibemate Member';
    state.profile.initials = (el.profileInitialsInput.value.trim() || 'VM').toUpperCase().slice(0, 2);
    saveState();
    renderProfileBadge();
    el.profileSheet.hidden = true;
    showToast('Profile updated');
  });

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  el.categoryRow.addEventListener('click', (e) => {
    const pill = e.target.closest('.cat-pill');
    if (!pill) return;
    state.activeCategory = pill.dataset.category;
    saveState();
    document.querySelectorAll('.cat-pill').forEach((p) => {
      const active = p === pill;
      p.classList.toggle('active', active);
      p.setAttribute('aria-selected', String(active));
    });
    renderHomeFeatured();
    renderHomeTrending();
  });

  el.searchInput.addEventListener('input', () => {
    state.searchQuery = el.searchInput.value;
    saveState();
    el.searchClearBtn.hidden = !state.searchQuery;
    renderHomeTrending();
  });

  el.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.searchQuery = el.searchInput.value;
    renderHomeTrending();
    if (state.searchQuery.trim()) {
      el.trendingGrid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  el.searchClearBtn.addEventListener('click', () => {
    el.searchInput.value = '';
    state.searchQuery = '';
    saveState();
    el.searchClearBtn.hidden = true;
    renderHomeTrending();
  });

  el.resetSearchLink.addEventListener('click', () => {
    el.searchInput.value = '';
    state.searchQuery = '';
    saveState();
    el.searchClearBtn.hidden = true;
    renderHomeTrending();
  });

  el.featuredPlayArea.addEventListener('click', () => {
    openPlayer(el.featuredCard.dataset.id);
  });

  el.featuredCard.addEventListener('click', (e) => {
    if (e.target.closest('#featuredDownloadBtn') || e.target.closest('#featuredPlayArea')) return;
    openPlayer(el.featuredCard.dataset.id);
  });

  el.featuredDownloadBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startDownload(el.featuredCard.dataset.id);
  });

  el.seeAllFeaturedBtn.addEventListener('click', () => switchTab('discover'));

  el.viewMoreTrendingBtn.addEventListener('click', () => {
    state.showAllTrending = !state.showAllTrending;
    renderHomeTrending();
  });

  document.querySelectorAll('.quick-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      const target = tile.dataset.quick;
      if (target === 'downloads') switchTab('downloads');
      if (target === 'library') switchTab('library');
      if (target === 'livetv') switchTab('discover');
      if (target === 'audio') {
        const musicPill = document.querySelector('.cat-pill[data-category="Music"]');
        if (musicPill) musicPill.click();
        showToast('Showing Audio & Music mixes');
      }
    });
  });

  document.addEventListener('click', (e) => {
    const playTarget = e.target.closest('[data-play-id]');
    if (playTarget) {
      openPlayer(playTarget.dataset.playId);
      return;
    }
    const dlTarget = e.target.closest('[data-dl-id]');
    if (dlTarget) {
      startDownload(dlTarget.dataset.dlId);
      return;
    }
    const exportTarget = e.target.closest('[data-export-dl]');
    if (exportTarget) {
      exportDownload(exportTarget.dataset.exportDl);
      return;
    }
    const removeDl = e.target.closest('[data-remove-dl]');
    if (removeDl) {
      removeDownload(removeDl.dataset.removeDl);
      return;
    }
    const favTarget = e.target.closest('[data-fav-id]');
    if (favTarget) {
      toggleFavorite(favTarget.dataset.favId);
    }
  });

  el.closePlayerBtn.addEventListener('click', () => {
    el.playerSheet.hidden = true;
    el.mainScroll.style.visibility = '';
  });

  el.miniPlayerOpenBtn.addEventListener('click', () => {
    if (playerState.currentItem) {
      el.playerSheet.hidden = false;
      el.mainScroll.style.visibility = 'hidden';
    }
  });

  el.miniPlayPauseBtn.addEventListener('click', () => Engine.togglePlay());
  el.mainPlayPauseBtn.addEventListener('click', () => Engine.togglePlay());
  el.skipBackBtn.addEventListener('click', () => Engine.skipBy(-10));
  el.skipForwardBtn.addEventListener('click', () => Engine.skipBy(10));

  el.playerScrubber.addEventListener('input', () => {
    const snap = Engine.getSnapshot();
    const dur = snap.duration || playerState.durationSec;
    const pct = Number(el.playerScrubber.value) / 1000;
    Engine.seekTo(dur * pct);
  });

  el.volumeSlider.addEventListener('input', () => {
    playerState.volume = Number(el.volumeSlider.value) / 100;
    playerState.isMuted = playerState.volume === 0;
    el.muteBtn.textContent = playerState.isMuted ? '🔇' : '🔊';
    Engine.setMuted(playerState.isMuted);
    Engine.setVolume(playerState.volume);
  });

  el.muteBtn.addEventListener('click', () => {
    playerState.isMuted = !playerState.isMuted;
    el.muteBtn.textContent = playerState.isMuted ? '🔇' : '🔊';
    Engine.setMuted(playerState.isMuted);
  });

  el.speedBtn.addEventListener('click', () => {
    const idx = SPEEDS.indexOf(playerState.rate);
    playerState.rate = SPEEDS[(idx + 1) % SPEEDS.length];
    el.speedBtn.textContent = `${playerState.rate}x`;
    Engine.setPlaybackRate(playerState.rate);
  });

  el.playerSaveBtn.addEventListener('click', () => {
    if (playerState.currentItem) toggleFavorite(playerState.currentItem.id);
  });

  el.playerDownloadBtn.addEventListener('click', () => {
    if (playerState.currentItem) startDownload(playerState.currentItem.id);
  });

  el.settingWifiOnly.addEventListener('change', () => {
    state.settings.wifiOnly = el.settingWifiOnly.checked;
    saveState();
    showToast(state.settings.wifiOnly ? 'Wi-Fi only downloads enabled' : 'Cellular downloads allowed');
  });

  el.settingQuality.addEventListener('change', () => {
    state.settings.quality = el.settingQuality.value;
    saveState();
    showToast(`Default quality set to ${state.settings.quality}`);
  });

  el.settingLossless.addEventListener('change', () => {
    state.settings.lossless = el.settingLossless.checked;
    saveState();
  });

  el.clearDownloadsBtn.addEventListener('click', async () => {
    try {
      await Vault.clearAllBlobs();
      const localItems = customItems.filter((item) => item.isLocal);
      await Promise.all(localItems.map((item) => Vault.deleteCustomItem(item.id)));
      const localIds = new Set(localItems.map((item) => item.id));
      customItems = customItems.filter((item) => !item.isLocal);
      state.downloads = [];
      state.favorites = state.favorites.filter((id) => !localIds.has(id));
      state.history = state.history.filter((id) => !localIds.has(id));
      saveState();
      renderAll();
      updatePlayerDownloadButton();
      showToast('Offline Vault cleared');
    } catch {
      showToast('Could not clear the Offline Vault');
    }
  });

  window.addEventListener('online', updateNetworkIndicator);
  window.addEventListener('offline', updateNetworkIndicator);

  // Register Service Worker for true offline shell caching
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => {
        el.swStatusNote.textContent = 'Vibemate v2.0 · Offline Service Worker & IndexedDB active';
      })
      .catch(() => {});
  }

  async function init() {
    try {
      customItems = await Vault.listCustomItems();
      const blobs = await Vault.listBlobsMeta();
      // IndexedDB is the source of truth; discard interrupted or stale download state.
      state.downloads = blobs.map((blob) => ({
        id: blob.id,
        status: 'completed',
        progress: 100,
        sizeBytes: blob.sizeBytes || 0,
      }));
      saveState();
    } catch {
      customItems = [];
    }

    updateNetworkIndicator();
    el.searchInput.value = state.searchQuery;
    el.searchClearBtn.hidden = !state.searchQuery;
    document.querySelectorAll('.cat-pill').forEach((pill) => {
      const active = pill.dataset.category === state.activeCategory;
      pill.classList.toggle('active', active);
      pill.setAttribute('aria-selected', String(active));
    });
    switchTab(state.activeTab || 'home');
    renderAll();
  }

  init();
})();
