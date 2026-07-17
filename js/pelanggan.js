/**
 * pelanggan.js — Modul Pelanggan & Member
 * Features: CRUD member, riwayat belanja, sistem poin
 */

const PelangganModule = (() => {
  let editingId = null;

  // ── Render ─────────────────────────────────────────────────────
  function render() {
    const customers = DB.getAll('customers');
    const totalPoin = customers.reduce((s, c) => s + (c.points || 0), 0);
    return `
      <div class="page-header">
        <div>
          <h2 class="page-title">👥 Pelanggan</h2>
          <p class="page-subtitle">Data member dan sistem poin pelanggan</p>
        </div>
        <button class="btn btn-primary" onclick="PelangganModule.openAddModal()">➕ Tambah Member</button>
      </div>

      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);">
        <div class="stat-card"><div class="stat-icon blue">👥</div>
          <div class="stat-value">${customers.length}</div><div class="stat-label">Total Member</div></div>
        <div class="stat-card"><div class="stat-icon yellow">⭐</div>
          <div class="stat-value">${totalPoin.toLocaleString('id-ID')}</div><div class="stat-label">Total Poin Aktif</div></div>
        <div class="stat-card"><div class="stat-icon green">💳</div>
          <div class="stat-value">${customers.filter(c=>c.points>=100).length}</div><div class="stat-label">Member Aktif (≥100 poin)</div></div>
      </div>

      <div class="search-bar">
        <div class="search-input-wrap">
          <span class="search-icon">🔍</span>
          <input type="text" class="form-control" id="cust-search"
            placeholder="Cari nama, telepon, email..."
            oninput="PelangganModule.onSearch(this.value)">
        </div>
      </div>

      <div id="customer-list">
        ${renderCustomerList(customers)}
      </div>

      <!-- Add/Edit Modal -->
      <div class="modal-overlay hidden" id="modal-customer">
        <div class="modal">
          <div class="modal-header">
            <span class="modal-title" id="cust-modal-title">➕ Tambah Member</span>
            <button class="modal-close" onclick="PelangganModule.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Nama Lengkap <span class="required">*</span></label>
              <input type="text" class="form-control" id="cust-name" placeholder="Nama pelanggan">
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">No. Telepon</label>
                <input type="text" class="form-control" id="cust-phone" placeholder="0812-xxx-xxxx">
              </div>
              <div class="form-group">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" id="cust-email">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Catatan</label>
              <textarea class="form-control" id="cust-notes" rows="2" placeholder="Catatan khusus..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="PelangganModule.closeModal()">Batal</button>
            <button class="btn btn-primary" onclick="PelangganModule.saveCustomer()">💾 Simpan</button>
          </div>
        </div>
      </div>

      <!-- History Modal -->
      <div class="modal-overlay hidden" id="modal-cust-history">
        <div class="modal modal-lg">
          <div class="modal-header">
            <span class="modal-title" id="cust-history-title">📋 Riwayat Belanja</span>
            <button class="modal-close" onclick="PelangganModule.closeHistoryModal()">✕</button>
          </div>
          <div class="modal-body" id="cust-history-body"></div>
        </div>
      </div>

      <!-- Redeem Points Modal -->
      <div class="modal-overlay hidden" id="modal-redeem">
        <div class="modal modal-sm">
          <div class="modal-header">
            <span class="modal-title">⭐ Tukar Poin</span>
            <button class="modal-close" onclick="PelangganModule.closeRedeemModal()">✕</button>
          </div>
          <div class="modal-body">
            <div id="redeem-info" style="padding:0.75rem; background:var(--bg-card); border-radius:var(--radius-md); margin-bottom:1rem;"></div>
            <div class="form-group">
              <label class="form-label">Jumlah Poin Ditukar</label>
              <input type="number" class="form-control" id="redeem-points" placeholder="0" min="0">
              <span class="form-hint">1 poin = Rp 1.000 diskon</span>
            </div>
            <div id="redeem-discount-preview" style="font-size:0.85rem; color:var(--accent-green);"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="PelangganModule.closeRedeemModal()">Batal</button>
            <button class="btn btn-gold" onclick="PelangganModule.confirmRedeem()">⭐ Tukar Poin</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderCustomerList(customers) {
    if (customers.length === 0) {
      return `<div class="empty-state"><div class="empty-state-icon">👥</div>
        <p class="empty-state-title">Belum ada member</p>
        <p>Daftarkan pelanggan untuk mendapatkan keuntungan program loyalitas</p></div>`;
    }

    return `<div class="table-wrapper">
      <table>
        <thead><tr>
          <th>Pelanggan</th>
          <th>Telepon</th>
          <th>Email</th>
          <th>Poin</th>
          <th>Bergabung</th>
          <th>Aksi</th>
        </tr></thead>
        <tbody>
          ${customers.map(c => {
            const level = c.points >= 500 ? { label:'🏆 Gold', cls:'badge-yellow' } :
                          c.points >= 200 ? { label:'🥈 Silver', cls:'badge-gray' } :
                          { label:'🥉 Bronze', cls:'badge-orange' };
            return `<tr>
              <td>
                <div style="display:flex; align-items:center; gap:0.75rem;">
                  <div style="width:36px; height:36px; border-radius:50%; background:var(--gradient-primary); display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.85rem; flex-shrink:0;">
                    ${c.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div class="td-bold">${c.name}</div>
                    <span class="badge ${level.cls}" style="font-size:0.6rem;">${level.label}</span>
                  </div>
                </div>
              </td>
              <td>${c.phone || '-'}</td>
              <td>${c.email || '-'}</td>
              <td>
                <div style="display:flex; align-items:center; gap:0.5rem;">
                  <span class="td-bold" style="color:var(--accent-yellow);">⭐ ${(c.points||0).toLocaleString('id-ID')}</span>
                </div>
              </td>
              <td>${c.joinDate ? new Date(c.joinDate).toLocaleDateString('id-ID') : '-'}</td>
              <td>
                <div style="display:flex; gap:4px; flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" onclick="PelangganModule.showHistory('${c.id}')">📋</button>
                  <button class="btn btn-gold btn-sm" onclick="PelangganModule.openRedeemModal('${c.id}')" title="Tukar Poin">⭐</button>
                  <button class="btn btn-secondary btn-sm btn-icon" onclick="PelangganModule.openEditModal('${c.id}')">✏️</button>
                  <button class="btn btn-ghost btn-sm btn-icon" onclick="PelangganModule.deleteCustomer('${c.id}')" style="color:var(--accent-red)">🗑️</button>
                </div>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
  }

  function init() {}

  function onSearch(val) {
    const q = val.toLowerCase();
    const customers = DB.getAll('customers').filter(c =>
      c.name.toLowerCase().includes(q) ||
      (c.phone || '').includes(q) ||
      (c.email || '').toLowerCase().includes(q)
    );
    const container = document.getElementById('customer-list');
    if (container) container.innerHTML = renderCustomerList(customers);
  }

  // ── CRUD ───────────────────────────────────────────────────────
  function openAddModal() {
    editingId = null;
    document.getElementById('cust-modal-title').textContent = '➕ Tambah Member';
    ['cust-name','cust-phone','cust-email','cust-notes'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.getElementById('modal-customer').classList.remove('hidden');
  }

  function openEditModal(id) {
    const c = DB.getById('customers', id);
    if (!c) return;
    editingId = id;
    document.getElementById('cust-modal-title').textContent = '✏️ Edit Member';
    document.getElementById('cust-name').value = c.name;
    document.getElementById('cust-phone').value = c.phone || '';
    document.getElementById('cust-email').value = c.email || '';
    document.getElementById('cust-notes').value = c.notes || '';
    document.getElementById('modal-customer').classList.remove('hidden');
  }

  function saveCustomer() {
    const name = document.getElementById('cust-name').value.trim();
    if (!name) { App.toast('Nama pelanggan wajib diisi', 'error'); return; }
    const data = {
      name,
      phone: document.getElementById('cust-phone').value.trim(),
      email: document.getElementById('cust-email').value.trim(),
      notes: document.getElementById('cust-notes').value.trim(),
    };
    const user = Auth.currentUser();
    if (editingId) {
      DB.update('customers', editingId, data);
      DB.logActivity(user.id, user.name, 'Edit Member', `Edit "${name}"`, 'blue');
      App.toast('Data member diupdate', 'success');
    } else {
      DB.insert('customers', { ...data, points: 0, joinDate: new Date().toISOString().split('T')[0] });
      DB.logActivity(user.id, user.name, 'Tambah Member', `Daftar member "${name}"`, 'green');
      App.toast('Member berhasil didaftarkan!', 'success');
    }
    closeModal();
    App.navigate('pelanggan');
  }

  function deleteCustomer(id) {
    const c = DB.getById('customers', id);
    if (!confirm(`Hapus member "${c?.name}"?`)) return;
    DB.remove('customers', id);
    App.toast('Member dihapus', 'success');
    App.navigate('pelanggan');
  }

  function closeModal() {
    document.getElementById('modal-customer').classList.add('hidden');
  }

  // ── History ────────────────────────────────────────────────────
  function showHistory(customerId) {
    const c = DB.getById('customers', customerId);
    if (!c) return;
    const txns = DB.getAll('transactions')
      .filter(t => t.customerId === customerId)
      .reverse()
      .slice(0, 20);

    document.getElementById('cust-history-title').textContent = `📋 Riwayat Belanja — ${c.name}`;
    const body = document.getElementById('cust-history-body');
    if (!body) return;

    const totalSpent = txns.reduce((s, t) => s + t.total, 0);

    if (txns.length === 0) {
      body.innerHTML = `<div class="empty-state"><p class="empty-state-title">Belum ada transaksi</p></div>`;
    } else {
      body.innerHTML = `
        <div style="display:flex; gap:1rem; margin-bottom:1.25rem; flex-wrap:wrap;">
          <div style="padding:0.75rem 1.25rem; background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius-md); text-align:center;">
            <div style="font-size:1.1rem; font-weight:800;">${txns.length}</div>
            <div style="font-size:0.7rem; color:var(--text-muted);">Total Transaksi</div>
          </div>
          <div style="padding:0.75rem 1.25rem; background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius-md); text-align:center;">
            <div style="font-size:1rem; font-weight:800; color:var(--accent-green);">Rp ${totalSpent.toLocaleString('id-ID')}</div>
            <div style="font-size:0.7rem; color:var(--text-muted);">Total Belanja</div>
          </div>
          <div style="padding:0.75rem 1.25rem; background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius-md); text-align:center;">
            <div style="font-size:1.1rem; font-weight:800; color:var(--accent-yellow);">⭐ ${c.points}</div>
            <div style="font-size:0.7rem; color:var(--text-muted);">Poin Saat Ini</div>
          </div>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>Tanggal</th><th>Items</th><th>Total</th><th>Pembayaran</th><th>Poin +</th></tr></thead>
            <tbody>
              ${txns.map(t => `<tr>
                <td>${new Date(t.date).toLocaleDateString('id-ID')}</td>
                <td>${(t.items||[]).length} item</td>
                <td class="td-bold">Rp ${Number(t.total).toLocaleString('id-ID')}</td>
                <td><span class="badge badge-blue">${t.paymentMethod}</span></td>
                <td style="color:var(--accent-yellow);">+${Math.floor(t.total/1000)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    }
    document.getElementById('modal-cust-history').classList.remove('hidden');
  }

  function closeHistoryModal() {
    document.getElementById('modal-cust-history').classList.add('hidden');
  }

  // ── Points Redeem ──────────────────────────────────────────────
  let redeemingId = null;

  function openRedeemModal(customerId) {
    const c = DB.getById('customers', customerId);
    if (!c) return;
    redeemingId = customerId;
    const info = document.getElementById('redeem-info');
    if (info) {
      info.innerHTML = `<div style="font-weight:700; font-size:0.9rem;">${c.name}</div>
        <div style="color:var(--accent-yellow); margin-top:4px;">⭐ ${c.points} poin tersedia</div>
        <div style="font-size:0.72rem; color:var(--text-muted); margin-top:2px;">= Rp ${(c.points * 1000).toLocaleString('id-ID')} nilai diskon</div>`;
    }
    const el = document.getElementById('redeem-points');
    if (el) { el.value = ''; el.max = c.points; }
    document.getElementById('redeem-discount-preview').textContent = '';
    document.getElementById('modal-redeem').classList.remove('hidden');

    el?.addEventListener('input', () => {
      const pts = parseInt(el.value) || 0;
      const discount = pts * 1000;
      const preview = document.getElementById('redeem-discount-preview');
      if (preview) preview.textContent = pts > 0 ? `= Rp ${discount.toLocaleString('id-ID')} diskon` : '';
    });
  }

  function confirmRedeem() {
    const c = DB.getById('customers', redeemingId);
    if (!c) return;
    const pts = parseInt(document.getElementById('redeem-points').value) || 0;
    if (pts <= 0) { App.toast('Masukkan jumlah poin', 'warning'); return; }
    if (pts > c.points) { App.toast('Poin tidak cukup!', 'error'); return; }
    DB.update('customers', redeemingId, { points: c.points - pts });
    const user = Auth.currentUser();
    DB.logActivity(user.id, user.name, 'Tukar Poin', `${c.name}: tukar ${pts} poin = Rp ${(pts*1000).toLocaleString('id-ID')}`, 'yellow');
    App.toast(`${pts} poin ditukar — diskon Rp ${(pts * 1000).toLocaleString('id-ID')}`, 'success');
    closeRedeemModal();
    App.navigate('pelanggan');
  }

  function closeRedeemModal() {
    document.getElementById('modal-redeem').classList.add('hidden');
    redeemingId = null;
  }

  return {
    render, init, onSearch,
    openAddModal, openEditModal, saveCustomer, deleteCustomer, closeModal,
    showHistory, closeHistoryModal,
    openRedeemModal, confirmRedeem, closeRedeemModal,
  };
})();
