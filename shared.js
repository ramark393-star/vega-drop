const KEYS = { SETTINGS: 'vegadrop_settings', MENU: 'vegadrop_menu', ORDERS: 'vegadrop_orders' };

function initDefaults() {
  if (!localStorage.getItem(KEYS.SETTINGS)) {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify({ deliveryFee: 40, riderSharePercent: 75, storeOpen: true }));
  }
  if (!localStorage.getItem(KEYS.MENU)) {
    localStorage.setItem(KEYS.MENU, JSON.stringify([
      { id: 1, name: 'Chicken Biryani', price: 240, category: 'Main Course' },
      { id: 2, name: 'Paneer Butter Masala', price: 210, category: 'Curry' },
      { id: 3, name: 'Veg Fried Rice', price: 160, category: 'Rice' },
      { id: 4, name: 'Masala Dosa', price: 90, category: 'Tiffin' }
    ]));
  }
  if (!localStorage.getItem(KEYS.ORDERS)) {
    localStorage.setItem(KEYS.ORDERS, JSON.stringify([
      { id: 'VD-1001', customer: 'Ravi Kumar', phone: '9876543210', address: 'Benz Circle, Vijayawada', itemName: 'Chicken Biryani', qty: 2, itemTotal: 480, deliveryFee: 40, riderPayout: 30, total: 520, status: 'Delivered', createdAt: new Date().toLocaleTimeString() },
      { id: 'VD-1002', customer: 'Sita Devi', phone: '9123456780', address: 'MG Road, Vijayawada', itemName: 'Masala Dosa', qty: 3, itemTotal: 270, deliveryFee: 40, riderPayout: 30, total: 310, status: 'Pending', createdAt: new Date().toLocaleTimeString() }
    ]));
  }
}

initDefaults();

function getSettings() { return JSON.parse(localStorage.getItem(KEYS.SETTINGS)); }
function saveSettings(s) { localStorage.setItem(KEYS.SETTINGS, JSON.stringify(s)); }
function getMenu() { return JSON.parse(localStorage.getItem(KEYS.MENU)); }
function saveMenu(m) { localStorage.setItem(KEYS.MENU, JSON.stringify(m)); }
function getOrders() { return JSON.parse(localStorage.getItem(KEYS.ORDERS)); }
function saveOrders(o) { localStorage.setItem(KEYS.ORDERS, JSON.stringify(o)); }

function addMenuItem(name, price, category) {
  const menu = getMenu();
  menu.push({ id: Date.now(), name, price: Number(price), category });
  saveMenu(menu);
}

function deleteMenuItem(id) {
  saveMenu(getMenu().filter(item => item.id !== id));
}

function placeOrder(customer, phone, address, itemId, qty) {
  const menu = getMenu();
  const item = menu.find(m => m.id === Number(itemId));
  if (!item) return null;
  const s = getSettings();
  const q = Math.max(1, Number(qty));
  const itemTotal = item.price * q;
  const deliveryFee = Number(s.deliveryFee);
  const riderPayout = Math.round((deliveryFee * Number(s.riderSharePercent)) / 100);
  const orders = getOrders();
  const newOrder = {
    id: 'VD-' + (1001 + orders.length),
    customer, phone, address,
    itemName: item.name, qty: q,
    itemTotal, deliveryFee, riderPayout,
    total: itemTotal + deliveryFee,
    status: 'Pending',
    createdAt: new Date().toLocaleTimeString()
  };
  orders.unshift(newOrder);
  saveOrders(orders);
  return newOrder;
}

function updateOrderStatus(orderId, status) {
  const orders = getOrders().map(o => o.id === orderId ? { ...o, status } : o);
  saveOrders(orders);
}

function formatINR(n) { return '₹' + Number(n).toLocaleString('en-IN'); }

function renderNavbar(active) {
  const nav = document.getElementById('navbar');
  if (!nav) return;
  const links = [
    { href: 'index.html', label: 'Admin Portal', key: 'admin' },
    { href: 'shop.html', label: 'Shop Portal', key: 'shop' },
    { href: 'rider.html', label: 'Rider Portal', key: 'rider' },
    { href: 'customer.html', label: 'Customer Portal', key: 'customer' }
  ];
  nav.innerHTML = `
    <a class="brand" href="index.html">⚡ VEGA-DROP</a>
    <div class="nav-links">
      ${links.map(l => `<a href="${l.href}" class="${active === l.key ? 'active' : ''}">${l.label}</a>`).join('')}
    </div>
  `;
}

function setupLiveSync(renderFn) {
  renderFn();
  setInterval(renderFn, 2500);
  window.addEventListener('storage', renderFn);
}
