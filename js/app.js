/**
 * app.js — Main Application Controller
 * Router, sidebar, render engine, toast notifications
 */

const App = (() => {
  let currentPage = 'kasir';

  // ── Navigation ─────────────────────────────────────────────────
  const MODULES = {
    kasir:      { label: 'Kasir / POS',        icon: '🛒', module: KasirModule },
    inventori:  { label: 'Inventori',           icon: '📦', module: InventoriModule },
    pembelian:  { label: 'Pembelian',           icon: '🏭', module: PembelianModule },
    pelanggan:  { label: 'Pelanggan',           icon: '👥', module: PelangganModule },
    laporan:    { label: 'Laporan',             icon: '📊', module: LaporanModule },
    pengguna:   { label: 'Manajemen Pengguna',  icon: '👤', module: PenggunaModule },
    pengaturan: { label: 'Pengaturan',          icon: '⚙️', module: PengaturanModule },
  };

  function navigate(page) {
    if (!Auth.canAccess(page)) {
      toast('Anda tidak memiliki akses ke halaman ini', 'error');
      return;
    }
    currentPage = page;
    renderPage();
    updateNavActive();
    updateHeaderTitle();
    window.scrollTo(0, 0);
  }

  function renderPage() {
    const content = document.getElementById('page-content');
    if (!content) return;
    const mod = MODULES[currentPage];
    if (!mod) return;
    content.innerHTML = mod.module.render();
    if (mod.module.init) mod.module.init();
  }

  function updateNavActive() {
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === currentPage);
    });
  }

  function updateHeaderTitle() {
    const mod = MODULES[currentPage];
    if (!mod) return;
    const el = document.getElementById('header-page-title');
    if (el) el.textContent = mod.icon + ' ' + mod.label;
  }

  // ── App Init ───────────────────────────────────────────────────
  function init() {
    DB.seed();

    if (!Auth.isLoggedIn()) {
      showLogin();
      return;
    }
    showMain();
  }

  // ── Login ──────────────────────────────────────────────────────
  function showLogin() {
    const loginScreen = document.getElementById('login-screen');
    const mainApp = document.getElementById('main-app');
    if (loginScreen) loginScreen.classList.remove('hidden');
    if (mainApp) mainApp.classList.add('hidden');
  }

  function handleLogin(e) {
    if (e) e.preventDefault();
    const username = document.getElementById('login-username')?.value?.trim();
    const password = document.getElementById('login-password')?.value;
    const errEl = document.getElementById('login-error');
    const btn = document.getElementById('login-btn');

    if (!username || !password) {
      if (errEl) errEl.textContent = 'Username dan password wajib diisi';
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Memverifikasi...'; }
    if (errEl) errEl.textContent = '';

    setTimeout(() => {
      const result = Auth.login(username, password);
      if (result.success) {
        showMain();
        toast(`Selamat datang, ${result.user.name}! 👋`, 'success');
      } else {
        if (errEl) errEl.textContent = result.message;
        if (btn) { btn.disabled = false; btn.textContent = '🔐 Masuk'; }
        // Shake animation
        const card = document.querySelector('.login-card');
        if (card) {
          card.style.animation = 'none';
          card.offsetHeight;
          card.style.animation = 'shake 0.4s ease';
        }
      }
    }, 300);
  }

  function showMain() {
    const loginScreen = document.getElementById('login-screen');
    const mainApp = document.getElementById('main-app');
    if (loginScreen) loginScreen.classList.add('hidden');
    if (mainApp) mainApp.classList.remove('hidden');

    buildSidebar();
    updateUserInfo();
    updateStoreName();
    updateLowStockBadge();
    navigate('kasir');
  }

  function logout() {
    if (!confirm('Yakin ingin keluar dari sistem?')) return;
    Auth.logout();
    showLogin();
    // Clear login form
    const unEl = document.getElementById('login-username');
    const pwEl = document.getElementById('login-password');
    if (unEl) unEl.value = '';
    if (pwEl) pwEl.value = '';
    const errEl = document.getElementById('login-error');
    if (errEl) errEl.textContent = '';
    toast('Berhasil keluar dari sistem', 'info');
  }

  // ── Sidebar ────────────────────────────────────────────────────
  function buildSidebar() {
    const nav = document.getElementById('sidebar-nav');
    if (!nav) return;
    const user = Auth.currentUser();

    const sections = [
      { label: 'Transaksi',   pages: ['kasir'] },
      { label: 'Manajemen',   pages: ['inventori', 'pembelian', 'pelanggan'] },
      { label: 'Analitik',    pages: ['laporan'] },
      { label: 'Sistem',      pages: ['pengguna', 'pengaturan'] },
    ];

    let html = '';
    sections.forEach(section => {
      const accessible = section.pages.filter(p => Auth.canAccess(p));
      if (accessible.length === 0) return;
      html += `<div class="nav-section-label">${section.label}</div>`;
      accessible.forEach(page => {
        const mod = MODULES[page];
        html += `<div class="nav-item" data-page="${page}" onclick="App.navigate('${page}')">
          <span class="nav-icon">${mod.icon}</span>
          <span>${mod.label}</span>
          ${page === 'inventori' ? '<span class="nav-badge hidden" id="low-stock-badge">0</span>' : ''}
        </div>`;
      });
    });
    nav.innerHTML = html;
  }

  function updateUserInfo() {
    const user = Auth.currentUser();
    if (!user) return;
    const nameEl = document.getElementById('sidebar-user-name');
    const roleEl = document.getElementById('sidebar-user-role');
    const avatarEl = document.getElementById('sidebar-user-avatar');
    if (nameEl) nameEl.textContent = user.name;
    if (roleEl) roleEl.textContent = Auth.getRoleLabel(user.role);
    if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();
  }

  function updateStoreName(name) {
    const settings = DB.getSettings();
    const displayName = name || settings.storeName || 'TokoKu';
    const el = document.getElementById('sidebar-store-name');
    if (el) el.textContent = displayName;
  }

  function updateLowStockBadge() {
    const badge = document.getElementById('low-stock-badge');
    if (!badge) return;
    const count = DB.getLowStockProducts().length;
    badge.textContent = count;
    badge.classList.toggle('hidden', count === 0);

    // Also update header notification
    const notifDot = document.getElementById('header-notif-dot');
    if (notifDot) notifDot.classList.toggle('hidden', count === 0);
  }

  // ── Toast ──────────────────────────────────────────────────────
  function toast(message, type = 'info', duration = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const id = 'toast-' + Date.now();
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.id = id;
    el.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
      <span class="toast-msg">${message}</span>
      <button class="toast-close" onclick="document.getElementById('${id}')?.remove()">✕</button>
    `;
    container.appendChild(el);
    setTimeout(() => {
      el.style.animation = 'fadeIn 0.3s ease reverse';
      setTimeout(() => el.remove(), 300);
    }, duration);
  }

  // ── Dashboard Quick Stats (for header) ─────────────────────────
  function showNotifications() {
    const lowStock = DB.getLowStockProducts();
    if (lowStock.length === 0) {
      toast('Semua stok dalam kondisi baik ✅', 'success');
    } else {
      toast(`⚠️ ${lowStock.length} produk stok menipis: ${lowStock.slice(0,2).map(p=>p.name).join(', ')}${lowStock.length > 2 ? '...' : ''}`, 'warning', 5000);
    }
  }

  return {
    init, navigate, navigate,
    handleLogin, logout,
    showLogin, showMain,
    toast, updateLowStockBadge, updateStoreName,
  };
})();

// ── Bootstrap ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  App.init();

  // Enter key on login
  document.getElementById('login-form')?.addEventListener('submit', App.handleLogin);
  document.getElementById('login-password')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') App.handleLogin(e);
  });
});
