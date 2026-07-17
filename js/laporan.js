/**
 * laporan.js — Modul Laporan
 * Features: Laporan penjualan, laba rugi, stok, grafik canvas
 */

const LaporanModule = (() => {
  let activeTab = 'penjualan';
  let chartInstance = null;

  // ── Render ─────────────────────────────────────────────────────
  function render() {
    return `
      <div class="page-header">
        <div>
          <h2 class="page-title">📊 Laporan</h2>
          <p class="page-subtitle">Analitik bisnis dan rekap keuangan</p>
        </div>
        <div class="flex gap-1">
          <button class="btn btn-secondary btn-sm" onclick="LaporanModule.exportReport()">📥 Export CSV</button>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${activeTab === 'penjualan' ? 'active' : ''}" onclick="LaporanModule.switchTab('penjualan')">📈 Penjualan</button>
        <button class="tab-btn ${activeTab === 'labarugi' ? 'active' : ''}" onclick="LaporanModule.switchTab('labarugi')">💰 Laba Rugi</button>
        <button class="tab-btn ${activeTab === 'stok' ? 'active' : ''}" onclick="LaporanModule.switchTab('stok')">📦 Stok Barang</button>
      </div>

      <!-- Filter -->
      <div class="card" style="padding:0.875rem; margin-bottom:1rem;">
        <div class="flex gap-1 items-center" style="flex-wrap:wrap;">
          <span style="font-size:0.8rem; color:var(--text-muted); white-space:nowrap;">📅 Filter Periode:</span>
          <select class="form-control" id="rep-period" style="max-width:160px;" onchange="LaporanModule.onPeriodChange()">
            <option value="today">Hari Ini</option>
            <option value="week">7 Hari Terakhir</option>
            <option value="month" selected>Bulan Ini</option>
            <option value="custom">Pilih Tanggal</option>
          </select>
          <div id="rep-date-range" class="flex gap-1 hidden">
            <input type="date" class="form-control" id="rep-date-from" style="max-width:150px;" onchange="LaporanModule.applyFilter()">
            <span style="align-self:center; color:var(--text-muted);">—</span>
            <input type="date" class="form-control" id="rep-date-to" style="max-width:150px;" onchange="LaporanModule.applyFilter()">
          </div>
        </div>
      </div>

      <!-- Content -->
      <div id="report-content"></div>
    `;
  }

  function init() {
    renderReport();
  }

  function switchTab(tab) {
    activeTab = tab;
    App.navigate('laporan');
  }

  function onPeriodChange() {
    const period = document.getElementById('rep-period')?.value;
    const dateRange = document.getElementById('rep-date-range');
    if (dateRange) dateRange.classList.toggle('hidden', period !== 'custom');
    if (period !== 'custom') applyFilter();
  }

  function getDateRange() {
    const period = document.getElementById('rep-period')?.value || 'month';
    const now = new Date();
    let from, to;
    if (period === 'today') {
      from = new Date(now); from.setHours(0,0,0,0);
      to = new Date(now); to.setHours(23,59,59,999);
    } else if (period === 'week') {
      from = new Date(now); from.setDate(now.getDate() - 6); from.setHours(0,0,0,0);
      to = new Date(now); to.setHours(23,59,59,999);
    } else if (period === 'month') {
      from = new Date(now.getFullYear(), now.getMonth(), 1);
      to = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    } else if (period === 'custom') {
      const f = document.getElementById('rep-date-from')?.value;
      const t = document.getElementById('rep-date-to')?.value;
      from = f ? new Date(f) : new Date(0);
      to   = t ? new Date(t + 'T23:59:59') : new Date();
    }
    return { from, to };
  }

  function filterTransactions() {
    const { from, to } = getDateRange();
    return DB.getAll('transactions').filter(t => {
      const d = new Date(t.date);
      return d >= from && d <= to;
    });
  }

  function applyFilter() { renderReport(); }

  function renderReport() {
    const container = document.getElementById('report-content');
    if (!container) return;
    if (activeTab === 'penjualan') container.innerHTML = renderPenjualan();
    else if (activeTab === 'labarugi') container.innerHTML = renderLabaRugi();
    else if (activeTab === 'stok') container.innerHTML = renderStok();
    // Draw chart after render
    if (activeTab === 'penjualan') setTimeout(drawSalesChart, 50);
    if (activeTab === 'labarugi') setTimeout(drawProfitChart, 50);
  }

  // ── PENJUALAN ──────────────────────────────────────────────────
  function renderPenjualan() {
    const txns = filterTransactions();
    const total = txns.reduce((s, t) => s + t.total, 0);
    const totalItems = txns.reduce((s, t) => s + (t.items||[]).reduce((a,i) => a + i.qty, 0), 0);
    const avgTxn = txns.length > 0 ? Math.round(total / txns.length) : 0;

    // Top products
    const productSales = {};
    txns.forEach(t => {
      (t.items || []).forEach(item => {
        if (!productSales[item.name]) productSales[item.name] = { qty: 0, revenue: 0 };
        productSales[item.name].qty += item.qty;
        productSales[item.name].revenue += item.qty * item.price;
      });
    });
    const topProducts = Object.entries(productSales)
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 5);

    // By payment method
    const byPayment = {};
    txns.forEach(t => {
      if (!byPayment[t.paymentMethod]) byPayment[t.paymentMethod] = 0;
      byPayment[t.paymentMethod] += t.total;
    });

    return `
      <div class="stats-grid" style="grid-template-columns:repeat(4,1fr); margin-bottom:1rem;">
        <div class="stat-card"><div class="stat-icon blue">🧾</div>
          <div class="stat-value">${txns.length}</div><div class="stat-label">Total Transaksi</div></div>
        <div class="stat-card"><div class="stat-icon green">💰</div>
          <div class="stat-value" style="font-size:1rem;">Rp ${(total/1000000).toFixed(1)}jt</div><div class="stat-label">Total Pendapatan</div></div>
        <div class="stat-card"><div class="stat-icon purple">📦</div>
          <div class="stat-value">${totalItems}</div><div class="stat-label">Item Terjual</div></div>
        <div class="stat-card"><div class="stat-icon cyan">📊</div>
          <div class="stat-value" style="font-size:1rem;">Rp ${avgTxn.toLocaleString('id-ID')}</div><div class="stat-label">Rata-rata Transaksi</div></div>
      </div>

      <div class="grid-2" style="margin-bottom:1rem;">
        <div class="card">
          <div class="card-header"><span class="card-title">📈 Grafik Penjualan Harian</span></div>
          <div class="chart-container"><canvas id="sales-chart"></canvas></div>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title">🏆 Produk Terlaris</span></div>
          ${topProducts.length === 0 ? '<div class="empty-state" style="padding:1rem;"><p>Belum ada data</p></div>' :
            topProducts.map(([name, data], i) => `
              <div style="display:flex; align-items:center; gap:0.75rem; padding:0.5rem 0; border-bottom:1px solid var(--border);">
                <span style="font-weight:900; font-size:1.1rem; color:var(--accent-blue); width:24px;">${i+1}</span>
                <div style="flex:1;">
                  <div style="font-size:0.82rem; font-weight:600; color:var(--text-primary);">${name}</div>
                  <div style="font-size:0.7rem; color:var(--text-muted);">${data.qty} unit terjual</div>
                </div>
                <span style="font-weight:700; font-size:0.82rem; color:var(--accent-green);">Rp ${data.revenue.toLocaleString('id-ID')}</span>
              </div>`
            ).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><span class="card-title">💳 Metode Pembayaran</span></div>
        <div style="display:flex; gap:1rem; flex-wrap:wrap;">
          ${['tunai','transfer','qris'].map(pm => {
            const val = byPayment[pm] || 0;
            const pct = total > 0 ? Math.round(val/total*100) : 0;
            const icons = { tunai:'💵', transfer:'🏦', qris:'📱' };
            const cls = { tunai:'badge-green', transfer:'badge-blue', qris:'badge-purple' };
            return `<div style="flex:1; min-width:150px; padding:1rem; background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius-md); text-align:center;">
              <div style="font-size:1.5rem; margin-bottom:0.5rem;">${icons[pm]}</div>
              <div style="font-weight:700; font-size:0.95rem; margin-bottom:0.25rem;">Rp ${val.toLocaleString('id-ID')}</div>
              <span class="badge ${cls[pm]}">${pm.toUpperCase()} — ${pct}%</span>
              <div class="progress-bar" style="margin-top:0.5rem;"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>`;
          }).join('')}
        </div>
      </div>

      ${txns.length > 0 ? `
        <div class="card" style="margin-top:1rem;">
          <div class="card-header"><span class="card-title">🧾 Daftar Transaksi</span></div>
          <div class="table-wrapper" style="max-height:300px; overflow-y:auto;">
            <table>
              <thead><tr><th>Waktu</th><th>Kasir</th><th>Items</th><th>Total</th><th>Metode</th></tr></thead>
              <tbody>
                ${txns.slice().reverse().slice(0, 50).map(t => `<tr>
                  <td>${new Date(t.date).toLocaleString('id-ID')}</td>
                  <td>${t.cashierName || '-'}</td>
                  <td>${(t.items||[]).length} item</td>
                  <td class="td-bold">Rp ${Number(t.total).toLocaleString('id-ID')}</td>
                  <td><span class="badge badge-blue">${t.paymentMethod}</span></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}
    `;
  }

  // ── LABA RUGI ──────────────────────────────────────────────────
  function renderLabaRugi() {
    const txns = filterTransactions();
    let revenue = 0, cogs = 0;
    txns.forEach(t => {
      revenue += t.total;
      (t.items || []).forEach(item => {
        cogs += (item.buyPrice || 0) * item.qty;
      });
    });
    const grossProfit = revenue - cogs;
    const margin = revenue > 0 ? (grossProfit / revenue * 100).toFixed(1) : 0;

    // Daily breakdown
    const daily = {};
    txns.forEach(t => {
      const d = new Date(t.date).toLocaleDateString('id-ID');
      if (!daily[d]) daily[d] = { revenue: 0, cogs: 0 };
      daily[d].revenue += t.total;
      (t.items || []).forEach(item => { daily[d].cogs += (item.buyPrice || 0) * item.qty; });
    });

    return `
      <div class="stats-grid" style="grid-template-columns:repeat(4,1fr); margin-bottom:1rem;">
        <div class="stat-card"><div class="stat-icon blue">💵</div>
          <div class="stat-value" style="font-size:1rem;">Rp ${(revenue/1000000).toFixed(1)}jt</div><div class="stat-label">Total Pendapatan</div></div>
        <div class="stat-card"><div class="stat-icon red">📦</div>
          <div class="stat-value" style="font-size:1rem;">Rp ${(cogs/1000000).toFixed(1)}jt</div><div class="stat-label">HPP (Modal)</div></div>
        <div class="stat-card"><div class="stat-icon green">💰</div>
          <div class="stat-value" style="font-size:1rem; color:${grossProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'};">
            Rp ${(grossProfit/1000000).toFixed(1)}jt</div><div class="stat-label">Laba Kotor</div></div>
        <div class="stat-card"><div class="stat-icon purple">📊</div>
          <div class="stat-value">${margin}%</div><div class="stat-label">Margin Keuntungan</div></div>
      </div>

      <div class="grid-2" style="margin-bottom:1rem;">
        <div class="card">
          <div class="card-header"><span class="card-title">📊 Grafik Laba Harian</span></div>
          <div class="chart-container"><canvas id="profit-chart"></canvas></div>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title">💼 Ringkasan Keuangan</span></div>
          ${[
            { label: '📥 Total Pendapatan', value: revenue, color: 'var(--accent-blue)' },
            { label: '📦 HPP / Modal Barang', value: cogs, color: 'var(--accent-red)' },
            { label: '💰 Laba Kotor', value: grossProfit, color: grossProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' },
          ].map(row => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:0.75rem 0; border-bottom:1px solid var(--border);">
              <span style="font-size:0.85rem;">${row.label}</span>
              <span style="font-weight:700; font-size:0.95rem; color:${row.color};">Rp ${row.value.toLocaleString('id-ID')}</span>
            </div>
          `).join('')}
          <div style="margin-top:0.75rem;">
            <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:0.5rem;">Margin Keuntungan</div>
            <div class="progress-bar"><div class="progress-fill ${parseFloat(margin) >= 20 ? 'green' : parseFloat(margin) >= 10 ? 'yellow' : 'red'}"
              style="width:${Math.min(100, parseFloat(margin))}%"></div></div>
            <div style="font-size:0.75rem; font-weight:700; margin-top:4px; color:var(--accent-green);">${margin}%</div>
          </div>
        </div>
      </div>

      ${Object.keys(daily).length > 0 ? `
        <div class="card">
          <div class="card-header"><span class="card-title">📋 Rincian Harian</span></div>
          <div class="table-wrapper">
            <table>
              <thead><tr><th>Tanggal</th><th>Pendapatan</th><th>HPP</th><th>Laba</th><th>Margin</th></tr></thead>
              <tbody>
                ${Object.entries(daily).reverse().map(([date, d]) => {
                  const laba = d.revenue - d.cogs;
                  const mg = d.revenue > 0 ? (laba/d.revenue*100).toFixed(1) : 0;
                  return `<tr>
                    <td>${date}</td>
                    <td>Rp ${d.revenue.toLocaleString('id-ID')}</td>
                    <td>Rp ${d.cogs.toLocaleString('id-ID')}</td>
                    <td class="td-bold" style="color:${laba >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'};">
                      Rp ${laba.toLocaleString('id-ID')}</td>
                    <td>${mg}%</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}
    `;
  }

  // ── STOK ───────────────────────────────────────────────────────
  function renderStok() {
    const products = DB.getAll('products');
    const txns = DB.getAll('transactions');
    const purchases = DB.getAll('purchases');

    const stockData = products.map(p => {
      const soldQty = txns.reduce((s, t) =>
        s + (t.items || []).filter(i => i.productId === p.id).reduce((a, i) => a + i.qty, 0), 0);
      const boughtQty = purchases.reduce((s, pur) =>
        s + (pur.items || []).filter(i => i.productId === p.id).reduce((a, i) => a + i.qty, 0), 0);
      return { ...p, soldQty, boughtQty };
    }).sort((a, b) => b.soldQty - a.soldQty);

    const totalStockValue = products.reduce((s, p) => s + p.stock * p.buyPrice, 0);
    const lowStock = products.filter(p => p.stock <= p.minStock).length;

    return `
      <div class="stats-grid" style="grid-template-columns:repeat(4,1fr); margin-bottom:1rem;">
        <div class="stat-card"><div class="stat-icon blue">📦</div>
          <div class="stat-value">${products.length}</div><div class="stat-label">Total Produk</div></div>
        <div class="stat-card"><div class="stat-icon green">💰</div>
          <div class="stat-value" style="font-size:1rem;">Rp ${(totalStockValue/1000000).toFixed(1)}jt</div><div class="stat-label">Nilai Stok</div></div>
        <div class="stat-card"><div class="stat-icon yellow">⚠️</div>
          <div class="stat-value">${lowStock}</div><div class="stat-label">Stok Kritis</div></div>
        <div class="stat-card"><div class="stat-icon purple">📊</div>
          <div class="stat-value">${txns.reduce((s,t) => s + (t.items||[]).reduce((a,i)=>a+i.qty,0), 0)}</div>
          <div class="stat-label">Total Terjual</div></div>
      </div>

      <div class="card">
        <div class="card-header"><span class="card-title">📦 Rekap Stok Barang</span></div>
        <div class="table-wrapper">
          <table>
            <thead><tr>
              <th>Produk</th>
              <th>Kategori</th>
              <th>Stok Awal (est.)</th>
              <th>Masuk</th>
              <th>Keluar</th>
              <th>Sisa Stok</th>
              <th>Status</th>
            </tr></thead>
            <tbody>
              ${stockData.map(p => {
                const estimated_initial = p.stock + p.soldQty - p.boughtQty;
                const st = p.stock === 0 ? 'badge-red' : p.stock <= p.minStock ? 'badge-yellow' : 'badge-green';
                const stLabel = p.stock === 0 ? 'Habis' : p.stock <= p.minStock ? 'Menipis' : 'Normal';
                return `<tr>
                  <td><div style="display:flex;align-items:center;gap:0.5rem;">
                    ${p.imageUrl
                      ? `<img src="${p.imageUrl}" alt="${p.name}" style="width:28px;height:28px;object-fit:contain;border-radius:4px;background:#fff;padding:1px;" onerror="this.style.display='none'" />`
                      : `<span>${p.emoji||'📦'}</span>`
                    }
                    <span class="td-bold">${p.name}</span>
                  </div></td>
                  <td><span class="badge badge-gray">${p.category}</span></td>
                  <td>${Math.max(0, estimated_initial)}</td>
                  <td style="color:var(--accent-green);">+${p.boughtQty}</td>
                  <td style="color:var(--accent-red);">-${p.soldQty}</td>
                  <td class="td-bold">${p.stock}</td>
                  <td><span class="badge ${st}">${stLabel}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ── Charts ─────────────────────────────────────────────────────
  function drawSalesChart() {
    const canvas = document.getElementById('sales-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const { from, to } = getDateRange();
    const txns = filterTransactions();

    // Build daily data
    const days = [];
    const cur = new Date(from);
    while (cur <= to && days.length < 31) {
      days.push(cur.toLocaleDateString('id-ID', { day:'2-digit', month:'2-digit' }));
      cur.setDate(cur.getDate() + 1);
    }

    const dailyRevenue = {};
    txns.forEach(t => {
      const d = new Date(t.date).toLocaleDateString('id-ID', { day:'2-digit', month:'2-digit' });
      if (!dailyRevenue[d]) dailyRevenue[d] = 0;
      dailyRevenue[d] += t.total;
    });

    const values = days.map(d => dailyRevenue[d] || 0);
    drawBarChart(ctx, canvas, days, values, '#3b82f6', '#8b5cf6', 'Penjualan (Rp)');
  }

  function drawProfitChart() {
    const canvas = document.getElementById('profit-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { from, to } = getDateRange();
    const txns = filterTransactions();

    const days = [];
    const cur = new Date(from);
    while (cur <= to && days.length < 31) {
      days.push(cur.toLocaleDateString('id-ID', { day:'2-digit', month:'2-digit' }));
      cur.setDate(cur.getDate() + 1);
    }

    const dailyProfit = {};
    txns.forEach(t => {
      const d = new Date(t.date).toLocaleDateString('id-ID', { day:'2-digit', month:'2-digit' });
      if (!dailyProfit[d]) dailyProfit[d] = 0;
      const revenue = t.total;
      const cogs = (t.items || []).reduce((s, i) => s + (i.buyPrice || 0) * i.qty, 0);
      dailyProfit[d] += (revenue - cogs);
    });

    const values = days.map(d => dailyProfit[d] || 0);
    drawBarChart(ctx, canvas, days, values, '#10b981', '#059669', 'Laba (Rp)');
  }

  function drawBarChart(ctx, canvas, labels, values, color1, color2, label) {
    const W = canvas.offsetWidth || 500;
    const H = 220;
    canvas.width = W;
    canvas.height = H;

    const PAD = { top: 20, right: 20, bottom: 40, left: 60 };
    const chartW = W - PAD.left - PAD.right;
    const chartH = H - PAD.top - PAD.bottom;

    const maxVal = Math.max(...values, 1);
    const barW = Math.max(4, Math.min(40, chartW / labels.length - 4));

    // Background
    ctx.clearRect(0, 0, W, H);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = PAD.top + chartH - (chartH / 4 * i);
      ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(PAD.left + chartW, y); ctx.stroke();
      // Y labels
      ctx.fillStyle = 'rgba(148,163,184,0.8)';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'right';
      const val = maxVal / 4 * i;
      ctx.fillText(val >= 1000000 ? (val/1000000).toFixed(1)+'jt' : val >= 1000 ? (val/1000).toFixed(0)+'rb' : val.toFixed(0),
        PAD.left - 5, y + 4);
    }

    // Bars
    const grad = ctx.createLinearGradient(0, PAD.top, 0, PAD.top + chartH);
    grad.addColorStop(0, color1);
    grad.addColorStop(1, color2 + '40');
    ctx.fillStyle = grad;

    const maxBars = Math.min(labels.length, 31);
    const spacing = chartW / maxBars;

    labels.slice(0, maxBars).forEach((lbl, i) => {
      const val = values[i] || 0;
      const barH = (val / maxVal) * chartH;
      const x = PAD.left + i * spacing + (spacing - barW) / 2;
      const y = PAD.top + chartH - barH;

      // Bar
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
      ctx.fill();

      // X label (show every nth)
      if (maxBars <= 10 || i % Math.ceil(maxBars / 10) === 0) {
        ctx.fillStyle = 'rgba(148,163,184,0.8)';
        ctx.font = '9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(lbl, x + barW / 2, H - 8);
      }
    });
  }

  // ── Export ─────────────────────────────────────────────────────
  function exportReport() {
    const txns = filterTransactions();
    if (txns.length === 0) { App.toast('Tidak ada data untuk diekspor', 'warning'); return; }

    const rows = [['Waktu', 'Kasir', 'Items', 'Subtotal', 'Diskon', 'Total', 'Metode Bayar']];
    txns.forEach(t => {
      rows.push([
        new Date(t.date).toLocaleString('id-ID'),
        t.cashierName || '',
        (t.items || []).length,
        t.subtotal,
        t.discount || 0,
        t.total,
        t.paymentMethod,
      ]);
    });

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    App.toast('Laporan berhasil diekspor!', 'success');
  }

  return { render, init, switchTab, onPeriodChange, applyFilter, exportReport };
})();
