/**
 * pengguna.js — Modul Manajemen Pengguna
 * Features: Login & role, CRUD user, log aktivitas
 */

const PenggunaModule = (() => {
  let activeTab = 'users';
  let editingId = null;

  function render() {
    return `
      <div class="page-header">
        <div>
          <h2 class="page-title">👤 Manajemen Pengguna</h2>
          <p class="page-subtitle">Akun pengguna, role, dan log aktivitas sistem</p>
        </div>
        ${activeTab === 'users' ? `<button class="btn btn-primary" onclick="PenggunaModule.openAddModal()">➕ Tambah Pengguna</button>` : ''}
      </div>

      <div class="tabs">
        <button class="tab-btn ${activeTab === 'users' ? 'active' : ''}" onclick="PenggunaModule.switchTab('users')">👤 Pengguna</button>
        <button class="tab-btn ${activeTab === 'log' ? 'active' : ''}" onclick="PenggunaModule.switchTab('log')">📋 Log Aktivitas</button>
      </div>

      <div id="tab-users" class="tab-panel ${activeTab === 'users' ? 'active' : ''}">${renderUserList()}</div>
      <div id="tab-log" class="tab-panel ${activeTab === 'log' ? 'active' : ''}">${renderActivityLog()}</div>

      <!-- Add/Edit User Modal -->
      <div class="modal-overlay hidden" id="modal-user">
        <div class="modal">
          <div class="modal-header">
            <span class="modal-title" id="user-modal-title">➕ Tambah Pengguna</span>
            <button class="modal-close" onclick="PenggunaModule.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Nama Lengkap <span class="required">*</span></label>
              <input type="text" class="form-control" id="user-name" placeholder="Nama pengguna">
            </div>
            <div class="form-group">
              <label class="form-label">Username <span class="required">*</span></label>
              <input type="text" class="form-control" id="user-username" placeholder="username (tanpa spasi)">
            </div>
            <div class="form-group">
              <label class="form-label">Password <span class="required" id="pass-required">*</span></label>
              <input type="password" class="form-control" id="user-password" placeholder="Masukkan password">
              <span class="form-hint" id="pass-hint"></span>
            </div>
            <div class="form-group">
              <label class="form-label">Role / Jabatan <span class="required">*</span></label>
              <select class="form-control" id="user-role">
                <option value="kasir">Kasir</option>
                <option value="admin">Admin</option>
                <option value="owner">Owner</option>
              </select>
              <div style="margin-top:0.5rem; font-size:0.72rem; color:var(--text-muted);">
                <b>Kasir:</b> Kasir & Pelanggan &nbsp;|&nbsp;
                <b>Admin:</b> Semua fitur &nbsp;|&nbsp;
                <b>Owner:</b> Semua fitur + Laporan keuangan
              </div>
            </div>
            <div class="form-check" style="margin-top:0.5rem;">
              <input type="checkbox" id="user-active" checked>
              <label class="form-check-label" for="user-active">Akun aktif</label>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="PenggunaModule.closeModal()">Batal</button>
            <button class="btn btn-primary" onclick="PenggunaModule.saveUser()">💾 Simpan</button>
          </div>
        </div>
      </div>

      <!-- Change Password Modal -->
      <div class="modal-overlay hidden" id="modal-change-pass">
        <div class="modal modal-sm">
          <div class="modal-header">
            <span class="modal-title">🔐 Ganti Password</span>
            <button class="modal-close" onclick="PenggunaModule.closeChangePassModal()">✕</button>
          </div>
          <div class="modal-body">
            <div id="change-pass-user-info" style="margin-bottom:1rem; font-weight:700;"></div>
            <div class="form-group">
              <label class="form-label">Password Baru <span class="required">*</span></label>
              <input type="password" class="form-control" id="new-password" placeholder="Min. 6 karakter">
            </div>
            <div class="form-group">
              <label class="form-label">Konfirmasi Password <span class="required">*</span></label>
              <input type="password" class="form-control" id="confirm-password" placeholder="Ulangi password">
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="PenggunaModule.closeChangePassModal()">Batal</button>
            <button class="btn btn-primary" onclick="PenggunaModule.saveChangePassword()">🔐 Ganti Password</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderUserList() {
    const users = DB.getAll('users');
    const currentUser = Auth.currentUser();
    return `
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr); margin-bottom:1rem;">
        <div class="stat-card"><div class="stat-icon blue">👤</div>
          <div class="stat-value">${users.length}</div><div class="stat-label">Total Pengguna</div></div>
        <div class="stat-card"><div class="stat-icon green">✅</div>
          <div class="stat-value">${users.filter(u=>u.isActive!==false).length}</div><div class="stat-label">Aktif</div></div>
        <div class="stat-card"><div class="stat-icon red">❌</div>
          <div class="stat-value">${users.filter(u=>u.isActive===false).length}</div><div class="stat-label">Non-Aktif</div></div>
      </div>
      <div class="table-wrapper">
        <table>
          <thead><tr>
            <th>Pengguna</th>
            <th>Username</th>
            <th>Role</th>
            <th>Status</th>
            <th>Bergabung</th>
            <th>Aksi</th>
          </tr></thead>
          <tbody>
            ${users.map(u => {
              const roleCls = { admin:'badge-purple', kasir:'badge-blue', owner:'badge-yellow' };
              const isSelf = u.id === currentUser?.id;
              return `<tr ${isSelf ? 'style="background:rgba(59,130,246,0.04);"' : ''}>
                <td>
                  <div style="display:flex; align-items:center; gap:0.75rem;">
                    <div style="width:36px; height:36px; border-radius:50%; background:var(--gradient-primary); display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.85rem;">
                      ${u.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div class="td-bold">${u.name} ${isSelf ? '<span class="badge badge-cyan" style="font-size:0.6rem;">Saya</span>' : ''}</div>
                    </div>
                  </div>
                </td>
                <td class="td-mono">${u.username}</td>
                <td><span class="badge ${roleCls[u.role] || 'badge-gray'}">${Auth.getRoleLabel(u.role)}</span></td>
                <td><span class="badge ${u.isActive !== false ? 'badge-green' : 'badge-red'}">${u.isActive !== false ? '✅ Aktif' : '❌ Non-aktif'}</span></td>
                <td>${u.createdAt ? new Date(u.createdAt).toLocaleDateString('id-ID') : '-'}</td>
                <td>
                  <div style="display:flex; gap:4px;">
                    <button class="btn btn-secondary btn-sm btn-icon" onclick="PenggunaModule.openEditModal('${u.id}')" title="Edit">✏️</button>
                    <button class="btn btn-outline btn-sm" onclick="PenggunaModule.openChangePassModal('${u.id}')">🔐</button>
                    ${!isSelf ? `<button class="btn btn-ghost btn-sm btn-icon" onclick="PenggunaModule.toggleActive('${u.id}')" title="${u.isActive !== false ? 'Non-aktifkan' : 'Aktifkan'}">${u.isActive !== false ? '⏸️' : '▶️'}</button>` : ''}
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderActivityLog() {
    const logs = DB.getAll('activityLog').slice().reverse().slice(0, 100);
    if (logs.length === 0) {
      return `<div class="empty-state"><div class="empty-state-icon">📋</div><p class="empty-state-title">Belum ada log</p></div>`;
    }
    return `
      <div class="flex gap-1" style="margin-bottom:1rem;">
        <button class="btn btn-danger btn-sm" onclick="PenggunaModule.clearLog()" style="margin-left:auto;">🗑️ Hapus Semua Log</button>
      </div>
      <div class="card">
        <div style="max-height:600px; overflow-y:auto;">
          ${logs.map(log => {
            const dotCls = log.color || 'blue';
            const time = new Date(log.timestamp);
            return `<div class="activity-item">
              <div class="activity-dot ${dotCls}"></div>
              <div class="activity-content">
                <div class="activity-action">${log.action}</div>
                <div class="activity-detail">
                  <span style="color:var(--accent-blue);">${log.userName || 'Sistem'}</span> — ${log.detail}
                </div>
              </div>
              <div class="activity-time">${time.toLocaleString('id-ID',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function init() {}
  function switchTab(tab) {
    activeTab = tab;
    App.navigate('pengguna');
  }

  // ── CRUD User ──────────────────────────────────────────────────
  function openAddModal() {
    editingId = null;
    document.getElementById('user-modal-title').textContent = '➕ Tambah Pengguna';
    ['user-name','user-username','user-password'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.getElementById('user-role').value = 'kasir';
    document.getElementById('user-active').checked = true;
    const hint = document.getElementById('pass-hint');
    if (hint) hint.textContent = '';
    const req = document.getElementById('pass-required');
    if (req) req.style.display = 'inline';
    document.getElementById('modal-user').classList.remove('hidden');
  }

  function openEditModal(id) {
    const u = DB.getById('users', id);
    if (!u) return;
    editingId = id;
    document.getElementById('user-modal-title').textContent = '✏️ Edit Pengguna';
    document.getElementById('user-name').value = u.name;
    document.getElementById('user-username').value = u.username;
    document.getElementById('user-password').value = '';
    document.getElementById('user-role').value = u.role;
    document.getElementById('user-active').checked = u.isActive !== false;
    const hint = document.getElementById('pass-hint');
    if (hint) hint.textContent = 'Kosongkan jika tidak ingin mengubah password';
    const req = document.getElementById('pass-required');
    if (req) req.style.display = 'none';
    document.getElementById('modal-user').classList.remove('hidden');
  }

  function saveUser() {
    const name = document.getElementById('user-name').value.trim();
    const username = document.getElementById('user-username').value.trim().toLowerCase().replace(/\s+/g, '_');
    const password = document.getElementById('user-password').value;
    const role = document.getElementById('user-role').value;
    const isActive = document.getElementById('user-active').checked;
    const currentUser = Auth.currentUser();

    if (!name || !username) { App.toast('Nama dan username wajib diisi', 'error'); return; }
    if (!editingId && !password) { App.toast('Password wajib diisi', 'error'); return; }
    if (password && password.length < 4) { App.toast('Password minimal 4 karakter', 'error'); return; }

    // Check duplicate username
    const existing = DB.getAll('users').find(u => u.username === username && u.id !== editingId);
    if (existing) { App.toast('Username sudah digunakan!', 'error'); return; }

    const data = { name, username, role, isActive };
    if (password) data.password = password;

    if (editingId) {
      DB.update('users', editingId, data);
      DB.logActivity(currentUser.id, currentUser.name, 'Edit Pengguna', `Edit "${name}"`, 'blue');
      App.toast('Data pengguna diupdate', 'success');
    } else {
      DB.insert('users', data);
      DB.logActivity(currentUser.id, currentUser.name, 'Tambah Pengguna', `Tambah user "${username}" (${role})`, 'green');
      App.toast('Pengguna berhasil ditambahkan', 'success');
    }
    closeModal();
    App.navigate('pengguna');
  }

  function toggleActive(id) {
    const u = DB.getById('users', id);
    if (!u) return;
    const newStatus = u.isActive === false ? true : false;
    DB.update('users', id, { isActive: newStatus });
    const currentUser = Auth.currentUser();
    DB.logActivity(currentUser.id, currentUser.name, newStatus ? 'Aktifkan Pengguna' : 'Non-aktifkan Pengguna', `${u.name}`, newStatus ? 'green' : 'red');
    App.toast(`Pengguna ${newStatus ? 'diaktifkan' : 'dinonaktifkan'}`, 'success');
    App.navigate('pengguna');
  }

  function closeModal() {
    document.getElementById('modal-user').classList.add('hidden');
  }

  // ── Change Password ────────────────────────────────────────────
  let changingPassId = null;

  function openChangePassModal(id) {
    changingPassId = id;
    const u = DB.getById('users', id);
    if (!u) return;
    const info = document.getElementById('change-pass-user-info');
    if (info) info.textContent = `👤 ${u.name} (${u.username})`;
    document.getElementById('new-password').value = '';
    document.getElementById('confirm-password').value = '';
    document.getElementById('modal-change-pass').classList.remove('hidden');
  }

  function saveChangePassword() {
    const newPass = document.getElementById('new-password').value;
    const confirmPass = document.getElementById('confirm-password').value;
    if (!newPass || newPass.length < 4) { App.toast('Password minimal 4 karakter', 'error'); return; }
    if (newPass !== confirmPass) { App.toast('Konfirmasi password tidak cocok!', 'error'); return; }
    DB.update('users', changingPassId, { password: newPass });
    const user = Auth.currentUser();
    DB.logActivity(user.id, user.name, 'Ganti Password', `Password pengguna ID ${changingPassId} diubah`, 'yellow');
    App.toast('Password berhasil diubah', 'success');
    closeChangePassModal();
  }

  function closeChangePassModal() {
    document.getElementById('modal-change-pass').classList.add('hidden');
    changingPassId = null;
  }

  // ── Clear Log ──────────────────────────────────────────────────
  function clearLog() {
    if (!confirm('Hapus semua log aktivitas? Tindakan ini tidak dapat dibatalkan.')) return;
    DB.saveAll('activityLog', []);
    App.toast('Log aktivitas dihapus', 'success');
    App.navigate('pengguna');
  }

  return {
    render, init, switchTab,
    openAddModal, openEditModal, saveUser, toggleActive, closeModal,
    openChangePassModal, saveChangePassword, closeChangePassModal,
    clearLog,
  };
})();
