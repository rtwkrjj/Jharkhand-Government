/**
 * Jharkhand Integrated Government Online Directory - Frontend Integration Layer
 * Connects index.html with the Node.js / Express / MongoDB Backend REST API
 */

(function () {
  'use strict';

  // API Base Configuration
  const API_BASE = window.location.origin.includes('localhost') || window.location.origin.includes('127.0.0.1')
    ? `${window.location.origin}/api/v1`
    : '/api/v1';

  // State
  let currentUser = null;
  let authToken = localStorage.getItem('jharkhand_gov_token') || null;
  let activeCategory = 'All';
  let activeDistrict = 'All';
  let searchDebounceTimer = null;
  let allCategories = [];

  // DOM Elements
  const searchInput = document.getElementById('site-search');
  const searchForm = document.querySelector('.search-field');
  const districtSelect = document.querySelector('.state-select');
  const catListLinks = document.querySelectorAll('.cat-list a');
  const statCategories = document.querySelector('.stat:nth-child(1) .n');
  const statDistricts = document.querySelector('.stat:nth-child(2) .n');
  const statLastUpdated = document.querySelector('.stat:nth-child(3) .n');

  // --- Initializer ---
  document.addEventListener('DOMContentLoaded', async () => {
    injectModalsAndControls();
    setupEventListeners();
    await checkAuthStatus();
    await loadDirectoryStats();
    await loadInitialData();
  });

  // --- Toast Notification System ---
  function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-width: 380px;
      `;
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const bgColors = {
      success: '#1B4D3E',
      error: '#8B1E1E',
      info: '#1B2A4A',
      warning: '#B45309'
    };

    toast.style.cssText = `
      background: ${bgColors[type] || bgColors.info};
      color: #FFFFFF;
      padding: 12px 18px;
      border-radius: 4px;
      font-size: 13.5px;
      font-family: 'IBM Plex Sans', sans-serif;
      box-shadow: 0 8px 24px rgba(0,0,0,0.25);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      animation: slideIn 0.3s ease forwards;
    `;

    toast.innerHTML = `
      <span>${escapeHTML(message)}</span>
      <button style="background:none;border:none;color:#fff;cursor:pointer;font-size:16px;line-height:1;" aria-label="Close">&times;</button>
    `;

    toast.querySelector('button').addEventListener('click', () => toast.remove());
    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
      }
    }, 4500);
  }

  // --- Auth Management ---
  async function checkAuthStatus() {
    if (!authToken) {
      updateAuthUI(null);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      const data = await res.json();
      if (data.success && data.user) {
        currentUser = data.user;
        updateAuthUI(currentUser);
      } else {
        logout();
      }
    } catch (e) {
      console.warn('Auth check skipped (offline or network error)');
      updateAuthUI(null);
    }
  }

  function logout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('jharkhand_gov_token');
    updateAuthUI(null);
    showToast('You have been logged out.', 'info');
    loadInitialData();
  }

  function updateAuthUI(user) {
    const authContainer = document.getElementById('portal-auth-strip');
    if (!authContainer) return;

    if (user) {
      authContainer.innerHTML = `
        <span style="color:#A7F3D0; font-weight:600;">● Logged in as: ${escapeHTML(user.name)} (${escapeHTML(user.role.toUpperCase())})</span>
        ${user.role === 'admin' || user.role === 'officer' ? '<button id="btn-add-entry-top" class="admin-top-btn">+ Add Entry</button>' : ''}
        <button id="btn-logout" class="auth-strip-btn">Logout</button>
      `;
      document.getElementById('btn-logout').addEventListener('click', logout);
      if (document.getElementById('btn-add-entry-top')) {
        document.getElementById('btn-add-entry-top').addEventListener('click', () => openDirectoryModal());
      }
    } else {
      authContainer.innerHTML = `
        <a href="#login" id="btn-open-login" class="auth-strip-link">Officer / Admin Login</a>
        <span style="opacity:0.5;">|</span>
        <a href="#contribute" id="btn-open-contribute-strip" class="auth-strip-link">Contribute a Site</a>
      `;
      document.getElementById('btn-open-login').addEventListener('click', (e) => {
        e.preventDefault();
        openAuthModal('login');
      });
      document.getElementById('btn-open-contribute-strip').addEventListener('click', (e) => {
        e.preventDefault();
        openContributeModal();
      });
    }
  }

  // --- API Calls & Data Loaders ---
  async function loadCategories() {
    const catSelect = document.getElementById('category-select');
    try {
      const res = await fetch(`${API_BASE}/categories`);
      const result = await res.json();
      if (result.success && result.data) {
        allCategories = result.data;
        if (catSelect) {
          catSelect.innerHTML = '<option value="All">All Categories</option>';
          result.data.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.name;
            option.textContent = cat.name + (cat.count ? ` (${cat.count})` : '');
            catSelect.appendChild(option);
          });
          if (activeCategory !== 'All') {
            catSelect.value = activeCategory;
          }
        }
      }
    } catch (err) {
      console.warn('Failed to load dynamic categories:', err.message);
    }
  }

  async function loadDistricts() {
    const distSelect = document.getElementById('district-select') || document.querySelector('.state-select');
    try {
      const res = await fetch(`${API_BASE}/districts`);
      const result = await res.json();
      if (result.success && result.data) {
        if (distSelect) {
          distSelect.innerHTML = '<option value="All">All Districts</option>';
          result.data.forEach(dist => {
            const option = document.createElement('option');
            option.value = dist.name;
            option.textContent = dist.name;
            distSelect.appendChild(option);
          });
          if (activeDistrict !== 'All') {
            distSelect.value = activeDistrict;
          }
        }
      }
    } catch (err) {
      console.warn('Failed to load dynamic districts:', err.message);
    }
  }

  async function loadDirectoryStats() {
    try {
      const res = await fetch(`${API_BASE}/directory/stats/summary`);
      const result = await res.json();
      if (result.success && result.data) {
        if (statCategories) statCategories.textContent = result.data.categoriesCount || 10;
        if (statDistricts) statDistricts.textContent = result.data.districtsCount || 24;
        if (statLastUpdated) {
          const date = new Date(result.data.lastUpdated);
          statLastUpdated.textContent = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        }
      }
    } catch (e) {
      console.warn('Using default stat numbers:', e.message);
    }
  }

  async function loadInitialData() {
    await Promise.all([loadCategories(), loadDistricts()]);
    await fetchAndRenderDirectory({
      category: activeCategory !== 'All' ? activeCategory : undefined,
      district: activeDistrict !== 'All' ? activeDistrict : undefined
    });
  }

  async function fetchAndRenderDirectory(params = {}) {
    const mainCol = document.querySelector('.main-col');
    if (!mainCol) return;

    try {
      const query = new URLSearchParams();
      if (params.category && params.category !== 'All') query.append('category', params.category);
      if (params.district && params.district !== 'All') query.append('district', params.district);

      const res = await fetch(`${API_BASE}/directory?${query.toString()}`);
      const result = await res.json();

      if (result.success && result.data) {
        renderDirectorySections(result.data, params);
      }
    } catch (error) {
      console.error('Failed to fetch live directory items:', error);
    }
  }

  // --- DOM Rendering ---
  function renderDirectorySections(items, params) {
    const mainCol = document.querySelector('.main-col');
    if (!mainCol) return;

    // Group items by Category
    const grouped = {};
    items.forEach(item => {
      const cat = item.category || 'Others';
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(item);
    });

    const categoryOrder = [
      'State Portal',
      'Departments',
      'Commissions / Committees',
      'Statutory / Autonomous Bodies',
      'Directorates / Commissionerates',
      'Boards / Undertakings',
      'PSUs / JVs / Companies / Societies',
      'Academies / Institutions',
      'Districts',
      'Schemes / Programmes / Missions',
      'Others'
    ];

    let html = '';

    // Render State Portal Banner if present
    const statePortals = grouped['State Portal'] || [];
    if (statePortals.length > 0 && (params.category === undefined || params.category === 'State Portal' || params.category === 'All')) {
      const primary = statePortals[0];
      html += `
        <div class="state-portal" id="state-portal">
          <div>
            <span class="label">State Portal</span>
            <a class="org-link" href="${escapeHTML(primary.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(primary.title)}</a>
            <span style="display:block; font-size:12px; color:var(--text-muted); font-family:'IBM Plex Mono',monospace; margin-top:2px;">${escapeHTML(primary.domain || primary.url)}</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px;">
            <span class="verified"><span class="dot"></span> Verified gov entity</span>
            ${renderAdminActions(primary)}
          </div>
        </div>
      `;
    }

    // Render other categories
    categoryOrder.forEach(catName => {
      if (catName === 'State Portal') return;
      const catItems = grouped[catName] || [];

      if (params.category && params.category !== 'All' && params.category !== catName) {
        return;
      }

      if (catItems.length === 0 && params.category !== catName) {
        return;
      }

      const catSlug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      html += `
        <div class="directory-section" id="${catSlug}">
          <div class="section-head">
            <h2>${escapeHTML(catName)}</h2>
            <div style="display:flex; gap:12px; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-family:'IBM Plex Mono',monospace;">(${catItems.length} listed)</span>
              ${currentUser && (currentUser.role === 'admin' || currentUser.role === 'officer') 
                ? `<button class="btn-cat-add" data-category="${escapeHTML(catName)}" style="background:var(--navy); color:#fff; border:none; padding:3px 8px; font-size:11px; border-radius:2px; cursor:pointer;">+ Add to ${escapeHTML(catName)}</button>` 
                : ''}
            </div>
          </div>
          <ul class="entry-list">
            ${catItems.length === 0 
              ? `<li style="padding:16px 0; color:var(--text-muted); font-style:italic;">No official entries currently listed under this category for the selected filter.</li>` 
              : catItems.map((item, idx) => `
                <li class="entry" data-id="${item._id}">
                  <span class="entry-no">${String(idx + 1).padStart(2, '0')}</span>
                  <div class="entry-main">
                    <a class="org-link" href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(item.title)}</a>
                    <span class="org-url">${escapeHTML(item.domain || item.url)}</span>
                    ${item.description ? `<p style="margin:4px 0 0; font-size:13px; color:var(--text-muted); line-height:1.45;">${escapeHTML(item.description)}</p>` : ''}
                  </div>
                  <div style="display:flex; flex-direction:column; align-items:flex-end; gap:6px;">
                    <span class="verified"><span class="dot"></span> Verified</span>
                    ${renderAdminActions(item)}
                  </div>
                </li>
              `).join('')}
          </ul>
        </div>
      `;
    });

    if (items.length === 0) {
      html = `
        <div style="padding:48px 24px; text-align:center; background:var(--paper-soft); border:1px solid var(--line); border-radius:var(--radius);">
          <h3 style="font-family:'Fraunces',serif; margin:0 0 8px; color:var(--navy);">No Verified Websites Found</h3>
          <p style="color:var(--text-muted); font-size:14px; margin:0 0 16px;">No entries matched your search criteria or district filter.</p>
          <button id="btn-reset-filters" style="background:var(--navy); color:#fff; border:none; padding:8px 18px; border-radius:20px; font-weight:600; cursor:pointer;">Clear Filters</button>
        </div>
      `;
    }

    mainCol.innerHTML = html;

    // Attach Admin action listeners
    mainCol.querySelectorAll('.btn-edit-entry').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const item = items.find(i => i._id === id);
        if (item) openDirectoryModal(item);
      });
    });

    mainCol.querySelectorAll('.btn-delete-entry').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        confirmDeleteDirectoryItem(id);
      });
    });

    mainCol.querySelectorAll('.btn-cat-add').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const cat = e.currentTarget.getAttribute('data-category');
        openDirectoryModal({ category: cat });
      });
    });

    const resetBtn = document.getElementById('btn-reset-filters');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        activeCategory = 'All';
        activeDistrict = 'All';
        if (searchInput) searchInput.value = '';
        const catSelect = document.getElementById('category-select');
        if (catSelect) catSelect.value = 'All';
        const distSelect = document.getElementById('district-select') || document.querySelector('.state-select');
        if (distSelect) distSelect.value = 'All';
        const links = document.querySelectorAll('.cat-list a');
        links.forEach(l => l.classList.remove('active'));
        if (links[0]) links[0].classList.add('active');
        fetchAndRenderDirectory({ category: undefined, district: undefined });
      });
    }
  }

  function renderAdminActions(item) {
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'officer')) {
      return '';
    }
    return `
      <div style="display:flex; gap:6px; margin-top:2px;">
        <button class="btn-edit-entry" data-id="${item._id}" title="Edit Entry" style="background:none; border:1px solid var(--line-strong); padding:2px 6px; font-size:11px; cursor:pointer; border-radius:2px; color:var(--navy);">✎ Edit</button>
        ${currentUser.role === 'admin' ? `<button class="btn-delete-entry" data-id="${item._id}" title="Delete Entry" style="background:none; border:1px solid #DC2626; padding:2px 6px; font-size:11px; cursor:pointer; border-radius:2px; color:#DC2626;">🗑 Delete</button>` : ''}
      </div>
    `;
  }

  // --- Search & Filtering Event Handlers ---
  function setupEventListeners() {
    // Live Search with Debouncing
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        clearTimeout(searchDebounceTimer);
        const query = e.target.value.trim();

        searchDebounceTimer = setTimeout(async () => {
          if (query.length === 0) {
            loadInitialData();
          } else {
            await performLiveSearch(query);
          }
        }, 280);
      });
    }

    if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = searchInput ? searchInput.value.trim() : '';
        if (query) performLiveSearch(query);
      });
    }

    // Category Dropdown Filter
    const categorySelect = document.getElementById('category-select');
    if (categorySelect) {
      categorySelect.addEventListener('change', (e) => {
        activeCategory = e.target.value;
        const links = document.querySelectorAll('.cat-list a');
        links.forEach(l => {
          const catAttr = l.getAttribute('data-category') || l.textContent.trim();
          if (catAttr === activeCategory || (activeCategory === 'All' && (catAttr === 'All' || catAttr === 'All Categories'))) {
            l.classList.add('active');
          } else {
            l.classList.remove('active');
          }
        });
        showToast(`Filtered by Category: ${activeCategory}`, 'info');
        fetchAndRenderDirectory({
          category: activeCategory !== 'All' ? activeCategory : undefined,
          district: activeDistrict !== 'All' ? activeDistrict : undefined
        });
      });
    }

    // District Dropdown Filter
    const distSelect = document.getElementById('district-select') || document.querySelector('.state-select');
    if (distSelect) {
      distSelect.addEventListener('change', (e) => {
        activeDistrict = e.target.value;
        if (activeDistrict === 'All Districts') activeDistrict = 'All';
        showToast(`Filtered by District: ${activeDistrict}`, 'info');
        fetchAndRenderDirectory({
          category: activeCategory !== 'All' ? activeCategory : undefined,
          district: activeDistrict !== 'All' ? activeDistrict : undefined
        });
      });
    }

    // Category Sidebar Filter
    const sidebarCatLinks = document.querySelectorAll('.cat-list a');
    sidebarCatLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        sidebarCatLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');

        const catName = link.getAttribute('data-category') || link.textContent.trim();
        activeCategory = (catName === 'All' || catName === 'All Categories') ? 'All' : catName;
        const catSelect = document.getElementById('category-select');
        if (catSelect) catSelect.value = activeCategory;
        showToast(`Filtered by Category: ${activeCategory}`, 'info');
        fetchAndRenderDirectory({
          category: activeCategory !== 'All' ? activeCategory : undefined,
          district: activeDistrict !== 'All' ? activeDistrict : undefined
        });
      });
    });

    // Primary Nav "Contribute" Link
    const contributeNav = document.querySelector('nav.primary-nav a[href="#"], nav.primary-nav li:nth-child(4) a');
    if (contributeNav) {
      contributeNav.addEventListener('click', (e) => {
        e.preventDefault();
        openContributeModal();
      });
    }
  }

  async function performLiveSearch(q) {
    try {
      const res = await fetch(`${API_BASE}/directory/search?q=${encodeURIComponent(q)}&category=${activeCategory}&district=${activeDistrict}`);
      const result = await res.json();
      if (result.success) {
        renderDirectorySections(result.data, { search: q });
      }
    } catch (error) {
      console.error('Search failed:', error);
    }
  }

  // --- Modals UI Construction ---
  function injectModalsAndControls() {
    // 1. Inject Top Auth Strip in the gov-strip
    const govStripWrap = document.querySelector('.gov-strip .wrap');
    if (govStripWrap) {
      const authStrip = document.createElement('div');
      authStrip.id = 'portal-auth-strip';
      authStrip.style.cssText = `
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 12px;
      `;
      govStripWrap.appendChild(authStrip);
    }

    // Style helper for modal inputs and layout
    const modalStyle = document.createElement('style');
    modalStyle.textContent = `
      .portal-modal-overlay {
        position: fixed; inset: 0; background: rgba(15, 23, 42, 0.75);
        backdrop-filter: blur(4px); z-index: 9999; display: flex;
        align-items: center; justify-content: center; padding: 20px;
        opacity: 0; pointer-events: none; transition: all 0.25s ease;
      }
      .portal-modal-overlay.active { opacity: 1; pointer-events: auto; }
      .portal-modal-card {
        background: #FFFFFF; width: 100%; max-width: 540px; border-radius: 4px;
        box-shadow: 0 20px 40px -10px rgba(0,0,0,0.4); overflow: hidden;
        transform: translateY(20px); transition: all 0.25s ease; max-height: 90vh;
        display: flex; flex-direction: column;
      }
      .portal-modal-overlay.active .portal-modal-card { transform: translateY(0); }
      .portal-modal-header {
        background: var(--navy); color: #fff; padding: 16px 20px;
        display: flex; justify-content: space-between; align-items: center;
      }
      .portal-modal-header h3 { margin: 0; font-family: 'Fraunces', serif; font-size: 18px; }
      .portal-modal-body { padding: 22px; overflow-y: auto; }
      .portal-modal-footer {
        padding: 14px 22px; background: var(--paper-soft); border-top: 1px solid var(--line);
        display: flex; justify-content: flex-end; gap: 12px;
      }
      .portal-form-group { margin-bottom: 14px; }
      .portal-form-group label { display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 5px; color: var(--navy); }
      .portal-form-group input, .portal-form-group select, .portal-form-group textarea {
        width: 100%; border: 1.5px solid var(--line-strong); padding: 8px 10px; font-size: 13.5px;
        border-radius: 2px; font-family: inherit; box-sizing: border-box;
      }
      .portal-form-group input:focus, .portal-form-group select:focus, .portal-form-group textarea:focus {
        outline: 2px solid var(--navy); border-color: var(--navy);
      }
      .auth-strip-link { color: #E3E7EF; text-decoration: none; font-size: 12px; font-weight: 500; }
      .auth-strip-link:hover { text-decoration: underline; }
      .auth-strip-btn {
        background: none; border: 1px solid rgba(255,255,255,0.4); color: #E3E7EF;
        padding: 2px 8px; font-size: 11px; border-radius: 2px; cursor: pointer;
      }
      .admin-top-btn {
        background: #10B981; border: none; color: #fff; padding: 2px 8px;
        font-size: 11px; border-radius: 2px; cursor: pointer; font-weight: 600;
      }
    `;
    document.head.appendChild(modalStyle);

    // Modal Containers
    const modalsHolder = document.createElement('div');
    modalsHolder.id = 'portal-modals-holder';
    modalsHolder.innerHTML = `
      <!-- 1. Authentication Modal -->
      <div id="auth-modal" class="portal-modal-overlay">
        <div class="portal-modal-card">
          <div class="portal-modal-header">
            <h3 id="auth-modal-title">Official Portal Authentication</h3>
            <button type="button" class="btn-close-modal" style="background:none;border:none;color:#fff;font-size:20px;cursor:pointer;">&times;</button>
          </div>
          <div class="portal-modal-body">
            <div style="display:flex; border-bottom:1px solid var(--line); margin-bottom:16px;">
              <button id="tab-login" style="flex:1; padding:8px; border:none; background:none; font-weight:600; border-bottom:2px solid var(--navy); cursor:pointer;">Login</button>
              <button id="tab-register" style="flex:1; padding:8px; border:none; background:none; font-weight:500; color:var(--text-muted); cursor:pointer;">Register Citizen Account</button>
            </div>
            
            <!-- Login Form -->
            <form id="form-login">
              <div class="portal-form-group">
                <label for="login-email">Official / Citizen Email Address *</label>
                <input type="email" id="login-email" required placeholder="e.g. admin@jharkhand.gov.in">
              </div>
              <div class="portal-form-group">
                <label for="login-password">Password *</label>
                <input type="password" id="login-password" required placeholder="Enter password">
              </div>
              <div style="margin-top:16px;">
                <button type="submit" style="width:100%; background:var(--navy); color:#fff; padding:10px; border:none; font-weight:600; border-radius:2px; cursor:pointer;">Sign In to Directory Portal</button>
              </div>
              <div style="margin-top:14px; font-size:12px; color:var(--text-muted); background:var(--paper-soft); padding:8px; border-radius:2px;">
                <strong>Demo Credentials:</strong><br>
                Admin: <code>admin@jharkhand.gov.in</code> / <code>Admin@Jharkhand2026</code><br>
                Officer: <code>officer@jharkhand.gov.in</code> / <code>Officer@Jharkhand2026</code>
              </div>
            </form>

            <!-- Register Form -->
            <form id="form-register" style="display:none;">
              <div class="portal-form-group">
                <label for="reg-name">Full Name *</label>
                <input type="text" id="reg-name" required placeholder="Enter your full name">
              </div>
              <div class="portal-form-group">
                <label for="reg-email">Email Address *</label>
                <input type="email" id="reg-email" required placeholder="your.name@domain.com">
              </div>
              <div class="portal-form-group">
                <label for="reg-dept">Department / Organization (Optional)</label>
                <input type="text" id="reg-dept" placeholder="e.g. Department of Transport">
              </div>
              <div class="portal-form-group">
                <label for="reg-password">Create Password * (min 6 characters)</label>
                <input type="password" id="reg-password" required minlength="6" placeholder="Choose a secure password">
              </div>
              <div style="margin-top:16px;">
                <button type="submit" style="width:100%; background:var(--navy); color:#fff; padding:10px; border:none; font-weight:600; border-radius:2px; cursor:pointer;">Create Account</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- 2. Suggest a Site / Contribute Modal -->
      <div id="contribute-modal" class="portal-modal-overlay">
        <div class="portal-modal-card">
          <div class="portal-modal-header">
            <h3>Contribute / Suggest an Official Website</h3>
            <button type="button" class="btn-close-modal" style="background:none;border:none;color:#fff;font-size:20px;cursor:pointer;">&times;</button>
          </div>
          <form id="form-contribute">
            <div class="portal-modal-body">
              <p style="font-size:13px; color:var(--text-muted); margin-top:0;">Help maintain the directory by submitting verified official websites of Jharkhand departments, schemes, or boards.</p>
              <div class="portal-form-group">
                <label for="sub-title">Entity / Department Title *</label>
                <input type="text" id="sub-title" required placeholder="e.g. Jharkhand State Tourism Development Corporation">
              </div>
              <div class="portal-form-group">
                <label for="sub-url">Official Website URL *</label>
                <input type="url" id="sub-url" required placeholder="https://tourism.jharkhand.gov.in">
              </div>
              <div class="portal-form-group">
                <label for="sub-category">Category *</label>
                <select id="sub-category" required>
                  <option value="Departments">Departments</option>
                  <option value="Commissions / Committees">Commissions / Committees</option>
                  <option value="Statutory / Autonomous Bodies">Statutory / Autonomous Bodies</option>
                  <option value="Directorates / Commissionerates">Directorates / Commissionerates</option>
                  <option value="Boards / Undertakings">Boards / Undertakings</option>
                  <option value="PSUs / JVs / Companies / Societies">PSUs / JVs / Companies / Societies</option>
                  <option value="Academies / Institutions">Academies / Institutions</option>
                  <option value="Districts">Districts</option>
                  <option value="Schemes / Programmes / Missions">Schemes / Programmes / Missions</option>
                  <option value="Others">Others</option>
                </select>
              </div>
              <div class="portal-form-group">
                <label for="sub-district">District</label>
                <select id="sub-district">
                  <option value="All Jharkhand">All Jharkhand (State Level)</option>
                  <option value="Ranchi">Ranchi</option>
                  <option value="Bokaro">Bokaro</option>
                  <option value="Dhanbad">Dhanbad</option>
                  <option value="Deoghar">Deoghar</option>
                  <option value="East Singhbhum">East Singhbhum</option>
                  <option value="Hazaribagh">Hazaribagh</option>
                  <option value="Palamu">Palamu</option>
                  <option value="Dumka">Dumka</option>
                </select>
              </div>
              <div class="portal-form-group">
                <label for="sub-applicant-name">Your Full Name *</label>
                <input type="text" id="sub-applicant-name" required placeholder="Enter your name">
              </div>
              <div class="portal-form-group">
                <label for="sub-applicant-email">Your Official Email Address *</label>
                <input type="email" id="sub-applicant-email" required placeholder="your.email@jharkhand.gov.in">
              </div>
              <div class="portal-form-group">
                <label for="sub-justification">Brief Description / Justification</label>
                <textarea id="sub-justification" rows="2" placeholder="Brief note explaining the official mandate of this portal"></textarea>
              </div>
            </div>
            <div class="portal-modal-footer">
              <button type="button" class="btn-close-modal" style="background:#fff; border:1px solid var(--line-strong); padding:8px 16px; border-radius:2px; cursor:pointer;">Cancel</button>
              <button type="submit" style="background:var(--navy); color:#fff; border:none; padding:8px 18px; border-radius:2px; font-weight:600; cursor:pointer;">Submit for Verification</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 3. Directory Item CRUD Modal (Admin/Officer) -->
      <div id="directory-modal" class="portal-modal-overlay">
        <div class="portal-modal-card">
          <div class="portal-modal-header">
            <h3 id="directory-modal-title">Add Official Directory Entry</h3>
            <button type="button" class="btn-close-modal" style="background:none;border:none;color:#fff;font-size:20px;cursor:pointer;">&times;</button>
          </div>
          <form id="form-directory-crud">
            <input type="hidden" id="crud-item-id">
            <div class="portal-modal-body">
              <div class="portal-form-group">
                <label for="crud-title">Entity / Department Title *</label>
                <input type="text" id="crud-title" required placeholder="e.g. Department of Forest, Environment & Climate Change">
              </div>
              <div class="portal-form-group">
                <label for="crud-url">Official URL *</label>
                <input type="url" id="crud-url" required placeholder="https://forest.jharkhand.gov.in">
              </div>
              <div class="portal-form-group">
                <label for="crud-category">Category *</label>
                <select id="crud-category" required>
                  <option value="Departments">Departments</option>
                  <option value="State Portal">State Portal</option>
                  <option value="Commissions / Committees">Commissions / Committees</option>
                  <option value="Statutory / Autonomous Bodies">Statutory / Autonomous Bodies</option>
                  <option value="Directorates / Commissionerates">Directorates / Commissionerates</option>
                  <option value="Boards / Undertakings">Boards / Undertakings</option>
                  <option value="PSUs / JVs / Companies / Societies">PSUs / JVs / Companies / Societies</option>
                  <option value="Academies / Institutions">Academies / Institutions</option>
                  <option value="Districts">Districts</option>
                  <option value="Schemes / Programmes / Missions">Schemes / Programmes / Missions</option>
                  <option value="Others">Others</option>
                </select>
              </div>
              <div class="portal-form-group">
                <label for="crud-district">District</label>
                <select id="crud-district">
                  <option value="All Jharkhand">All Jharkhand</option>
                  <option value="Ranchi">Ranchi</option>
                  <option value="Bokaro">Bokaro</option>
                  <option value="Chatra">Chatra</option>
                  <option value="Deoghar">Deoghar</option>
                  <option value="Dhanbad">Dhanbad</option>
                  <option value="Dumka">Dumka</option>
                  <option value="East Singhbhum">East Singhbhum</option>
                  <option value="Garhwa">Garhwa</option>
                  <option value="Giridih">Giridih</option>
                  <option value="Godda">Godda</option>
                  <option value="Gumla">Gumla</option>
                  <option value="Hazaribagh">Hazaribagh</option>
                  <option value="Jamtara">Jamtara</option>
                  <option value="Khunti">Khunti</option>
                  <option value="Koderma">Koderma</option>
                  <option value="Latehar">Latehar</option>
                  <option value="Lohardaga">Lohardaga</option>
                  <option value="Pakur">Pakur</option>
                  <option value="Palamu">Palamu</option>
                  <option value="Ramgarh">Ramgarh</option>
                  <option value="Sahibganj">Sahibganj</option>
                  <option value="Saraikela Kharsawan">Saraikela Kharsawan</option>
                  <option value="Simdega">Simdega</option>
                  <option value="West Singhbhum">West Singhbhum</option>
                </select>
              </div>
              <div class="portal-form-group">
                <label for="crud-desc">Description</label>
                <textarea id="crud-desc" rows="2" placeholder="Brief mandate and online services provided"></textarea>
              </div>
              <div class="portal-form-group">
                <label for="crud-tags">Keywords / Tags (comma separated)</label>
                <input type="text" id="crud-tags" placeholder="e.g. forest, wildlife, climate, clearance">
              </div>
            </div>
            <div class="portal-modal-footer">
              <button type="button" class="btn-close-modal" style="background:#fff; border:1px solid var(--line-strong); padding:8px 16px; border-radius:2px; cursor:pointer;">Cancel</button>
              <button type="submit" id="btn-save-crud" style="background:var(--navy); color:#fff; border:none; padding:8px 18px; border-radius:2px; font-weight:600; cursor:pointer;">Save Entry</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(modalsHolder);

    // Modal Close buttons
    document.querySelectorAll('.btn-close-modal').forEach(btn => {
      btn.addEventListener('click', closeAllModals);
    });

    // Close on overlay backdrop click
    document.querySelectorAll('.portal-modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeAllModals();
      });
    });

    // Tab switcher in Auth Modal
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const formLogin = document.getElementById('form-login');
    const formRegister = document.getElementById('form-register');

    if (tabLogin && tabRegister) {
      tabLogin.addEventListener('click', () => {
        tabLogin.style.borderBottom = '2px solid var(--navy)';
        tabLogin.style.fontWeight = '600';
        tabLogin.style.color = 'inherit';
        tabRegister.style.borderBottom = 'none';
        tabRegister.style.fontWeight = '500';
        tabRegister.style.color = 'var(--text-muted)';
        formLogin.style.display = 'block';
        formRegister.style.display = 'none';
      });

      tabRegister.addEventListener('click', () => {
        tabRegister.style.borderBottom = '2px solid var(--navy)';
        tabRegister.style.fontWeight = '600';
        tabRegister.style.color = 'inherit';
        tabLogin.style.borderBottom = 'none';
        tabLogin.style.fontWeight = '500';
        tabLogin.style.color = 'var(--text-muted)';
        formRegister.style.display = 'block';
        formLogin.style.display = 'none';
      });
    }

    // Attach Form Submissions
    setupFormHandlers();
  }

  function setupFormHandlers() {
    // 1. Login Form Submit
    const formLogin = document.getElementById('form-login');
    if (formLogin) {
      formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        try {
          const res = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
          });
          const result = await res.json();

          if (result.success) {
            authToken = result.token;
            currentUser = result.user;
            localStorage.setItem('jharkhand_gov_token', authToken);
            updateAuthUI(currentUser);
            closeAllModals();
            showToast(`Welcome back, ${currentUser.name}! (${currentUser.role})`, 'success');
            loadInitialData();
          } else {
            showToast(result.message || 'Login failed', 'error');
          }
        } catch (err) {
          showToast('Login request failed. Ensure backend server is running.', 'error');
        }
      });
    }

    // 2. Register Form Submit
    const formRegister = document.getElementById('form-register');
    if (formRegister) {
      formRegister.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const department = document.getElementById('reg-dept').value.trim();
        const password = document.getElementById('reg-password').value;

        try {
          const res = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, department, password })
          });
          const result = await res.json();

          if (result.success) {
            authToken = result.token;
            currentUser = result.user;
            localStorage.setItem('jharkhand_gov_token', authToken);
            updateAuthUI(currentUser);
            closeAllModals();
            showToast('Account registered successfully!', 'success');
            loadInitialData();
          } else {
            showToast(result.message || 'Registration failed', 'error');
          }
        } catch (err) {
          showToast('Registration request failed.', 'error');
        }
      });
    }

    // 3. Contribute Form Submit
    const formContribute = document.getElementById('form-contribute');
    if (formContribute) {
      formContribute.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          title: document.getElementById('sub-title').value.trim(),
          url: document.getElementById('sub-url').value.trim(),
          category: document.getElementById('sub-category').value,
          district: document.getElementById('sub-district').value,
          applicantName: document.getElementById('sub-applicant-name').value.trim(),
          applicantEmail: document.getElementById('sub-applicant-email').value.trim(),
          justification: document.getElementById('sub-justification').value.trim()
        };

        try {
          const res = await fetch(`${API_BASE}/submissions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const result = await res.json();

          if (result.success) {
            closeAllModals();
            formContribute.reset();
            showToast('Site suggestion submitted successfully for verification!', 'success');
          } else {
            showToast(result.message || 'Submission failed', 'error');
          }
        } catch (err) {
          showToast('Submission request failed.', 'error');
        }
      });
    }

    // 4. Directory CRUD Form Submit
    const formCrud = document.getElementById('form-directory-crud');
    if (formCrud) {
      formCrud.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('crud-item-id').value;
        const tagsRaw = document.getElementById('crud-tags').value;
        const payload = {
          title: document.getElementById('crud-title').value.trim(),
          url: document.getElementById('crud-url').value.trim(),
          category: document.getElementById('crud-category').value,
          district: document.getElementById('crud-district').value,
          description: document.getElementById('crud-desc').value.trim(),
          tags: tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean) : []
        };

        const isUpdate = Boolean(id);
        const url = isUpdate ? `${API_BASE}/directory/${id}` : `${API_BASE}/directory`;
        const method = isUpdate ? 'PUT' : 'POST';

        try {
          const res = await fetch(url, {
            method,
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(payload)
          });
          const result = await res.json();

          if (result.success) {
            closeAllModals();
            formCrud.reset();
            showToast(isUpdate ? 'Directory entry updated!' : 'New entry published!', 'success');
            loadInitialData();
            loadDirectoryStats();
          } else {
            showToast(result.message || 'Save operation failed', 'error');
          }
        } catch (err) {
          showToast('Network error while saving directory item.', 'error');
        }
      });
    }
  }

  // --- Modal Helpers ---
  function openAuthModal(tab = 'login') {
    closeAllModals();
    const modal = document.getElementById('auth-modal');
    if (modal) {
      modal.classList.add('active');
      if (tab === 'login') {
        document.getElementById('tab-login').click();
      } else {
        document.getElementById('tab-register').click();
      }
    }
  }

  function openContributeModal() {
    closeAllModals();
    const modal = document.getElementById('contribute-modal');
    if (modal) modal.classList.add('active');
  }

  function openDirectoryModal(item = null) {
    closeAllModals();
    const modal = document.getElementById('directory-modal');
    const titleEl = document.getElementById('directory-modal-title');
    const idInput = document.getElementById('crud-item-id');
    const titleInput = document.getElementById('crud-title');
    const urlInput = document.getElementById('crud-url');
    const catInput = document.getElementById('crud-category');
    const distInput = document.getElementById('crud-district');
    const descInput = document.getElementById('crud-desc');
    const tagsInput = document.getElementById('crud-tags');

    if (item && item._id) {
      titleEl.textContent = 'Edit Directory Entry';
      idInput.value = item._id;
      titleInput.value = item.title || '';
      urlInput.value = item.url || '';
      catInput.value = item.category || 'Departments';
      distInput.value = item.district || 'All Jharkhand';
      descInput.value = item.description || '';
      tagsInput.value = item.tags ? item.tags.join(', ') : '';
    } else {
      titleEl.textContent = 'Add Official Directory Entry';
      idInput.value = '';
      titleInput.value = '';
      urlInput.value = '';
      catInput.value = (item && item.category) ? item.category : 'Departments';
      distInput.value = 'All Jharkhand';
      descInput.value = '';
      tagsInput.value = '';
    }

    if (modal) modal.classList.add('active');
  }

  async function confirmDeleteDirectoryItem(id) {
    if (!confirm('Are you sure you want to permanently delete this official directory entry?')) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/directory/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      const result = await res.json();

      if (result.success) {
        showToast('Directory entry deleted successfully.', 'info');
        loadInitialData();
        loadDirectoryStats();
      } else {
        showToast(result.message || 'Delete operation failed', 'error');
      }
    } catch (err) {
      showToast('Network error while deleting entry.', 'error');
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.portal-modal-overlay').forEach(modal => {
      modal.classList.remove('active');
    });
  }

  function escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

})();
