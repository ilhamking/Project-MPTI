/**
 * db.js — LocalStorage Database Abstraction Layer
 * Handles all CRUD operations for the POS system
 */

const DB = (() => {
  const PREFIX = 'pos_';

  // ── Core CRUD ──────────────────────────────────────────────────
  function getAll(table) {
    try {
      return JSON.parse(localStorage.getItem(PREFIX + table)) || [];
    } catch { return []; }
  }

  function saveAll(table, data) {
    localStorage.setItem(PREFIX + table, JSON.stringify(data));
  }

  function getById(table, id) {
    return getAll(table).find(r => r.id === id) || null;
  }

  function insert(table, record) {
    const data = getAll(table);
    const newRecord = { ...record, id: generateId(), createdAt: now() };
    data.push(newRecord);
    saveAll(table, data);
    return newRecord;
  }

  function update(table, id, changes) {
    const data = getAll(table);
    const idx = data.findIndex(r => r.id === id);
    if (idx === -1) return null;
    data[idx] = { ...data[idx], ...changes, updatedAt: now() };
    saveAll(table, data);
    return data[idx];
  }

  function remove(table, id) {
    const data = getAll(table).filter(r => r.id !== id);
    saveAll(table, data);
  }

  function getSettings() {
    try {
      return JSON.parse(localStorage.getItem(PREFIX + 'settings')) || defaultSettings();
    } catch { return defaultSettings(); }
  }

  function saveSettings(settings) {
    localStorage.setItem(PREFIX + 'settings', JSON.stringify(settings));
  }

  // ── Helpers ────────────────────────────────────────────────────
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
  }

  function now() {
    return new Date().toISOString();
  }

  function defaultSettings() {
    return {
      storeName: 'TokoKu',
      address: 'Jl. Contoh No. 1, Kota',
      phone: '0812-3456-7890',
      email: 'tokoku@email.com',
      currency: 'Rp',
      pointsPerTransaction: 1, // poin per 1000 rupiah
      minStockDefault: 5,
      receiptFooter: 'Terima kasih sudah berbelanja!',
      taxEnabled: false,
      taxRate: 11,
      discounts: [],
      backupDate: null,
    };
  }

  // ── Seed Data ──────────────────────────────────────────────────
  function seed() {
    if (localStorage.getItem(PREFIX + '_seeded')) return;

    // Default users
    saveAll('users', [
      { id: 'u1', username: 'admin', password: 'admin123', role: 'admin', name: 'Administrator', createdAt: now(), isActive: true },
      { id: 'u2', username: 'kasir', password: 'kasir123', role: 'kasir', name: 'Kasir Utama', createdAt: now(), isActive: true },
      { id: 'u3', username: 'owner', password: 'owner123', role: 'owner', name: 'Pemilik Toko', createdAt: now(), isActive: true },
    ]);

    // Default suppliers
    saveAll('suppliers', [
      { id: 's1', name: 'PT Sumber Jaya', phone: '021-1234567', email: 'sj@email.com', address: 'Jakarta', createdAt: now() },
      { id: 's2', name: 'CV Maju Bersama', phone: '022-7654321', email: 'mb@email.com', address: 'Bandung', createdAt: now() },
      { id: 's3', name: 'UD Berkah Dagang', phone: '024-9988776', email: 'bd@email.com', address: 'Semarang', createdAt: now() },
    ]);

    // Default categories & products
    const cats = ['Minuman', 'Makanan', 'Snack', 'Kebutuhan Rumah', 'Rokok', 'ATK'];
    const emojis = { 'Minuman': '🥤', 'Makanan': '🍜', 'Snack': '🍪', 'Kebutuhan Rumah': '🧴', 'Rokok': '🚬', 'ATK': '✏️' };
    const products = [
      { name: 'Aqua 600ml', category: 'Minuman', buyPrice: 5000, sellPrice: 8000, stock: 120, minStock: 20, supplierId: 's1', emoji: '💧', imageUrl: 'images/products/aqua-600ml.png' },
      { name: 'Teh Botol Sosro', category: 'Minuman', buyPrice: 8000, sellPrice: 12000, stock: 80, minStock: 15, supplierId: 's1', emoji: '🍵', imageUrl: 'images/products/teh-botol-sosro.png' },
      { name: 'Coca Cola 330ml', category: 'Minuman', buyPrice: 10000, sellPrice: 15000, stock: 60, minStock: 10, supplierId: 's1', emoji: '🥤', imageUrl: 'images/products/coca-cola-330ml.png' },
      { name: 'Indomie Goreng', category: 'Makanan', buyPrice: 5000, sellPrice: 8000, stock: 200, minStock: 30, supplierId: 's2', emoji: '🍜', imageUrl: 'images/products/indomie-goreng.png' },
      { name: 'Indomie Kuah', category: 'Makanan', buyPrice: 5000, sellPrice: 8000, stock: 180, minStock: 30, supplierId: 's2', emoji: '🍲', imageUrl: 'images/products/indomie-kuah.png' },
      { name: 'Beras 5kg', category: 'Makanan', buyPrice: 100000, sellPrice: 130000, stock: 30, minStock: 10, supplierId: 's2', emoji: '🌾', imageUrl: 'images/products/beras-5kg.png' },
      { name: 'Lays Original', category: 'Snack', buyPrice: 13000, sellPrice: 18000, stock: 50, minStock: 10, supplierId: 's3', emoji: '🥔', imageUrl: 'images/products/lays-original.png' },
      { name: 'Oreo Original', category: 'Snack', buyPrice: 15000, sellPrice: 22000, stock: 45, minStock: 8, supplierId: 's3', emoji: '🍪', imageUrl: 'images/products/oreo-original.png' },
      { name: 'Chitato Sapi Panggang', category: 'Snack', buyPrice: 16000, sellPrice: 23000, stock: 3, minStock: 10, supplierId: 's3', emoji: '🍟', imageUrl: 'images/products/chitato-sapi-panggang.png' },
      { name: 'Sabun Lifebuoy', category: 'Kebutuhan Rumah', buyPrice: 10000, sellPrice: 15000, stock: 40, minStock: 5, supplierId: 's1', emoji: '🧼', imageUrl: 'images/products/sabun-lifebuoy.png' },
      { name: 'Shampo Pantene 170ml', category: 'Kebutuhan Rumah', buyPrice: 30000, sellPrice: 45000, stock: 25, minStock: 5, supplierId: 's1', emoji: '🧴', imageUrl: 'images/products/shampo-pantene-170ml.png' },
      { name: 'Gudang Garam Surya', category: 'Rokok', buyPrice: 35000, sellPrice: 42000, stock: 0, minStock: 5, supplierId: 's2', emoji: '🚬', imageUrl: 'images/products/gudang-garam-surya.png' },
      { name: 'Pulpen Pilot', category: 'ATK', buyPrice: 5000, sellPrice: 8000, stock: 35, minStock: 10, supplierId: 's3', emoji: '✒️', imageUrl: 'images/products/pulpen-pilot.png' },
      { name: 'Buku Tulis Sinar Dunia', category: 'ATK', buyPrice: 8000, sellPrice: 12000, stock: 60, minStock: 10, supplierId: 's3', emoji: '📔', imageUrl: 'images/products/buku-tulis-sinar-dunia.png' },
    ];

    saveAll('products', products.map((p, i) => ({
      ...p,
      id: 'p' + (i + 1),
      createdAt: now(),
    })));

    // Default customers
    saveAll('customers', [
      { id: 'c1', name: 'Budi Santoso', phone: '0812-1111-1111', email: 'budi@email.com', points: 250, joinDate: '2024-01-15', notes: '' },
      { id: 'c2', name: 'Siti Rahayu', phone: '0813-2222-2222', email: 'siti@email.com', points: 180, joinDate: '2024-02-20', notes: '' },
      { id: 'c3', name: 'Ahmad Fauzi', phone: '0814-3333-3333', email: 'ahmad@email.com', points: 90, joinDate: '2024-03-10', notes: 'Pelanggan VIP' },
    ]);

    // Sample transactions (last 7 days)
    const txns = [];
    const now_ = new Date();
    for (let d = 6; d >= 0; d--) {
      const date = new Date(now_);
      date.setDate(date.getDate() - d);
      const count = Math.floor(Math.random() * 6) + 2;
      for (let t = 0; t < count; t++) {
        const items = [
          { productId: 'p1', name: 'Aqua 600ml', qty: 2, price: 4000, buyPrice: 2500 },
          { productId: 'p4', name: 'Indomie Goreng', qty: 3, price: 4500, buyPrice: 2800 },
        ];
        const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
        const discount = 0;
        const total = subtotal - discount;
        txns.push({
          id: generateId(),
          date: date.toISOString(),
          items,
          subtotal,
          discount,
          total,
          paid: total + (Math.random() > 0.5 ? 5000 : 0),
          change: Math.random() > 0.5 ? 5000 : 0,
          paymentMethod: ['tunai', 'transfer', 'qris'][Math.floor(Math.random() * 3)],
          cashierId: 'u2',
          customerId: Math.random() > 0.5 ? 'c1' : null,
          createdAt: date.toISOString(),
        });
      }
    }
    saveAll('transactions', txns);

    // Default settings
    saveSettings(defaultSettings());

    localStorage.setItem(PREFIX + '_seeded', '1');
  }

  // ── Stock helpers ──────────────────────────────────────────────
  function decreaseStock(productId, qty) {
    const p = getById('products', productId);
    if (!p) return false;
    const newStock = Math.max(0, p.stock - qty);
    update('products', productId, { stock: newStock });
    return true;
  }

  function increaseStock(productId, qty) {
    const p = getById('products', productId);
    if (!p) return false;
    update('products', productId, { stock: p.stock + qty });
    return true;
  }

  function getLowStockProducts() {
    return getAll('products').filter(p => p.stock <= p.minStock);
  }

  // ── Activity log ───────────────────────────────────────────────
  function logActivity(userId, userName, action, detail, color = 'blue') {
    insert('activityLog', { userId, userName, action, detail, color, timestamp: now() });
    // Keep only last 500 entries
    const logs = getAll('activityLog');
    if (logs.length > 500) {
      saveAll('activityLog', logs.slice(-500));
    }
  }

  // ── Export / Import ────────────────────────────────────────────
  function exportAll() {
    const tables = ['users', 'products', 'suppliers', 'customers', 'transactions', 'purchases', 'activityLog'];
    const data = { exportDate: now(), version: '1.0', tables: {} };
    tables.forEach(t => { data.tables[t] = getAll(t); });
    data.settings = getSettings();
    return data;
  }

  function importAll(data) {
    if (!data || !data.tables) throw new Error('Format data tidak valid');
    Object.entries(data.tables).forEach(([table, records]) => {
      saveAll(table, records);
    });
    if (data.settings) saveSettings(data.settings);
    localStorage.setItem(PREFIX + '_seeded', '1');
  }

  return {
    getAll, saveAll, getById, insert, update, remove,
    getSettings, saveSettings,
    seed,
    decreaseStock, increaseStock, getLowStockProducts,
    logActivity,
    exportAll, importAll,
    generateId, now,
  };
})();
