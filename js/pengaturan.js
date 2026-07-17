/**
 * pengaturan.js — Modul Pengaturan
 * Features: Info toko, diskon & promo, backup & restore data
 */

const PengaturanModule = (() => {
  let activeTab = 'toko';

  function render() {
    return `
      <div class="page-header">
        <div>
          <h2 class="page-title">⚙️ Pengaturan</h2>
          <p class="page-subtitle">Konfigurasi sistem, diskon, dan manajemen data</p>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${activeTab === 'toko' ? 'active' : ''}" onclick="PengaturanModule.switchTab('toko')">🏪 Info Toko</button>
        <button class="tab-btn ${activeTab === 'diskon' ? 'active' : ''}" onclick="PengaturanModule.switchTab('diskon')">🏷️ Diskon & Promo</button>
        <button class="tab-btn ${activeTab === 'data' ? 'active' : ''}" onclick="PengaturanModule.switchTab('data')">💾 Backup & Restore</button>
        <button class="tab-btn ${activeTab === 'akun' ? 'active' : ''}" onclick="PengaturanModule.switchTab('akun')">🔐 Akun Saya</button>
      </div>

      <div id="tab-toko" class="tab-panel ${activeTab === 'toko' ? 'active' : ''}">${renderTokoTab()}</div>
      <div id="tab-diskon" class="tab-panel ${activeTab === 'diskon' ? 'active' : ''}">${renderDiskonTab()}</div>
      <div id="tab-data" class="tab-panel ${activeTab === 'data' ? 'active' : ''}">${renderDataTab()}</div>
      <div id="tab-akun" class="tab-panel ${activeTab === 'akun' ? 'active' : ''}">${renderAkunTab()}</div>
    `;
  }

  function renderTokoTab() {
    const s = DB.getSettings();
    return `
      <div class="card" style="max-width:600px;">
        <div class="card-header"><span class="card-title">🏪 Informasi Toko</span></div>
        <div class="form-group">
          <label class="form-label">Nama Toko <span class="required">*</span></label>
          <input type="text" class="form-control" id="set-store-name" value="${s.storeName || ''}" placeholder="Nama toko Anda">
        </div>
        <div class="form-group">
          <label class="form-label">Alamat</label>
          <textarea class="form-control" id="set-address" rows="2">${s.address || ''}</textarea>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">No. Telepon</label>
            <input type="text" class="form-control" id="set-phone" value="${s.phone || ''}">
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" class="form-control" id="set-email" value="${s.email || ''}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Footer Struk</label>
          <input type="text" class="form-control" id="set-receipt-footer" value="${s.receiptFooter || 'Terima kasih sudah berbelanja!'}" placeholder="Teks di bawah struk">
        </div>
        <div class="divider"></div>
        <div class="form-group">
          <label class="form-label">Poin per Rp 1.000 Belanja</label>
          <input type="number" class="form-control" id="set-points" value="${s.pointsPerTransaction || 1}" min="0" style="max-width:120px;">
          <span class="form-hint">Poin yang diberikan ke member per kelipatan Rp 1.000</span>
        </div>
        <div class="form-check" style="margin-bottom:1rem;">
          <input type="checkbox" id="set-tax-enabled" ${s.taxEnabled ? 'checked' : ''} onchange="PengaturanModule.toggleTax()">
          <label class="form-check-label" for="set-tax-enabled">Aktifkan PPN/Pajak</label>
        </div>
        <div id="tax-rate-group" style="display:${s.taxEnabled ? 'block' : 'none'};" class="form-group">
          <label class="form-label">Tarif Pajak (%)</label>
          <input type="number" class="form-control" id="set-tax-rate" value="${s.taxRate || 11}" min="0" max="100" style="max-width:120px;">
        </div>
        <button class="btn btn-primary" onclick="PengaturanModule.saveSettings()">💾 Simpan Pengaturan</button>
      </div>
    `;
  }

  function renderDiskonTab() {
    const s = DB.getSettings();
    const discounts = s.discounts || [];
    return `
      <div style="max-width:700px;">
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-header">
            <span class="card-title">🏷️ Daftar Promo Aktif</span>
            <button class="btn btn-primary btn-sm" onclick="PengaturanModule.openAddDiskonModal()">➕ Tambah Promo</button>
          </div>
          ${discounts.length === 0 ? `<div class="empty-state" style="padding:2rem;"><div class="empty-state-icon">🏷️</div>
            <p class="empty-state-title">Belum ada promo</p>
            <p>Buat promo diskon untuk menarik pelanggan</p></div>` :
            `<div class="table-wrapper">
              <table>
                <thead><tr><th>Nama Promo</th><th>Tipe</th><th>Nilai</th><th>Berlaku</th><th>Status</th><th>Aksi</th></tr></thead>
                <tbody>
                  ${discounts.map((d, i) => {
                    const now = new Date();
                    const isActive = (!d.startDate || new Date(d.startDate) <= now) &&
                                     (!d.endDate   || new Date(d.endDate)   >= now);
                    return `<tr>
                      <td class="td-bold">${d.name}</td>
                      <td><span class="badge badge-blue">${d.type === 'percent' ? 'Persen' : 'Nominal'}</span></td>
                      <td>${d.type === 'percent' ? d.value + '%' : 'Rp ' + Number(d.value).toLocaleString('id-ID')}</td>
                      <td style="font-size:0.75rem;">${d.startDate ? new Date(d.startDate).toLocaleDateString('id-ID') : '-'} s/d ${d.endDate ? new Date(d.endDate).toLocaleDateString('id-ID') : '∞'}</td>
                      <td><span class="badge ${isActive ? 'badge-green' : 'badge-red'}">${isActive ? '✅ Aktif' : '⏰ Tidak Aktif'}</span></td>
                      <td><button class="btn btn-ghost btn-sm btn-icon" onclick="PengaturanModule.removeDiskon(${i})" style="color:var(--accent-red)">🗑️</button></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>`}
        </div>

        <!-- Add Diskon Modal -->
        <div class="modal-overlay hidden" id="modal-diskon">
          <div class="modal modal-sm">
            <div class="modal-header">
              <span class="modal-title">➕ Tambah Promo Diskon</span>
              <button class="modal-close" onclick="PengaturanModule.closeDiskonModal()">✕</button>
            </div>
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">Nama Promo <span class="required">*</span></label>
                <input type="text" class="form-control" id="disc-name" placeholder="Contoh: Diskon Hari Raya">
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Tipe Diskon</label>
                  <select class="form-control" id="disc-type">
                    <option value="percent">Persen (%)</option>
                    <option value="nominal">Nominal (Rp)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Nilai Diskon <span class="required">*</span></label>
                  <input type="number" class="form-control" id="disc-value" placeholder="0" min="0">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Tanggal Mulai</label>
                  <input type="date" class="form-control" id="disc-start">
                </div>
                <div class="form-group">
                  <label class="form-label">Tanggal Selesai</label>
                  <input type="date" class="form-control" id="disc-end">
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" onclick="PengaturanModule.closeDiskonModal()">Batal</button>
              <button class="btn btn-primary" onclick="PengaturanModule.saveDiskon()">💾 Simpan</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderDataTab() {
    const txnCount = DB.getAll('transactions').length;
    const prodCount = DB.getAll('products').length;
    const logCount = DB.getAll('activityLog').length;
    const s = DB.getSettings();
    return `
      <div style="max-width:600px;">
        <!-- Stats -->
        <div class="stats-grid" style="grid-template-columns:repeat(3,1fr); margin-bottom:1rem;">
          <div class="stat-card"><div class="stat-icon blue">🧾</div>
            <div class="stat-value">${txnCount}</div><div class="stat-label">Transaksi</div></div>
          <div class="stat-card"><div class="stat-icon green">📦</div>
            <div class="stat-value">${prodCount}</div><div class="stat-label">Produk</div></div>
          <div class="stat-card"><div class="stat-icon purple">📋</div>
            <div class="stat-value">${logCount}</div><div class="stat-label">Log Aktivitas</div></div>
        </div>

        <!-- Backup -->
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-header"><span class="card-title">📤 Backup Data</span></div>
          <p style="margin-bottom:1rem;">Ekspor semua data sistem ke file JSON. File ini bisa digunakan untuk restore data di kemudian hari.</p>
          ${s.backupDate ? `<div class="alert alert-info" style="margin-bottom:1rem;">
            <span class="alert-icon">ℹ️</span>
            <div>Backup terakhir: <b>${new Date(s.backupDate).toLocaleString('id-ID')}</b></div>
          </div>` : ''}
          <button class="btn btn-primary" onclick="PengaturanModule.backupData()">📥 Download Backup (JSON)</button>
        </div>

        <!-- Restore -->
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-header"><span class="card-title">📥 Restore Data</span></div>
          <div class="alert alert-warning" style="margin-bottom:1rem;">
            <span class="alert-icon">⚠️</span>
            <div class="alert-content">
              <div class="alert-title">Perhatian!</div>
              <div>Restore akan menimpa semua data yang ada saat ini. Pastikan Anda sudah backup terlebih dahulu.</div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Pilih File Backup (.json)</label>
            <input type="file" class="form-control" id="restore-file" accept=".json">
          </div>
          <button class="btn btn-danger" onclick="PengaturanModule.restoreData()">🔄 Restore Data</button>
        </div>

        <!-- Reset -->
        <div class="card">
          <div class="card-header"><span class="card-title">🗑️ Reset Data</span></div>
          <div class="alert alert-danger" style="margin-bottom:1rem;">
            <span class="alert-icon">⛔</span>
            <div>Menghapus semua data dan mengembalikan ke pengaturan awal (data demo). Tidak dapat dibatalkan!</div>
          </div>
          <button class="btn btn-danger btn-sm" onclick="PengaturanModule.resetData()">⚠️ Reset ke Data Awal</button>
        </div>
      </div>
    `;
  }

  function renderAkunTab() {
    const user = Auth.currentUser();
    const userData = DB.getById('users', user?.id);
    return `
      <div class="card" style="max-width:480px;">
        <div class="card-header"><span class="card-title">🔐 Akun Saya</span></div>
        <div style="display:flex; align-items:center; gap:1rem; margin-bottom:1.5rem; padding:1rem; background:var(--bg-input); border-radius:var(--radius-md);">
          <div style="width:56px; height:56px; border-radius:50%; background:var(--gradient-primary); display:flex; align-items:center; justify-content:center; font-size:1.5rem; font-weight:800;">
            ${user?.name?.charAt(0).toUpperCase() || '?'}
          </div>
          <div>
            <div style="font-weight:700; font-size:1rem;">${user?.name}</div>
            <div style="color:var(--text-muted); font-size:0.8rem;">@${user?.username}</div>
            <span class="badge ${{ admin:'badge-purple', kasir:'badge-blue', owner:'badge-yellow' }[user?.role] || 'badge-gray'}" style="margin-top:4px;">
              ${Auth.getRoleLabel(user?.role)}
            </span>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Nama Lengkap</label>
          <input type="text" class="form-control" id="my-name" value="${userData?.name || ''}">
        </div>
        <button class="btn btn-primary" onclick="PengaturanModule.updateMyProfile()" style="margin-bottom:1rem;">💾 Update Profil</button>

        <div class="divider"></div>

        <h4 style="margin-bottom:1rem;">🔐 Ganti Password</h4>
        <div class="form-group">
          <label class="form-label">Password Lama</label>
          <input type="password" class="form-control" id="my-old-pass" placeholder="Password saat ini">
        </div>
        <div class="form-group">
          <label class="form-label">Password Baru</label>
          <input type="password" class="form-control" id="my-new-pass" placeholder="Password baru">
        </div>
        <div class="form-group">
          <label class="form-label">Konfirmasi Password Baru</label>
          <input type="password" class="form-control" id="my-confirm-pass" placeholder="Ulangi password baru">
        </div>
        <button class="btn btn-outline" onclick="PengaturanModule.changeMyPassword()">🔐 Ganti Password</button>
      </div>
    `;
  }

  function init() {}
  function switchTab(tab) { activeTab = tab; App.navigate('pengaturan'); }
  function toggleTax() {
    const enabled = document.getElementById('set-tax-enabled').checked;
    const group = document.getElementById('tax-rate-group');
    if (group) group.style.display = enabled ? 'block' : 'none';
  }

  // ── Settings Save ──────────────────────────────────────────────
  function saveSettings() {
    const s = DB.getSettings();
    s.storeName = document.getElementById('set-store-name').value.trim() || 'TokoKu';
    s.address = document.getElementById('set-address').value.trim();
    s.phone = document.getElementById('set-phone').value.trim();
    s.email = document.getElementById('set-email').value.trim();
    s.receiptFooter = document.getElementById('set-receipt-footer').value.trim();
    s.pointsPerTransaction = parseInt(document.getElementById('set-points').value) || 1;
    s.taxEnabled = document.getElementById('set-tax-enabled').checked;
    s.taxRate = parseFloat(document.getElementById('set-tax-rate').value) || 11;
    DB.saveSettings(s);
    App.updateStoreName(s.storeName);
    const user = Auth.currentUser();
    DB.logActivity(user.id, user.name, 'Ubah Pengaturan', 'Pengaturan toko diperbarui', 'yellow');
    App.toast('Pengaturan berhasil disimpan', 'success');
  }

  // ── Diskon ─────────────────────────────────────────────────────
  function openAddDiskonModal() {
    ['disc-name','disc-value','disc-start','disc-end'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    if (document.getElementById('disc-type')) document.getElementById('disc-type').value = 'percent';
    document.getElementById('modal-diskon').classList.remove('hidden');
  }

  function saveDiskon() {
    const name = document.getElementById('disc-name').value.trim();
    const value = parseFloat(document.getElementById('disc-value').value) || 0;
    const type = document.getElementById('disc-type').value;
    if (!name || !value) { App.toast('Nama dan nilai diskon wajib diisi', 'error'); return; }
    const s = DB.getSettings();
    if (!s.discounts) s.discounts = [];
    s.discounts.push({
      name, type, value,
      startDate: document.getElementById('disc-start').value || null,
      endDate: document.getElementById('disc-end').value || null,
    });
    DB.saveSettings(s);
    App.toast('Promo ditambahkan', 'success');
    closeDiskonModal();
    App.navigate('pengaturan');
  }

  function removeDiskon(idx) {
    const s = DB.getSettings();
    s.discounts.splice(idx, 1);
    DB.saveSettings(s);
    App.toast('Promo dihapus', 'success');
    App.navigate('pengaturan');
  }

  function closeDiskonModal() {
    document.getElementById('modal-diskon').classList.add('hidden');
  }

  // ── Backup & Restore ───────────────────────────────────────────
  function backupData() {
    const data = DB.exportAll();
    const s = DB.getSettings();
    s.backupDate = new Date().toISOString();
    DB.saveSettings(s);

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_pos_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    App.toast('Backup berhasil didownload!', 'success');
    App.navigate('pengaturan');
  }

  function restoreData() {
    const file = document.getElementById('restore-file')?.files[0];
    if (!file) { App.toast('Pilih file backup terlebih dahulu', 'warning'); return; }
    if (!confirm('Restore akan menimpa semua data yang ada. Lanjutkan?')) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        DB.importAll(data);
        const user = Auth.currentUser();
        DB.logActivity(user?.id || 'system', user?.name || 'System', 'Restore Data', 'Data dipulihkan dari backup', 'green');
        App.toast('Data berhasil dipulihkan!', 'success');
        setTimeout(() => App.navigate('pengaturan'), 500);
      } catch (err) {
        App.toast('File tidak valid atau rusak: ' + err.message, 'error');
      }
    };
    reader.readAsText(file);
  }

  function resetData() {
    if (!confirm('Yakin ingin mereset semua data? Semua transaksi, produk, dan pengaturan akan dihapus!')) return;
    if (!confirm('Konfirmasi sekali lagi: SEMUA DATA AKAN DIHAPUS dan diganti dengan data demo awal. Lanjutkan?')) return;

    const keys = Object.keys(localStorage).filter(k => k.startsWith('pos_'));
    keys.forEach(k => localStorage.removeItem(k));
    DB.seed();
    App.toast('Data direset ke awal. Silakan refresh halaman.', 'info');
    setTimeout(() => location.reload(), 1500);
  }

  // ── My Account ─────────────────────────────────────────────────
  function updateMyProfile() {
    const user = Auth.currentUser();
    if (!user) return;
    const name = document.getElementById('my-name').value.trim();
    if (!name) { App.toast('Nama tidak boleh kosong', 'error'); return; }
    DB.update('users', user.id, { name });
    DB.logActivity(user.id, user.name, 'Update Profil', `Nama diubah ke "${name}"`, 'blue');
    App.toast('Profil diupdate', 'success');
    App.navigate('pengaturan');
  }

  function changeMyPassword() {
    const user = Auth.currentUser();
    if (!user) return;
    const userData = DB.getById('users', user.id);
    const oldPass = document.getElementById('my-old-pass').value;
    const newPass = document.getElementById('my-new-pass').value;
    const confirmPass = document.getElementById('my-confirm-pass').value;

    if (userData.password !== oldPass) { App.toast('Password lama tidak benar!', 'error'); return; }
    if (!newPass || newPass.length < 4) { App.toast('Password baru minimal 4 karakter', 'error'); return; }
    if (newPass !== confirmPass) { App.toast('Konfirmasi password tidak cocok!', 'error'); return; }

    DB.update('users', user.id, { password: newPass });
    DB.logActivity(user.id, user.name, 'Ganti Password', 'Password akun sendiri diubah', 'yellow');
    App.toast('Password berhasil diubah!', 'success');
    ['my-old-pass','my-new-pass','my-confirm-pass'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  }

  return {
    render, init, switchTab, toggleTax, saveSettings,
    openAddDiskonModal, saveDiskon, removeDiskon, closeDiskonModal,
    backupData, restoreData, resetData,
    updateMyProfile, changeMyPassword,
  };
})();
