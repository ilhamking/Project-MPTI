/**
 * kasir.js — Modul POS / Kasir
 * Features: Input transaksi, hitung total & kembalian, cetak struk, metode pembayaran
 */

const KasirModule = (() => {
  let cart = [];
  let selectedPaymentMethod = 'tunai';
  let selectedCustomer = null;
  let appliedDiscount = 0;
  let appliedDiscountType = 'nominal'; // 'nominal' | 'percent'

  // ── Render ─────────────────────────────────────────────────────
  function render() {
    const settings = DB.getSettings();
    return `
      <div class="page-header">
        <div>
          <h2 class="page-title">🛒 Kasir / POS</h2>
          <p class="page-subtitle">Input transaksi penjualan</p>
        </div>
        <div class="flex gap-1">
          <button class="btn btn-secondary btn-sm" onclick="KasirModule.showHistory()">
            📋 Riwayat Transaksi
          </button>
        </div>
      </div>

      <div class="grid-pos">
        <!-- LEFT: Products -->
        <div class="pos-left">
          <!-- Search & Filter -->
          <div class="card" style="padding: 0.875rem;">
            <div class="search-bar" style="margin:0; gap: 0.5rem;">
              <div class="search-input-wrap" style="flex: 1;">
                <span class="search-icon">🔍</span>
                <input type="text" class="form-control" id="pos-search"
                  placeholder="Cari produk (nama / kategori)..."
                  oninput="KasirModule.filterProducts(this.value)">
              </div>
              <select class="form-control" id="pos-category" style="max-width: 160px;"
                onchange="KasirModule.filterByCategory(this.value)">
                <option value="">Semua Kategori</option>
              </select>
            </div>
          </div>

          <!-- Product Grid -->
          <div class="card" style="flex:1; overflow:hidden; padding: 1rem; display:flex; flex-direction:column;">
            <div id="pos-product-grid" class="product-grid" style="flex:1; overflow-y:auto;"></div>
          </div>
        </div>

        <!-- RIGHT: Cart -->
        <div class="pos-right">
          <!-- Cart Header -->
          <div class="cart-header">
            <div class="cart-header-title">
              <span>🧾 Keranjang Belanja</span>
              <button class="btn btn-ghost btn-sm" onclick="KasirModule.clearCart()" style="padding: 2px 8px; font-size: 0.7rem; color: var(--accent-red);">
                🗑️ Kosongkan
              </button>
            </div>
            <!-- Customer select -->
            <div style="margin-top: 0.5rem;">
              <select class="form-control" id="pos-customer" style="font-size: 0.78rem;"
                onchange="KasirModule.selectCustomer(this.value)">
                <option value="">👤 Pelanggan Umum</option>
              </select>
            </div>
          </div>

          <!-- Cart Items -->
          <div class="cart-items" id="pos-cart-items">
            <div class="empty-state" style="padding: 2rem 1rem;">
              <div class="empty-state-icon">🛒</div>
              <p class="empty-state-title">Keranjang Kosong</p>
              <p style="font-size:0.75rem;">Pilih produk untuk menambahkan ke keranjang</p>
            </div>
          </div>

          <!-- Cart Summary -->
          <div class="cart-summary">
            <!-- Discount -->
            <div class="flex gap-1 items-center" style="margin-bottom: 0.75rem;">
              <div class="input-group" style="flex:1;">
                <span class="input-prefix">🏷️ Diskon</span>
                <input type="number" class="form-control" id="pos-discount" placeholder="0"
                  min="0" oninput="KasirModule.applyDiscount()"
                  style="font-size: 0.8rem;">
              </div>
              <select class="form-control" id="pos-discount-type" style="max-width:80px; font-size:0.75rem;"
                onchange="KasirModule.applyDiscount()">
                <option value="nominal">Rp</option>
                <option value="percent">%</option>
              </select>
            </div>

            <!-- Summary rows -->
            <div class="cart-summary-row">
              <span>Subtotal</span>
              <span id="pos-subtotal">Rp 0</span>
            </div>
            <div class="cart-summary-row">
              <span>Diskon</span>
              <span id="pos-discount-display" style="color: var(--accent-green);">- Rp 0</span>
            </div>
            <div class="cart-summary-row total">
              <span>TOTAL</span>
              <span id="pos-total">Rp 0</span>
            </div>

            <!-- Payment Method -->
            <div class="payment-methods">
              <button class="payment-method-btn active" id="pm-tunai" onclick="KasirModule.setPayment('tunai', this)">
                <span class="pm-icon">💵</span>
                <span>Tunai</span>
              </button>
              <button class="payment-method-btn" id="pm-transfer" onclick="KasirModule.setPayment('transfer', this)">
                <span class="pm-icon">🏦</span>
                <span>Transfer</span>
              </button>
              <button class="payment-method-btn" id="pm-qris" onclick="KasirModule.setPayment('qris', this)">
                <span class="pm-icon">📱</span>
                <span>QRIS</span>
              </button>
            </div>

            <!-- Cash Input (for tunai) -->
            <div id="pos-cash-section">
              <div class="input-group" style="margin-bottom: 0.5rem;">
                <span class="input-prefix">💰 Bayar</span>
                <input type="number" class="form-control" id="pos-cash-input"
                  placeholder="Nominal pembayaran" min="0"
                  oninput="KasirModule.calcChange()"
                  style="font-size: 0.9rem; font-weight: 600;">
              </div>
              <!-- Quick cash buttons -->
              <div class="flex gap-1" style="flex-wrap:wrap; margin-bottom: 0.5rem;" id="quick-cash-btns"></div>
              <div class="cart-summary-row change">
                <span>💸 Kembalian</span>
                <span id="pos-change">Rp 0</span>
              </div>
            </div>

            <!-- Checkout -->
            <button class="btn btn-success w-full btn-lg" style="margin-top: 0.75rem;"
              onclick="KasirModule.checkout()" id="btn-checkout">
              ✅ Proses Pembayaran
            </button>
          </div>
        </div>
      </div>

      <!-- Receipt Modal -->
      <div class="modal-overlay hidden" id="modal-receipt">
        <div class="modal modal-sm">
          <div class="modal-header">
            <span class="modal-title">🧾 Transaksi Berhasil</span>
            <button class="modal-close" onclick="KasirModule.closeReceipt()">✕</button>
          </div>
          <div class="modal-body" id="receipt-modal-body"></div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="KasirModule.closeReceipt()">Tutup</button>
            <button class="btn btn-primary" onclick="KasirModule.printReceipt()">🖨️ Cetak Struk</button>
          </div>
        </div>
      </div>

      <!-- History Modal -->
      <div class="modal-overlay hidden" id="modal-txn-history">
        <div class="modal modal-xl">
          <div class="modal-header">
            <span class="modal-title">📋 Riwayat Transaksi Hari Ini</span>
            <button class="modal-close" onclick="KasirModule.closeHistory()">✕</button>
          </div>
          <div class="modal-body" id="txn-history-body"></div>
        </div>
      </div>
    `;
  }

  // ── Init ───────────────────────────────────────────────────────
  function init() {
    loadCategories();
    loadProducts('', '');
    loadCustomers();
    updateCartUI();
    generateQuickCash();
  }

  function loadCategories() {
    const products = DB.getAll('products');
    const cats = [...new Set(products.map(p => p.category))].sort();
    const sel = document.getElementById('pos-category');
    if (!sel) return;
    cats.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      sel.appendChild(opt);
    });
  }

  function loadCustomers() {
    const customers = DB.getAll('customers');
    const sel = document.getElementById('pos-customer');
    if (!sel) return;
    customers.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.name} (Poin: ${c.points})`;
      sel.appendChild(opt);
    });
    if (selectedCustomer) sel.value = selectedCustomer;
  }

  // ── Products ───────────────────────────────────────────────────
  function loadProducts(search, category) {
    let products = DB.getAll('products');
    if (search) {
      const q = search.toLowerCase();
      products = products.filter(p =>
        p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      );
    }
    if (category) products = products.filter(p => p.category === category);

    const grid = document.getElementById('pos-product-grid');
    if (!grid) return;

    if (products.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1; padding:3rem 1rem;">
        <div class="empty-state-icon">📦</div>
        <p class="empty-state-title">Produk tidak ditemukan</p>
      </div>`;
      return;
    }

    grid.innerHTML = products.map(p => `
      <div class="product-card ${p.stock === 0 ? 'out-of-stock' : ''}"
        onclick="KasirModule.addToCart('${p.id}')" title="${p.name}">
        <div class="product-card-img-wrap">
          ${p.imageUrl
            ? `<img src="${p.imageUrl}" alt="${p.name}" class="product-card-img" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" /><span class="product-card-emoji" style="display:none">${p.emoji || '📦'}</span>`
            : `<span class="product-card-emoji">${p.emoji || '📦'}</span>`
          }
        </div>
        <div class="product-card-name">${p.name}</div>
        <div class="product-card-price">${fmt(p.sellPrice)}</div>
        <div class="product-card-stock ${p.stock === 0 ? 'product-stock-out' : p.stock <= p.minStock ? 'product-stock-low' : ''}">
          ${p.stock === 0 ? '❌ Habis' : `Stok: ${p.stock}`}
        </div>
      </div>
    `).join('');
  }

  function filterProducts(search) {
    const cat = document.getElementById('pos-category')?.value || '';
    loadProducts(search, cat);
  }

  function filterByCategory(cat) {
    const search = document.getElementById('pos-search')?.value || '';
    loadProducts(search, cat);
  }

  // ── Cart ───────────────────────────────────────────────────────
  function addToCart(productId) {
    const product = DB.getById('products', productId);
    if (!product || product.stock <= 0) { App.toast('Stok produk habis!', 'error'); return; }

    const existing = cart.find(i => i.productId === productId);
    if (existing) {
      if (existing.qty >= product.stock) {
        App.toast(`Stok hanya tersisa ${product.stock}`, 'warning'); return;
      }
      existing.qty++;
    } else {
      cart.push({
        productId,
        name: product.name,
        price: product.sellPrice,
        buyPrice: product.buyPrice,
        qty: 1,
        emoji: product.emoji || '📦',
      });
    }
    updateCartUI();
    applyDiscount();
  }

  function updateQty(productId, delta) {
    const idx = cart.findIndex(i => i.productId === productId);
    if (idx === -1) return;
    const product = DB.getById('products', productId);
    cart[idx].qty = Math.max(1, cart[idx].qty + delta);
    if (product && cart[idx].qty > product.stock) {
      cart[idx].qty = product.stock;
      App.toast(`Stok hanya ${product.stock}`, 'warning');
    }
    updateCartUI();
    applyDiscount();
  }

  function removeFromCart(productId) {
    cart = cart.filter(i => i.productId !== productId);
    updateCartUI();
    applyDiscount();
  }

  function clearCart() {
    cart = [];
    selectedCustomer = null;
    appliedDiscount = 0;
    const disc = document.getElementById('pos-discount');
    if (disc) disc.value = '';
    const custSel = document.getElementById('pos-customer');
    if (custSel) custSel.value = '';
    updateCartUI();
    calcSummary();
    calcChange();
  }

  function selectCustomer(customerId) {
    selectedCustomer = customerId || null;
  }

  function updateCartUI() {
    const container = document.getElementById('pos-cart-items');
    if (!container) return;

    if (cart.length === 0) {
      container.innerHTML = `<div class="empty-state" style="padding: 2rem 1rem;">
        <div class="empty-state-icon">🛒</div>
        <p class="empty-state-title">Keranjang Kosong</p>
        <p style="font-size:0.75rem;">Pilih produk untuk menambahkan ke keranjang</p>
      </div>`;
      return;
    }

    container.innerHTML = cart.map(item => `
      <div class="cart-item animate-fade-up">
        <span style="font-size:1.3rem;">${item.emoji}</span>
        <div style="flex:1; min-width:0;">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${fmt(item.price)} / pcs</div>
        </div>
        <div class="cart-qty-controls">
          <button class="qty-btn" onclick="KasirModule.updateQty('${item.productId}', -1)">−</button>
          <span class="qty-display">${item.qty}</span>
          <button class="qty-btn" onclick="KasirModule.updateQty('${item.productId}', 1)">+</button>
        </div>
        <span class="cart-item-subtotal">${fmt(item.price * item.qty)}</span>
        <button class="cart-remove" onclick="KasirModule.removeFromCart('${item.productId}')">✕</button>
      </div>
    `).join('');
  }

  // ── Payment ────────────────────────────────────────────────────
  function setPayment(method, btn) {
    selectedPaymentMethod = method;
    document.querySelectorAll('.payment-method-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const cashSection = document.getElementById('pos-cash-section');
    if (cashSection) {
      cashSection.style.display = method === 'tunai' ? 'block' : 'none';
    }
    calcChange();
  }

  function applyDiscount() {
    const discInput = document.getElementById('pos-discount');
    const discType = document.getElementById('pos-discount-type');
    if (!discInput || !discType) return;
    const raw = parseFloat(discInput.value) || 0;
    appliedDiscountType = discType.value;
    const subtotal = cart.reduce((s, i) => s + i.qty * i.price, 0);
    if (appliedDiscountType === 'percent') {
      appliedDiscount = Math.round(subtotal * raw / 100);
    } else {
      appliedDiscount = raw;
    }
    calcSummary();
    calcChange();
  }

  function calcSummary() {
    const subtotal = cart.reduce((s, i) => s + i.qty * i.price, 0);
    const discount = Math.min(appliedDiscount, subtotal);
    const total = subtotal - discount;

    const el = (id) => document.getElementById(id);
    if (el('pos-subtotal')) el('pos-subtotal').textContent = fmt(subtotal);
    if (el('pos-discount-display')) el('pos-discount-display').textContent = '- ' + fmt(discount);
    if (el('pos-total')) el('pos-total').textContent = fmt(total);
    return { subtotal, discount, total };
  }

  function calcChange() {
    const { total } = calcSummary();
    const cashInput = document.getElementById('pos-cash-input');
    const changeEl = document.getElementById('pos-change');
    if (!cashInput || !changeEl) return;
    const paid = parseFloat(cashInput.value) || 0;
    const change = Math.max(0, paid - total);
    changeEl.textContent = fmt(change);
    changeEl.style.color = change >= 0 ? 'var(--accent-green)' : 'var(--accent-red)';
  }

  function generateQuickCash() {
    const amounts = [5000, 10000, 20000, 50000, 100000];
    const container = document.getElementById('quick-cash-btns');
    if (!container) return;
    container.innerHTML = amounts.map(a =>
      `<button class="btn btn-secondary btn-sm" onclick="KasirModule.setQuickCash(${a})">${fmt(a, true)}</button>`
    ).join('');
  }

  function setQuickCash(amount) {
    const input = document.getElementById('pos-cash-input');
    if (!input) return;
    const { total } = calcSummary();
    // Round up to nearest of that denomination
    const needed = Math.ceil(total / amount) * amount;
    input.value = needed;
    calcChange();
  }

  // ── Checkout ───────────────────────────────────────────────────
  function checkout() {
    if (cart.length === 0) { App.toast('Keranjang masih kosong!', 'warning'); return; }

    const { subtotal, discount, total } = calcSummary();
    const cashInput = document.getElementById('pos-cash-input');
    const paid = selectedPaymentMethod === 'tunai' ? (parseFloat(cashInput?.value) || 0) : total;
    const change = Math.max(0, paid - total);

    if (selectedPaymentMethod === 'tunai' && paid < total) {
      App.toast('Pembayaran kurang dari total!', 'error'); return;
    }

    const user = Auth.currentUser();
    const settings = DB.getSettings();

    // Build transaction
    const txn = DB.insert('transactions', {
      items: cart.map(i => ({
        productId: i.productId,
        name: i.name,
        qty: i.qty,
        price: i.price,
        buyPrice: i.buyPrice,
      })),
      subtotal, discount, total, paid, change,
      paymentMethod: selectedPaymentMethod,
      cashierId: user.id,
      cashierName: user.name,
      customerId: selectedCustomer,
      date: new Date().toISOString(),
    });

    // Decrease stock
    cart.forEach(item => DB.decreaseStock(item.productId, item.qty));

    // Add points to customer
    if (selectedCustomer) {
      const customer = DB.getById('customers', selectedCustomer);
      if (customer) {
        const pointsEarned = Math.floor(total / 1000) * settings.pointsPerTransaction;
        DB.update('customers', selectedCustomer, { points: customer.points + pointsEarned });
      }
    }

    // Log activity
    DB.logActivity(user.id, user.name, 'Transaksi', `Transaksi ${txn.id} — ${fmt(total)}`, 'green');

    // Show receipt
    showReceipt(txn);

    // Reset cart
    cart = [];
    selectedCustomer = null;
    appliedDiscount = 0;
    if (cashInput) cashInput.value = '';
    if (document.getElementById('pos-discount')) document.getElementById('pos-discount').value = '';
    updateCartUI();
    calcSummary();

    // Refresh product grid (stock updated)
    const search = document.getElementById('pos-search')?.value || '';
    const cat = document.getElementById('pos-category')?.value || '';
    loadProducts(search, cat);

    App.toast('Transaksi berhasil! 🎉', 'success');
    App.updateLowStockBadge();
  }

  // ── Receipt ────────────────────────────────────────────────────
  let lastTxn = null;

  function showReceipt(txn) {
    lastTxn = txn;
    const settings = DB.getSettings();
    const customer = txn.customerId ? DB.getById('customers', txn.customerId) : null;

    const receiptHtml = buildReceiptHtml(txn, settings, customer);
    const body = document.getElementById('receipt-modal-body');
    if (body) body.innerHTML = receiptHtml;

    const modal = document.getElementById('modal-receipt');
    if (modal) modal.classList.remove('hidden');
  }

  function buildReceiptHtml(txn, settings, customer) {
    const txnDate = new Date(txn.date);
    const dateStr = txnDate.toLocaleDateString('id-ID', { day:'2-digit', month:'2-digit', year:'numeric' });
    const timeStr = txnDate.toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' });
    const payLabels = { tunai: 'TUNAI', transfer: 'TRANSFER', qris: 'QRIS' };

    return `<div class="receipt-preview" style="font-size:0.78rem; line-height:1.5;">
      <div class="struk-header">
        <div class="struk-store-name" style="font-size:1rem; font-weight:900;">${settings.storeName}</div>
        <div style="font-size:0.7rem; color:#555;">${settings.address}</div>
        <div style="font-size:0.7rem; color:#555;">Telp: ${settings.phone}</div>
      </div>
      <hr style="border: 1px dashed #ccc; margin: 6px 0;">
      <div style="font-size:0.72rem; color:#333;">
        <div>No: <b>#${txn.id.toUpperCase().slice(-8)}</b></div>
        <div>Tgl: ${dateStr} ${timeStr}</div>
        <div>Kasir: ${txn.cashierName || '-'}</div>
        ${customer ? `<div>Pelanggan: ${customer.name}</div>` : ''}
      </div>
      <hr style="border: 1px dashed #ccc; margin: 6px 0;">
      ${txn.items.map(item => `
        <div style="margin-bottom: 4px;">
          <div style="font-weight:bold; font-size:0.78rem;">${item.name}</div>
          <div style="display:flex; justify-content:space-between; font-size:0.72rem; color:#444;">
            <span>${item.qty} x ${fmtNum(item.price)}</span>
            <span>${fmtNum(item.qty * item.price)}</span>
          </div>
        </div>
      `).join('')}
      <hr style="border: 1px dashed #ccc; margin: 6px 0;">
      <div style="display:flex; justify-content:space-between; font-size:0.78rem;">
        <span>Subtotal</span><span>${fmtNum(txn.subtotal)}</span>
      </div>
      ${txn.discount > 0 ? `<div style="display:flex; justify-content:space-between; font-size:0.78rem;">
        <span>Diskon</span><span>- ${fmtNum(txn.discount)}</span>
      </div>` : ''}
      <div style="display:flex; justify-content:space-between; font-weight:900; font-size:0.9rem; border-top:2px solid #000; border-bottom:2px solid #000; padding:3px 0; margin:4px 0;">
        <span>TOTAL</span><span>${fmtNum(txn.total)}</span>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:0.78rem;">
        <span>Bayar (${payLabels[txn.paymentMethod] || txn.paymentMethod})</span><span>${fmtNum(txn.paid)}</span>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:0.82rem; font-weight:700;">
        <span>Kembalian</span><span>${fmtNum(txn.change)}</span>
      </div>
      <hr style="border: 1px dashed #ccc; margin: 8px 0;">
      <div style="text-align:center; font-size:0.72rem; color:#555;">
        <div style="font-weight:bold; margin-bottom:2px;">${settings.receiptFooter || 'Terima kasih!'}</div>
        <div>Simpan struk ini sebagai bukti pembayaran</div>
      </div>
    </div>`;
  }

  function printReceipt() {
    if (!lastTxn) return;
    const settings = DB.getSettings();
    const customer = lastTxn.customerId ? DB.getById('customers', lastTxn.customerId) : null;
    const receiptHtml = buildReceiptHtml(lastTxn, settings, customer);

    const printArea = document.getElementById('print-area');
    if (printArea) {
      printArea.innerHTML = receiptHtml;
      printArea.style.display = 'block';
    }
    setTimeout(() => {
      window.print();
      if (printArea) { printArea.style.display = 'none'; printArea.innerHTML = ''; }
    }, 200);
  }

  function closeReceipt() {
    const modal = document.getElementById('modal-receipt');
    if (modal) modal.classList.add('hidden');
  }

  // ── History ────────────────────────────────────────────────────
  function showHistory() {
    const today = new Date().toDateString();
    const txns = DB.getAll('transactions')
      .filter(t => new Date(t.date).toDateString() === today)
      .reverse();

    const body = document.getElementById('txn-history-body');
    if (!body) return;

    if (txns.length === 0) {
      body.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📋</div><p class="empty-state-title">Belum ada transaksi hari ini</p></div>`;
    } else {
      body.innerHTML = `
        <div class="table-wrapper">
          <table>
            <thead><tr>
              <th>No. Transaksi</th>
              <th>Waktu</th>
              <th>Items</th>
              <th>Total</th>
              <th>Metode</th>
              <th>Kasir</th>
              <th>Aksi</th>
            </tr></thead>
            <tbody>
              ${txns.map(t => {
                const d = new Date(t.date);
                const payBadge = { tunai:'badge-green', transfer:'badge-blue', qris:'badge-purple' };
                return `<tr>
                  <td class="td-mono">#${t.id.toUpperCase().slice(-8)}</td>
                  <td>${d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</td>
                  <td>${t.items.length} item</td>
                  <td class="td-bold">${fmt(t.total)}</td>
                  <td><span class="badge ${payBadge[t.paymentMethod]||'badge-gray'}">${t.paymentMethod}</span></td>
                  <td>${t.cashierName || '-'}</td>
                  <td>
                    <button class="btn btn-secondary btn-sm" onclick="KasirModule.reprintFromHistory('${t.id}')">🖨️ Cetak</button>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    }
    document.getElementById('modal-txn-history').classList.remove('hidden');
  }

  function reprintFromHistory(txnId) {
    const txn = DB.getById('transactions', txnId);
    if (!txn) return;
    lastTxn = txn;
    printReceipt();
  }

  function closeHistory() {
    document.getElementById('modal-txn-history').classList.add('hidden');
  }

  // ── Helpers ────────────────────────────────────────────────────
  function fmt(n, short = false) {
    if (short) {
      if (n >= 1000) return (n/1000).toFixed(0) + 'rb';
      return n.toString();
    }
    return 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('id-ID');
  }

  return { render, init, addToCart, updateQty, removeFromCart, clearCart,
    filterProducts, filterByCategory, setPayment, applyDiscount, calcChange,
    setQuickCash, checkout, showReceipt, closeReceipt, printReceipt,
    showHistory, closeHistory, reprintFromHistory, selectCustomer };
})();
