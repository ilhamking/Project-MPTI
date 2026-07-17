/**
 * pembelian.js — Modul Pembelian
 * Features: CRUD supplier, pencatatan pembelian barang, update stok otomatis
 */

const PembelianModule = (() => {
  let activeTab = 'pembelian';
  let editingSupplierId = null;

  // ── Render ─────────────────────────────────────────────────────
  function render() {
    return `
      <div class="page-header">
        <div>
          <h2 class="page-title">🏭 Pembelian</h2>
          <p class="page-subtitle">Manajemen supplier dan pembelian barang</p>
        </div>
        <div class="flex gap-1">
          <button class="btn btn-primary" onclick="PembelianModule.openAddPurchaseModal()" id="btn-add-purchase" ${activeTab !== 'pembelian' ? 'style="display:none"' : ''}>
            ➕ Catat Pembelian
          </button>
          <button class="btn btn-secondary" onclick="PembelianModule.openAddSupplierModal()" id="btn-add-supplier" ${activeTab !== 'supplier' ? 'style="display:none"' : ''}>
            ➕ Tambah Supplier
          </button>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${activeTab === 'pembelian' ? 'active' : ''}" onclick="PembelianModule.switchTab('pembelian')">📋 Riwayat Pembelian</button>
        <button class="tab-btn ${activeTab === 'supplier' ? 'active' : ''}" onclick="PembelianModule.switchTab('supplier')">🏭 Data Supplier</button>
      </div>

      <div class="tab-panel ${activeTab === 'pembelian' ? 'active' : ''}" id="tab-pembelian">
        ${renderPurchaseList()}
      </div>
      <div class="tab-panel ${activeTab === 'supplier' ? 'active' : ''}" id="tab-supplier">
        ${renderSupplierList()}
      </div>

      <!-- Add Purchase Modal -->
      <div class="modal-overlay hidden" id="modal-add-purchase">
        <div class="modal modal-xl">
          <div class="modal-header">
            <span class="modal-title">➕ Catat Pembelian Barang</span>
            <button class="modal-close" onclick="PembelianModule.closeAddPurchaseModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Supplier <span class="required">*</span></label>
                <select class="form-control" id="purchase-supplier">
                  <option value="">-- Pilih Supplier --</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Tanggal Pembelian <span class="required">*</span></label>
                <input type="datetime-local" class="form-control" id="purchase-date">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">No. Faktur / Referensi</label>
              <input type="text" class="form-control" id="purchase-ref" placeholder="Opsional">
            </div>

            <div class="divider"></div>

            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.75rem;">
              <label class="form-label" style="margin:0;">Daftar Barang Masuk</label>
              <button class="btn btn-secondary btn-sm" onclick="PembelianModule.addPurchaseItem()">➕ Tambah Baris</button>
            </div>
            <div id="purchase-items-container">
              <div class="table-wrapper" style="margin-bottom:0.5rem;">
                <table>
                  <thead><tr>
                    <th>Produk</th>
                    <th>Jumlah</th>
                    <th>Harga Beli (per unit)</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr></thead>
                  <tbody id="purchase-items-body"></tbody>
                </table>
              </div>
            </div>
            <div style="text-align:right; margin-top:0.75rem;">
              <span style="font-size:0.85rem; color:var(--text-muted);">Total Pembelian:</span>
              <span id="purchase-total" style="font-size:1.1rem; font-weight:800; color:var(--accent-blue); margin-left:0.5rem;">Rp 0</span>
            </div>
            <div class="form-group" style="margin-top:1rem;">
              <label class="form-label">Catatan</label>
              <textarea class="form-control" id="purchase-notes" placeholder="Catatan pembelian..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="PembelianModule.closeAddPurchaseModal()">Batal</button>
            <button class="btn btn-primary" onclick="PembelianModule.savePurchase()">💾 Simpan & Update Stok</button>
          </div>
        </div>
      </div>

      <!-- Supplier Modal -->
      <div class="modal-overlay hidden" id="modal-supplier">
        <div class="modal">
          <div class="modal-header">
            <span class="modal-title" id="supplier-modal-title">➕ Tambah Supplier</span>
            <button class="modal-close" onclick="PembelianModule.closeSupplierModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Nama Supplier <span class="required">*</span></label>
              <input type="text" class="form-control" id="supp-name" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">No. Telepon</label>
                <input type="text" class="form-control" id="supp-phone" placeholder="0812-xxx-xxxx">
              </div>
              <div class="form-group">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" id="supp-email">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Alamat</label>
              <textarea class="form-control" id="supp-address" rows="2"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="PembelianModule.closeSupplierModal()">Batal</button>
            <button class="btn btn-primary" onclick="PembelianModule.saveSupplier()">💾 Simpan</button>
          </div>
        </div>
      </div>

      <!-- Purchase Detail Modal -->
      <div class="modal-overlay hidden" id="modal-purchase-detail">
        <div class="modal modal-lg">
          <div class="modal-header">
            <span class="modal-title">📋 Detail Pembelian</span>
            <button class="modal-close" onclick="PembelianModule.closePurchaseDetail()">✕</button>
          </div>
          <div class="modal-body" id="purchase-detail-body"></div>
        </div>
      </div>
    `;
  }

  function renderPurchaseList() {
    const purchases = DB.getAll('purchases').reverse();
    if (purchases.length === 0) {
      return `<div class="empty-state"><div class="empty-state-icon">📋</div>
        <p class="empty-state-title">Belum ada pembelian</p>
        <p>Klik "Catat Pembelian" untuk mencatat barang masuk dari supplier</p></div>`;
    }

    const totalThisMonth = purchases
      .filter(p => new Date(p.date).getMonth() === new Date().getMonth())
      .reduce((s, p) => s + (p.totalCost || 0), 0);

    return `
      <div class="stats-grid" style="grid-template-columns: repeat(3,1fr); margin-bottom: 1rem;">
        <div class="stat-card">
          <div class="stat-icon blue">📋</div>
          <div class="stat-value">${purchases.length}</div>
          <div class="stat-label">Total Transaksi</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon green">💰</div>
          <div class="stat-value" style="font-size:1rem;">Rp ${(totalThisMonth/1000000).toFixed(1)}jt</div>
          <div class="stat-label">Pembelian Bulan Ini</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple">🏭</div>
          <div class="stat-value">${DB.getAll('suppliers').length}</div>
          <div class="stat-label">Total Supplier</div>
        </div>
      </div>
      <div class="table-wrapper">
        <table>
          <thead><tr>
            <th>Tanggal</th>
            <th>Supplier</th>
            <th>No. Referensi</th>
            <th>Items</th>
            <th>Total</th>
            <th>Aksi</th>
          </tr></thead>
          <tbody>
            ${purchases.map(p => {
              const supp = DB.getById('suppliers', p.supplierId);
              return `<tr>
                <td>${new Date(p.date).toLocaleDateString('id-ID')}</td>
                <td class="td-bold">${supp?.name || '-'}</td>
                <td class="td-mono">${p.ref || '-'}</td>
                <td>${(p.items || []).length} item</td>
                <td class="td-bold">Rp ${Number(p.totalCost || 0).toLocaleString('id-ID')}</td>
                <td>
                  <button class="btn btn-secondary btn-sm" onclick="PembelianModule.showPurchaseDetail('${p.id}')">👁️ Detail</button>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderSupplierList() {
    const suppliers = DB.getAll('suppliers');
    if (suppliers.length === 0) {
      return `<div class="empty-state"><div class="empty-state-icon">🏭</div>
        <p class="empty-state-title">Belum ada supplier</p>
        <p>Tambahkan data supplier untuk mencatat pembelian</p></div>`;
    }

    return `<div class="table-wrapper">
      <table>
        <thead><tr>
          <th>Nama Supplier</th>
          <th>Telepon</th>
          <th>Email</th>
          <th>Alamat</th>
          <th>Aksi</th>
        </tr></thead>
        <tbody>
          ${suppliers.map(s => `<tr>
            <td class="td-bold">🏭 ${s.name}</td>
            <td>${s.phone || '-'}</td>
            <td>${s.email || '-'}</td>
            <td style="max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${s.address || '-'}</td>
            <td>
              <div style="display:flex; gap:4px;">
                <button class="btn btn-secondary btn-sm btn-icon" onclick="PembelianModule.editSupplier('${s.id}')" title="Edit">✏️</button>
                <button class="btn btn-ghost btn-sm btn-icon" onclick="PembelianModule.deleteSupplier('${s.id}')" title="Hapus" style="color:var(--accent-red)">🗑️</button>
              </div>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  }

  function init() {}

  function switchTab(tab) {
    activeTab = tab;
    App.navigate('pembelian');
  }

  // ── Supplier CRUD ──────────────────────────────────────────────
  function openAddSupplierModal() {
    editingSupplierId = null;
    document.getElementById('supplier-modal-title').textContent = '➕ Tambah Supplier';
    ['supp-name','supp-phone','supp-email','supp-address'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.getElementById('modal-supplier').classList.remove('hidden');
  }

  function editSupplier(id) {
    const s = DB.getById('suppliers', id);
    if (!s) return;
    editingSupplierId = id;
    document.getElementById('supplier-modal-title').textContent = '✏️ Edit Supplier';
    document.getElementById('supp-name').value = s.name;
    document.getElementById('supp-phone').value = s.phone || '';
    document.getElementById('supp-email').value = s.email || '';
    document.getElementById('supp-address').value = s.address || '';
    document.getElementById('modal-supplier').classList.remove('hidden');
  }

  function saveSupplier() {
    const name = document.getElementById('supp-name').value.trim();
    if (!name) { App.toast('Nama supplier wajib diisi', 'error'); return; }
    const data = {
      name,
      phone: document.getElementById('supp-phone').value.trim(),
      email: document.getElementById('supp-email').value.trim(),
      address: document.getElementById('supp-address').value.trim(),
    };
    const user = Auth.currentUser();
    if (editingSupplierId) {
      DB.update('suppliers', editingSupplierId, data);
      DB.logActivity(user.id, user.name, 'Edit Supplier', `Edit "${name}"`, 'blue');
      App.toast('Supplier diupdate', 'success');
    } else {
      DB.insert('suppliers', data);
      DB.logActivity(user.id, user.name, 'Tambah Supplier', `Tambah "${name}"`, 'green');
      App.toast('Supplier ditambahkan', 'success');
    }
    closeSupplierModal();
    App.navigate('pembelian');
  }

  function deleteSupplier(id) {
    const s = DB.getById('suppliers', id);
    if (!s) return;
    if (!confirm(`Hapus supplier "${s.name}"?`)) return;
    DB.remove('suppliers', id);
    const user = Auth.currentUser();
    DB.logActivity(user.id, user.name, 'Hapus Supplier', `Hapus "${s.name}"`, 'red');
    App.toast('Supplier dihapus', 'success');
    App.navigate('pembelian');
  }

  function closeSupplierModal() {
    document.getElementById('modal-supplier').classList.add('hidden');
  }

  // ── Purchase ───────────────────────────────────────────────────
  let purchaseItems = [];

  function openAddPurchaseModal() {
    purchaseItems = [];
    loadSuppliersInPurchase();
    const dateEl = document.getElementById('purchase-date');
    if (dateEl) {
      const now = new Date();
      now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      dateEl.value = now.toISOString().slice(0, 16);
    }
    document.getElementById('purchase-ref').value = '';
    document.getElementById('purchase-notes').value = '';
    renderPurchaseItems();
    addPurchaseItem(); // start with 1 row
    document.getElementById('modal-add-purchase').classList.remove('hidden');
  }

  function loadSuppliersInPurchase() {
    const suppliers = DB.getAll('suppliers');
    const sel = document.getElementById('purchase-supplier');
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Pilih Supplier --</option>' +
      suppliers.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  }

  function addPurchaseItem() {
    const products = DB.getAll('products');
    purchaseItems.push({ productId: '', qty: 1, buyPrice: 0 });
    renderPurchaseItems();
  }

  function removePurchaseItem(idx) {
    purchaseItems.splice(idx, 1);
    renderPurchaseItems();
  }

  function updatePurchaseItem(idx, field, value) {
    purchaseItems[idx][field] = field === 'productId' ? value : (parseFloat(value) || 0);
    if (field === 'productId' && value) {
      const p = DB.getById('products', value);
      if (p) purchaseItems[idx].buyPrice = p.buyPrice;
    }
    renderPurchaseItems();
  }

  function renderPurchaseItems() {
    const products = DB.getAll('products');
    const tbody = document.getElementById('purchase-items-body');
    if (!tbody) return;
    tbody.innerHTML = purchaseItems.map((item, idx) => `
      <tr>
        <td>
          <select class="form-control" style="min-width:180px;"
            onchange="PembelianModule.updatePurchaseItem(${idx}, 'productId', this.value)">
            <option value="">-- Pilih Produk --</option>
            ${products.map(p => `<option value="${p.id}" ${p.id === item.productId ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </td>
        <td><input type="number" class="form-control" value="${item.qty}" min="1" style="width:80px;"
          onchange="PembelianModule.updatePurchaseItem(${idx}, 'qty', this.value)"></td>
        <td><input type="number" class="form-control" value="${item.buyPrice}" min="0" style="width:130px;"
          onchange="PembelianModule.updatePurchaseItem(${idx}, 'buyPrice', this.value)"></td>
        <td class="td-bold">Rp ${Number(item.qty * item.buyPrice).toLocaleString('id-ID')}</td>
        <td><button class="btn btn-ghost btn-sm btn-icon" style="color:var(--accent-red)"
          onclick="PembelianModule.removePurchaseItem(${idx})">✕</button></td>
      </tr>
    `).join('');

    const total = purchaseItems.reduce((s, i) => s + i.qty * i.buyPrice, 0);
    const totalEl = document.getElementById('purchase-total');
    if (totalEl) totalEl.textContent = 'Rp ' + total.toLocaleString('id-ID');
  }

  function savePurchase() {
    const supplierId = document.getElementById('purchase-supplier').value;
    const date = document.getElementById('purchase-date').value;
    if (!supplierId) { App.toast('Pilih supplier terlebih dahulu', 'error'); return; }
    if (purchaseItems.length === 0 || purchaseItems.every(i => !i.productId)) {
      App.toast('Tambahkan minimal 1 produk', 'error'); return;
    }
    const validItems = purchaseItems.filter(i => i.productId && i.qty > 0);
    if (validItems.length === 0) { App.toast('Item tidak valid', 'error'); return; }

    const totalCost = validItems.reduce((s, i) => s + i.qty * i.buyPrice, 0);
    const user = Auth.currentUser();
    const purchase = DB.insert('purchases', {
      supplierId,
      date: date ? new Date(date).toISOString() : new Date().toISOString(),
      ref: document.getElementById('purchase-ref').value.trim(),
      items: validItems,
      totalCost,
      notes: document.getElementById('purchase-notes').value.trim(),
    });

    // Update stock
    validItems.forEach(item => {
      DB.increaseStock(item.productId, item.qty);
      if (item.buyPrice > 0) {
        DB.update('products', item.productId, { buyPrice: item.buyPrice });
      }
    });

    DB.logActivity(user.id, user.name, 'Pembelian Barang', `${validItems.length} item — Rp ${totalCost.toLocaleString('id-ID')}`, 'purple');
    App.toast('Pembelian dicatat & stok diupdate', 'success');
    closeAddPurchaseModal();
    activeTab = 'pembelian';
    App.navigate('pembelian');
    App.updateLowStockBadge();
  }

  function closeAddPurchaseModal() {
    document.getElementById('modal-add-purchase').classList.add('hidden');
    purchaseItems = [];
  }

  function showPurchaseDetail(id) {
    const p = DB.getById('purchases', id);
    if (!p) return;
    const supp = DB.getById('suppliers', p.supplierId);
    const body = document.getElementById('purchase-detail-body');
    if (!body) return;
    body.innerHTML = `
      <div class="form-row" style="margin-bottom:1rem;">
        <div><label class="form-label">Supplier</label><div class="td-bold">${supp?.name || '-'}</div></div>
        <div><label class="form-label">Tanggal</label><div>${new Date(p.date).toLocaleDateString('id-ID')}</div></div>
        <div><label class="form-label">Referensi</label><div class="td-mono">${p.ref || '-'}</div></div>
      </div>
      <div class="table-wrapper">
        <table>
          <thead><tr><th>Produk</th><th>Jumlah</th><th>Harga Beli</th><th>Subtotal</th></tr></thead>
          <tbody>
            ${(p.items || []).map(item => {
              const prod = DB.getById('products', item.productId);
              return `<tr>
                <td>${prod?.name || item.productId}</td>
                <td>${item.qty}</td>
                <td>Rp ${Number(item.buyPrice).toLocaleString('id-ID')}</td>
                <td class="td-bold">Rp ${Number(item.qty * item.buyPrice).toLocaleString('id-ID')}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      <div style="text-align:right; margin-top:1rem;">
        <span style="font-size:1rem; font-weight:800;">Total: Rp ${Number(p.totalCost||0).toLocaleString('id-ID')}</span>
      </div>
      ${p.notes ? `<div style="margin-top:1rem; padding:0.75rem; background:var(--bg-card); border-radius:var(--radius-md);">📝 ${p.notes}</div>` : ''}
    `;
    document.getElementById('modal-purchase-detail').classList.remove('hidden');
  }

  function closePurchaseDetail() {
    document.getElementById('modal-purchase-detail').classList.add('hidden');
  }

  return {
    render, init, switchTab,
    openAddSupplierModal, editSupplier, saveSupplier, deleteSupplier, closeSupplierModal,
    openAddPurchaseModal, addPurchaseItem, removePurchaseItem, updatePurchaseItem,
    savePurchase, closeAddPurchaseModal,
    showPurchaseDetail, closePurchaseDetail,
  };
})();
