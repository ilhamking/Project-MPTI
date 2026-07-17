/**
 * inventori.js — Modul Inventori
 * Features: CRUD produk, update stok otomatis, notifikasi stok menipis
 */

const InventoriModule = (() => {
  let currentPage = 1;
  const PAGE_SIZE = 12;
  let filterSearch = '';
  let filterCategory = '';
  let editingId = null;

  // ── Render ─────────────────────────────────────────────────────
  function render() {
    const lowStock = DB.getLowStockProducts();
    return `
      <div class="page-header">
        <div>
          <h2 class="page-title">📦 Inventori</h2>
          <p class="page-subtitle">Manajemen produk dan stok barang</p>
        </div>
        <button class="btn btn-primary" onclick="InventoriModule.openAddModal()">
          ➕ Tambah Produk
        </button>
      </div>

      ${lowStock.length > 0 ? `
        <div class="alert alert-warning" style="margin-bottom:1rem;">
          <span class="alert-icon">⚠️</span>
          <div class="alert-content">
            <div class="alert-title">Stok Menipis / Habis</div>
            <div>${lowStock.length} produk perlu segera direstok: ${lowStock.slice(0,3).map(p => `<b>${p.name}</b>`).join(', ')}${lowStock.length > 3 ? ` dan ${lowStock.length - 3} lainnya` : ''}</div>
          </div>
        </div>
      ` : ''}

      <!-- Stats -->
      <div class="stats-grid" style="grid-template-columns: repeat(4, 1fr);">
        ${renderStats()}
      </div>

      <!-- Search & Filter -->
      <div class="search-bar">
        <div class="search-input-wrap">
          <span class="search-icon">🔍</span>
          <input type="text" class="form-control" id="inv-search"
            placeholder="Cari produk..." value="${filterSearch}"
            oninput="InventoriModule.onSearch(this.value)">
        </div>
        <select class="form-control" id="inv-category" style="max-width:180px;"
          onchange="InventoriModule.onCategoryFilter(this.value)">
          <option value="">Semua Kategori</option>
        </select>
        <select class="form-control" id="inv-stock-filter" style="max-width:180px;"
          onchange="InventoriModule.onStockFilter(this.value)">
          <option value="">Semua Stok</option>
          <option value="low">⚠️ Stok Menipis</option>
          <option value="out">❌ Stok Habis</option>
        </select>
      </div>

      <!-- Product List -->
      <div id="inv-product-list"></div>
      <div id="inv-pagination"></div>

      <!-- Add/Edit Modal -->
      <div class="modal-overlay hidden" id="modal-product">
        <div class="modal modal-lg">
          <div class="modal-header">
            <span class="modal-title" id="modal-product-title">➕ Tambah Produk</span>
            <button class="modal-close" onclick="InventoriModule.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <form id="form-product" onsubmit="InventoriModule.saveProduct(event)">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Nama Produk <span class="required">*</span></label>
                  <input type="text" class="form-control" id="prod-name" required placeholder="Nama produk">
                </div>
                <div class="form-group">
                  <label class="form-label">Kategori <span class="required">*</span></label>
                  <input type="text" class="form-control" id="prod-category" required placeholder="Kategori" list="category-list">
                  <datalist id="category-list"></datalist>
                </div>
              </div>
              <div class="form-row col-3">
                <div class="form-group">
                  <label class="form-label">Harga Beli (HPP) <span class="required">*</span></label>
                  <div class="input-group">
                    <span class="input-prefix">Rp</span>
                    <input type="number" class="form-control" id="prod-buy-price" required min="0" placeholder="0">
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Harga Jual <span class="required">*</span></label>
                  <div class="input-group">
                    <span class="input-prefix">Rp</span>
                    <input type="number" class="form-control" id="prod-sell-price" required min="0" placeholder="0">
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Margin</label>
                  <input type="text" class="form-control" id="prod-margin" readonly placeholder="0%" style="color: var(--accent-green);">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Stok Awal <span class="required">*</span></label>
                  <input type="number" class="form-control" id="prod-stock" required min="0" placeholder="0">
                </div>
                <div class="form-group">
                  <label class="form-label">Stok Minimum <span class="required">*</span></label>
                  <input type="number" class="form-control" id="prod-min-stock" required min="0" placeholder="5">
                  <span class="form-hint">Peringatan jika stok di bawah angka ini</span>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Supplier</label>
                  <select class="form-control" id="prod-supplier">
                    <option value="">-- Pilih Supplier --</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Emoji / Ikon</label>
                  <input type="text" class="form-control" id="prod-emoji" placeholder="📦 (emoji produk)" maxlength="4">
                  <span class="form-hint">Fallback jika gambar tidak tersedia</span>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">URL / Path Gambar Produk</label>
                <div style="display:flex; gap:0.5rem; align-items:center;">
                  <input type="text" class="form-control" id="prod-image-url" placeholder="images/products/nama-produk.png atau https://..." oninput="InventoriModule.previewImage(this.value)">
                  <img id="prod-image-preview" src="" alt="preview" style="width:48px;height:48px;object-fit:contain;border-radius:8px;border:1px solid var(--border);background:#fff;padding:2px;display:none;">
                </div>
                <span class="form-hint">Opsional — path lokal atau URL gambar produk</span>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="InventoriModule.closeModal()">Batal</button>
            <button class="btn btn-primary" onclick="document.getElementById('form-product').requestSubmit()">
              💾 Simpan Produk
            </button>
          </div>
        </div>
      </div>

      <!-- Adjust Stock Modal -->
      <div class="modal-overlay hidden" id="modal-adjust-stock">
        <div class="modal modal-sm">
          <div class="modal-header">
            <span class="modal-title">🔧 Sesuaikan Stok</span>
            <button class="modal-close" onclick="InventoriModule.closeAdjustModal()">✕</button>
          </div>
          <div class="modal-body">
            <div id="adjust-product-info" style="margin-bottom:1rem; padding:0.75rem; background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border);"></div>
            <div class="form-group">
              <label class="form-label">Jenis Penyesuaian</label>
              <select class="form-control" id="adjust-type">
                <option value="set">Set ke nilai tertentu</option>
                <option value="add">Tambah stok</option>
                <option value="subtract">Kurangi stok</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Jumlah <span class="required">*</span></label>
              <input type="number" class="form-control" id="adjust-qty" min="0" placeholder="0">
            </div>
            <div class="form-group">
              <label class="form-label">Keterangan</label>
              <input type="text" class="form-control" id="adjust-note" placeholder="Alasan penyesuaian stok...">
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="InventoriModule.closeAdjustModal()">Batal</button>
            <button class="btn btn-primary" onclick="InventoriModule.saveAdjustStock()">✅ Simpan</button>
          </div>
        </div>
      </div>

      <!-- Delete Confirm Modal -->
      <div class="modal-overlay hidden" id="modal-delete-prod">
        <div class="modal modal-sm">
          <div class="modal-header">
            <span class="modal-title">🗑️ Hapus Produk</span>
            <button class="modal-close" onclick="InventoriModule.closeDeleteModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="alert alert-danger" style="margin-bottom: 1rem;">
              <span class="alert-icon">⚠️</span>
              <div>Apakah Anda yakin ingin menghapus produk <strong id="delete-prod-name"></strong>?<br>
              Tindakan ini tidak dapat dibatalkan.</div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="InventoriModule.closeDeleteModal()">Batal</button>
            <button class="btn btn-danger" onclick="InventoriModule.confirmDelete()">🗑️ Hapus</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderStats() {
    const products = DB.getAll('products');
    const totalProducts = products.length;
    const totalValue = products.reduce((s, p) => s + p.stock * p.buyPrice, 0);
    const lowStock = products.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
    const outOfStock = products.filter(p => p.stock === 0).length;

    return `
      <div class="stat-card">
        <div class="stat-icon blue">📦</div>
        <div class="stat-value">${totalProducts}</div>
        <div class="stat-label">Total Produk</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">💰</div>
        <div class="stat-value" style="font-size:1.1rem;">Rp ${(totalValue/1000000).toFixed(1)}jt</div>
        <div class="stat-label">Nilai Stok (HPP)</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon yellow">⚠️</div>
        <div class="stat-value">${lowStock}</div>
        <div class="stat-label">Stok Menipis</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">❌</div>
        <div class="stat-value">${outOfStock}</div>
        <div class="stat-label">Stok Habis</div>
      </div>
    `;
  }

  // ── Init ───────────────────────────────────────────────────────
  function init() {
    loadCategories();
    loadProducts();
    // Wire up margin calc
    const buyEl = document.getElementById('prod-buy-price');
    const sellEl = document.getElementById('prod-sell-price');
    if (buyEl) buyEl.addEventListener('input', updateMargin);
    if (sellEl) sellEl.addEventListener('input', updateMargin);
  }

  function loadCategories() {
    const products = DB.getAll('products');
    const cats = [...new Set(products.map(p => p.category))].sort();

    const sel = document.getElementById('inv-category');
    if (sel) {
      cats.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        sel.appendChild(opt);
      });
      if (filterCategory) sel.value = filterCategory;
    }

    // Datalist for form
    const dl = document.getElementById('category-list');
    if (dl) {
      dl.innerHTML = cats.map(c => `<option value="${c}">`).join('');
    }
  }

  function loadProducts() {
    let products = DB.getAll('products');
    if (filterSearch) {
      const q = filterSearch.toLowerCase();
      products = products.filter(p =>
        p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      );
    }
    if (filterCategory) products = products.filter(p => p.category === filterCategory);

    const stockFilter = document.getElementById('inv-stock-filter')?.value || '';
    if (stockFilter === 'low') products = products.filter(p => p.stock > 0 && p.stock <= p.minStock);
    if (stockFilter === 'out') products = products.filter(p => p.stock === 0);

    const totalPages = Math.ceil(products.length / PAGE_SIZE);
    currentPage = Math.min(currentPage, totalPages || 1);
    const paged = products.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    const container = document.getElementById('inv-product-list');
    if (!container) return;

    if (paged.length === 0) {
      container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📦</div>
        <p class="empty-state-title">Tidak ada produk</p>
        <p>Tambahkan produk baru untuk memulai</p></div>`;
      document.getElementById('inv-pagination').innerHTML = '';
      return;
    }

    container.innerHTML = `<div class="table-wrapper">
      <table>
        <thead><tr>
          <th>Produk</th>
          <th>Kategori</th>
          <th>Harga Beli</th>
          <th>Harga Jual</th>
          <th>Margin</th>
          <th>Stok</th>
          <th>Status</th>
          <th>Aksi</th>
        </tr></thead>
        <tbody>
          ${paged.map(p => {
            const margin = p.buyPrice > 0 ? Math.round((p.sellPrice - p.buyPrice) / p.buyPrice * 100) : 0;
            const stockStatus = p.stock === 0 ? 'badge-red' : p.stock <= p.minStock ? 'badge-yellow' : 'badge-green';
            const stockLabel = p.stock === 0 ? 'Habis' : p.stock <= p.minStock ? 'Menipis' : 'Tersedia';
            return `<tr>
              <td>
                <div style="display:flex; align-items:center; gap:0.5rem;">
                  ${p.imageUrl
                    ? `<img src="${p.imageUrl}" alt="${p.name}" style="width:36px;height:36px;object-fit:contain;border-radius:6px;background:#fff;padding:2px;" onerror="this.style.display='none'" />`
                    : `<span style="font-size:1.3rem;">${p.emoji || '📦'}</span>`
                  }
                  <div>
                    <div class="td-bold">${p.name}</div>
                    <div style="font-size:0.7rem; color:var(--text-muted);">Min: ${p.minStock}</div>
                  </div>
                </div>
              </td>
              <td><span class="badge badge-gray">${p.category}</span></td>
              <td>Rp ${Number(p.buyPrice).toLocaleString('id-ID')}</td>
              <td class="td-bold">Rp ${Number(p.sellPrice).toLocaleString('id-ID')}</td>
              <td><span style="color: ${margin >= 20 ? 'var(--accent-green)' : margin >= 10 ? 'var(--accent-yellow)' : 'var(--accent-red)'}">${margin}%</span></td>
              <td>
                <div style="display:flex; align-items:center; gap:0.5rem;">
                  <span class="td-bold">${p.stock}</span>
                  <div class="progress-bar" style="width:60px; flex-shrink:0;">
                    <div class="progress-fill ${p.stock === 0 ? 'red' : p.stock <= p.minStock ? 'yellow' : 'green'}"
                      style="width:${Math.min(100, p.minStock > 0 ? (p.stock / (p.minStock * 3)) * 100 : 100)}%"></div>
                  </div>
                </div>
              </td>
              <td><span class="badge ${stockStatus}">${stockLabel}</span></td>
              <td>
                <div style="display:flex; gap:4px;">
                  <button class="btn btn-secondary btn-sm btn-icon" onclick="InventoriModule.openEditModal('${p.id}')" title="Edit">✏️</button>
                  <button class="btn btn-outline btn-sm btn-icon" onclick="InventoriModule.openAdjustModal('${p.id}')" title="Sesuaikan Stok">🔧</button>
                  <button class="btn btn-ghost btn-sm btn-icon" onclick="InventoriModule.openDeleteModal('${p.id}')" title="Hapus" style="color:var(--accent-red)">🗑️</button>
                </div>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;

    // Pagination
    renderPagination(totalPages, products.length);
  }

  function renderPagination(totalPages, totalItems) {
    const pg = document.getElementById('inv-pagination');
    if (!pg || totalPages <= 1) { if (pg) pg.innerHTML = ''; return; }
    pg.innerHTML = `<div class="pagination">
      <button class="page-btn" onclick="InventoriModule.goPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>‹</button>
      ${Array.from({length: totalPages}, (_, i) => i + 1).map(p =>
        `<button class="page-btn ${p === currentPage ? 'active' : ''}" onclick="InventoriModule.goPage(${p})">${p}</button>`
      ).join('')}
      <button class="page-btn" onclick="InventoriModule.goPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>›</button>
    </div>
    <p style="text-align:center; font-size:0.72rem; color:var(--text-muted); margin-top:0.5rem;">${totalItems} produk ditemukan</p>`;
  }

  function goPage(page) {
    const products = DB.getAll('products');
    const totalPages = Math.ceil(products.length / PAGE_SIZE);
    currentPage = Math.max(1, Math.min(page, totalPages));
    loadProducts();
  }

  function onSearch(val) { filterSearch = val; currentPage = 1; loadProducts(); }
  function onCategoryFilter(val) { filterCategory = val; currentPage = 1; loadProducts(); }
  function onStockFilter() { currentPage = 1; loadProducts(); }

  // ── Add / Edit Modal ───────────────────────────────────────────
  function openAddModal() {
    editingId = null;
    document.getElementById('modal-product-title').textContent = '➕ Tambah Produk';
    document.getElementById('form-product').reset();
    document.getElementById('prod-margin').value = '';
    loadSuppliersInForm();
    document.getElementById('modal-product').classList.remove('hidden');
  }

  function openEditModal(id) {
    const p = DB.getById('products', id);
    if (!p) return;
    editingId = id;
    document.getElementById('modal-product-title').textContent = '✏️ Edit Produk';
    document.getElementById('prod-name').value = p.name;
    document.getElementById('prod-category').value = p.category;
    document.getElementById('prod-buy-price').value = p.buyPrice;
    document.getElementById('prod-sell-price').value = p.sellPrice;
    document.getElementById('prod-stock').value = p.stock;
    document.getElementById('prod-min-stock').value = p.minStock;
    document.getElementById('prod-emoji').value = p.emoji || '';
    const imgUrlInput = document.getElementById('prod-image-url');
    if (imgUrlInput) imgUrlInput.value = p.imageUrl || '';
    InventoriModule.previewImage(p.imageUrl || '');
    loadSuppliersInForm(p.supplierId);
    updateMargin();
    document.getElementById('modal-product').classList.remove('hidden');
  }

  function loadSuppliersInForm(selectedId = '') {
    const suppliers = DB.getAll('suppliers');
    const sel = document.getElementById('prod-supplier');
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Pilih Supplier --</option>' +
      suppliers.map(s => `<option value="${s.id}" ${s.id === selectedId ? 'selected' : ''}>${s.name}</option>`).join('');
  }

  function previewImage(url) {
    const preview = document.getElementById('prod-image-preview');
    if (!preview) return;
    if (url) {
      preview.src = url;
      preview.style.display = 'block';
      preview.onerror = () => { preview.style.display = 'none'; };
    } else {
      preview.style.display = 'none';
    }
  }

  function updateMargin() {
    const buy = parseFloat(document.getElementById('prod-buy-price')?.value) || 0;
    const sell = parseFloat(document.getElementById('prod-sell-price')?.value) || 0;
    const margin = buy > 0 ? Math.round((sell - buy) / buy * 100) : 0;
    const el = document.getElementById('prod-margin');
    if (el) {
      el.value = `${margin}%`;
      el.style.color = margin >= 20 ? 'var(--accent-green)' : margin >= 10 ? 'var(--accent-yellow)' : 'var(--accent-red)';
    }
  }

  function saveProduct(e) {
    e.preventDefault();
    const user = Auth.currentUser();
    const data = {
      name: document.getElementById('prod-name').value.trim(),
      category: document.getElementById('prod-category').value.trim(),
      buyPrice: parseFloat(document.getElementById('prod-buy-price').value) || 0,
      sellPrice: parseFloat(document.getElementById('prod-sell-price').value) || 0,
      stock: parseInt(document.getElementById('prod-stock').value) || 0,
      minStock: parseInt(document.getElementById('prod-min-stock').value) || 5,
      supplierId: document.getElementById('prod-supplier').value || '',
      emoji: document.getElementById('prod-emoji').value.trim() || '📦',
      imageUrl: document.getElementById('prod-image-url')?.value.trim() || '',
    };

    if (data.sellPrice < data.buyPrice) {
      App.toast('Harga jual tidak boleh lebih kecil dari harga beli!', 'warning'); return;
    }

    if (editingId) {
      DB.update('products', editingId, data);
      DB.logActivity(user.id, user.name, 'Edit Produk', `Edit produk "${data.name}"`, 'blue');
      App.toast(`Produk "${data.name}" berhasil diupdate`, 'success');
    } else {
      DB.insert('products', data);
      DB.logActivity(user.id, user.name, 'Tambah Produk', `Tambah produk "${data.name}"`, 'green');
      App.toast(`Produk "${data.name}" berhasil ditambahkan`, 'success');
    }
    closeModal();
    App.navigate('inventori');
  }

  function closeModal() {
    document.getElementById('modal-product').classList.add('hidden');
  }

  // ── Adjust Stock ───────────────────────────────────────────────
  let adjustingId = null;

  function openAdjustModal(id) {
    adjustingId = id;
    const p = DB.getById('products', id);
    if (!p) return;
    const info = document.getElementById('adjust-product-info');
    if (info) {
      info.innerHTML = `<div style="display:flex; align-items:center; gap:0.75rem;">
        ${p.imageUrl
          ? `<img src="${p.imageUrl}" alt="${p.name}" style="width:48px;height:48px;object-fit:contain;border-radius:8px;background:#fff;padding:2px;" onerror="this.outerHTML='<span style=font-size:2rem>'+'${p.emoji || '📦'}'+'</span>'" />`
          : `<span style="font-size:2rem;">${p.emoji || '📦'}</span>`
        }
        <div>
          <div style="font-weight:700;">${p.name}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">Stok saat ini: <b style="color:var(--text-primary);">${p.stock}</b> | Min: ${p.minStock}</div>
        </div>
      </div>`;
    }
    document.getElementById('adjust-qty').value = '';
    document.getElementById('adjust-note').value = '';
    document.getElementById('adjust-type').value = 'set';
    document.getElementById('modal-adjust-stock').classList.remove('hidden');
  }

  function saveAdjustStock() {
    const p = DB.getById('products', adjustingId);
    if (!p) return;
    const type = document.getElementById('adjust-type').value;
    const qty = parseInt(document.getElementById('adjust-qty').value) || 0;
    const note = document.getElementById('adjust-note').value;
    const user = Auth.currentUser();

    let newStock = p.stock;
    if (type === 'set') newStock = qty;
    else if (type === 'add') newStock = p.stock + qty;
    else if (type === 'subtract') newStock = Math.max(0, p.stock - qty);

    DB.update('products', adjustingId, { stock: newStock });
    DB.logActivity(user.id, user.name, 'Sesuaikan Stok', `"${p.name}": ${p.stock} → ${newStock}${note ? ' (' + note + ')' : ''}`, 'yellow');
    App.toast(`Stok "${p.name}" diubah ke ${newStock}`, 'success');
    closeAdjustModal();
    App.navigate('inventori');
    App.updateLowStockBadge();
  }

  function closeAdjustModal() {
    document.getElementById('modal-adjust-stock').classList.add('hidden');
    adjustingId = null;
  }

  // ── Delete ─────────────────────────────────────────────────────
  let deletingId = null;

  function openDeleteModal(id) {
    deletingId = id;
    const p = DB.getById('products', id);
    if (!p) return;
    document.getElementById('delete-prod-name').textContent = p.name;
    document.getElementById('modal-delete-prod').classList.remove('hidden');
  }

  function confirmDelete() {
    if (!deletingId) return;
    const p = DB.getById('products', deletingId);
    DB.remove('products', deletingId);
    const user = Auth.currentUser();
    DB.logActivity(user.id, user.name, 'Hapus Produk', `Hapus produk "${p?.name}"`, 'red');
    App.toast(`Produk "${p?.name}" berhasil dihapus`, 'success');
    closeDeleteModal();
    App.navigate('inventori');
    App.updateLowStockBadge();
  }

  function closeDeleteModal() {
    document.getElementById('modal-delete-prod').classList.add('hidden');
    deletingId = null;
  }

  return {
    render, init, loadProducts,
    onSearch, onCategoryFilter, onStockFilter, goPage,
    openAddModal, openEditModal, closeModal, saveProduct,
    openAdjustModal, saveAdjustStock, closeAdjustModal,
    openDeleteModal, confirmDelete, closeDeleteModal,
    previewImage,
  };
})();
