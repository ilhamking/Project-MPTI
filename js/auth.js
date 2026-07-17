/**
 * auth.js — Authentication & Session Management
 * Handles login, logout, role-based access control
 */

const Auth = (() => {
  const SESSION_KEY = 'pos_session';

  // ── Session ────────────────────────────────────────────────────
  function getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || null;
    } catch { return null; }
  }

  function setSession(user) {
    const session = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      loginAt: new Date().toISOString(),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  function isLoggedIn() {
    return !!getSession();
  }

  function currentUser() {
    return getSession();
  }

  // ── Login / Logout ─────────────────────────────────────────────
  function login(username, password) {
    const users = DB.getAll('users');
    const user = users.find(
      u => u.username === username && u.password === password && u.isActive !== false
    );
    if (!user) return { success: false, message: 'Username atau password salah' };
    const session = setSession(user);
    DB.logActivity(user.id, user.name, 'Login', `${user.name} masuk ke sistem`, 'green');
    return { success: true, user: session };
  }

  function logout() {
    const user = getSession();
    if (user) {
      DB.logActivity(user.id, user.name, 'Logout', `${user.name} keluar dari sistem`, 'gray');
    }
    clearSession();
  }

  // ── Role Checks ────────────────────────────────────────────────
  const PERMISSIONS = {
    // Pages accessible per role
    kasir: ['kasir', 'pelanggan'],
    admin: ['kasir', 'inventori', 'pembelian', 'pelanggan', 'laporan', 'pengguna', 'pengaturan'],
    owner: ['kasir', 'inventori', 'pembelian', 'pelanggan', 'laporan', 'pengguna', 'pengaturan'],
  };

  function canAccess(page) {
    const session = getSession();
    if (!session) return false;
    const allowed = PERMISSIONS[session.role] || [];
    return allowed.includes(page);
  }

  function hasRole(...roles) {
    const session = getSession();
    if (!session) return false;
    return roles.includes(session.role);
  }

  function getRoleLabel(role) {
    const labels = { admin: 'Admin', kasir: 'Kasir', owner: 'Owner' };
    return labels[role] || role;
  }

  function getRoleBadgeClass(role) {
    const classes = { admin: 'badge-purple', kasir: 'badge-blue', owner: 'badge-gold' };
    return classes[role] || 'badge-gray';
  }

  return {
    login, logout,
    getSession, isLoggedIn, currentUser,
    canAccess, hasRole,
    getRoleLabel, getRoleBadgeClass,
    PERMISSIONS,
  };
})();
