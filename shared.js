const ADMIN_WHATSAPP = '9494612961';
const KEYS = {
  SETTINGS: 'vegadrop_settings_v2',
  USERS: 'vegadrop_users_v2',
  MENU: 'vegadrop_menu_v2',
  ORDERS: 'vegadrop_orders_v2',
  SESSION_PREFIX: 'vegadrop_session_v2_'
};

function genOTP() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function initDefaults() {
  if (!localStorage.getItem(KEYS.SETTINGS)) {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify({
      deliveryFee: 40,
      riderSharePercent: 75,
      adminCommissionPercent: 10,
      storeOpen: true,
      gatewayKeyId: 'rzp_test_vegadrop123',
      merchantUpiId: 'vegadrop@upi',
      payCOD: true,
      payUPI: true,
      payOnline: true,
      adminWhatsapp: ADMIN_WHATSAPP
    }));
  }
  if (!localStorage.getItem(KEYS.USERS)) {
    localStorage.setItem(KEYS.USERS, JSON.stringify([
      { id: 'u_admin', role: 'admin', username: 'admin', password: '123', name: 'VegaDrop Admin', whatsapp: ADMIN_WHATSAPP, address: 'Vijayawada HQ', extra: 'Super Admin', approved: true, suspended: false },
      { id: 'u_shop1', role: 'shop', username: 'shop1', password: '123', name: 'Spice Garden Kitchen', whatsapp: '9848011111', address: 'MG Road, Vijayawada', extra: 'South & North Indian', approved: true, suspended: false },
      { id: 'u_rider1', role: 'rider', username: 'rider1', password: '123', name: 'Ramesh Rider', whatsapp: '9848022222', address: 'Benz Circle, Vijayawada', extra: 'AP16 VD 1234 (Bike)', approved: true, suspended: false, online: true, lat: 16.5062, lng: 80.6480, gpsUpdatedAt: 'Initial' },
      { id: 'u_cust1', role: 'customer', username: 'cust1', password: '123', name: 'Ravi Kumar', whatsapp: '9876543210', address: 'Benz Circle, Vijayawada', extra: 'Near Trendset Mall', approved: true, suspended: false }
    ]));
  }
  if (!localStorage.getItem(KEYS.MENU)) {
    localStorage.setItem(KEYS.MENU, JSON.stringify([
      { id: 1, shopId: 'u_shop1', shopName: 'Spice Garden Kitchen', name: 'Chicken Biryani', price: 240, category: 'Main Course' },
      { id: 2, shopId: 'u_shop1', shopName: 'Spice Garden Kitchen', name: 'Paneer Butter Masala', price: 210, category: 'Curry' },
      { id: 3, shopId: 'u_shop1', shopName: 'Spice Garden Kitchen', name: 'Veg Fried Rice', price: 160, category: 'Rice' },
      { id: 4, shopId: 'u_shop1', shopName: 'Spice Garden Kitchen', name: 'Masala Dosa', price: 90, category: 'Tiffin' }
    ]));
  }
  if (!localStorage.getItem(KEYS.ORDERS)) {
    localStorage.setItem(KEYS.ORDERS, JSON.stringify([
      {
        id: 'VD-1001', customerId: 'u_cust1', customer: 'Ravi Kumar', phone: '9876543210', address: 'Benz Circle, Vijayawada',
        shopId: 'u_shop1', shopName: 'Spice Garden Kitchen', shopWhatsapp: '9848011111', shopAddress: 'MG Road, Vijayawada',
        itemName: 'Chicken Biryani', qty: 1, itemTotal: 240, deliveryFee: 40, riderPayout: 30, adminCommission: 24, total: 280,
        paymentMethod: 'COD', pickupOtp: '4821', deliveryOtp: '7392', status: 'Pending',
        riderId: null, riderName: '', riderWhatsapp: '', createdAt: '12:15 PM'
      },
      {
        id: 'VD-1002', customerId: 'u_cust1', customer: 'Sita Devi', phone: '9123456780', address: 'MG Road, Vijayawada',
        shopId: 'u_shop1', shopName: 'Spice Garden Kitchen', shopWhatsapp: '9848011111', shopAddress: 'MG Road, Vijayawada',
        itemName: 'Masala Dosa', qty: 2, itemTotal: 180, deliveryFee: 40, riderPayout: 30, adminCommission: 18, total: 220,
        paymentMethod: 'UPI', pickupOtp: '5194', deliveryOtp: '8820', status: 'Accepted',
        riderId: null, riderName: '', riderWhatsapp: '', createdAt: '12:30 PM'
      }
    ]));
  }
}
initDefaults();

function getSettings() { return JSON.parse(localStorage.getItem(KEYS.SETTINGS)); }
function saveSettings(s) { localStorage.setItem(KEYS.SETTINGS, JSON.stringify(s)); }
function getUsers() { return JSON.parse(localStorage.getItem(KEYS.USERS)); }
function saveUsers(u) { localStorage.setItem(KEYS.USERS, JSON.stringify(u)); }
function getMenu() { return JSON.parse(localStorage.getItem(KEYS.MENU)); }
function saveMenu(m) { localStorage.setItem(KEYS.MENU, JSON.stringify(m)); }
function getOrders() { return JSON.parse(localStorage.getItem(KEYS.ORDERS)); }
function saveOrders(o) { localStorage.setItem(KEYS.ORDERS, JSON.stringify(o)); }

function loginUser(role, username, password) {
  const users = getUsers();
  const u = users.find(x => x.role === role && x.username === username.trim() && x.password === password);
  if (!u) return { ok: false, msg: 'Invalid username or password.' };
  if (u.suspended) return { ok: false, msg: 'Your account has been suspended by Admin.' };
  localStorage.setItem(KEYS.SESSION_PREFIX + role, u.id);
  return { ok: true, user: u };
}

function registerUser({ role, name, whatsapp, username, password, extra, address }) {
  const users = getUsers();
  if (!name || !whatsapp || !username || !password) {
    return { ok: false, msg: 'Please fill all required fields.' };
  }
  if (users.some(x => x.username.toLowerCase() === username.trim().toLowerCase())) {
    return { ok: false, msg: 'Username already exists. Choose another.' };
  }
  const needsApproval = (role === 'shop' || role === 'rider');
  const newUser = {
    id: 'u_' + Date.now(),
    role,
    username: username.trim(),
    password,
    name: name.trim(),
    whatsapp: whatsapp.trim(),
    address: (address || '').trim(),
    extra: (extra || '').trim(),
    approved: !needsApproval,
    suspended: false,
    online: false,
    lat: 16.5062,
    lng: 80.6480,
    gpsUpdatedAt: ''
  };
  users.push(newUser);
  saveUsers(users);
  localStorage.setItem(KEYS.SESSION_PREFIX + role, newUser.id);
  return { ok: true, user: newUser };
}

function getCurrentUser(role) {
  const id = localStorage.getItem(KEYS.SESSION_PREFIX + role);
  if (!id) return null;
  return getUsers().find(u => u.id === id) || null;
}

function logoutUser(role) {
  localStorage.removeItem(KEYS.SESSION_PREFIX + role);
}

function updateUserProfile(userId, { name, whatsapp, address, extra, password }) {
  const users = getUsers();
  const u = users.find(x => x.id === userId);
  if (!u) return false;
  if (name) u.name = name.trim();
  if (whatsapp) u.whatsapp = whatsapp.trim();
  if (address !== undefined) u.address = address.trim();
  if (extra !== undefined) u.extra = extra.trim();
  if (password) u.password = password;
  saveUsers(users);
  return true;
}

function approveUser(userId) {
  const users = getUsers();
  const u = users.find(x => x.id === userId);
  if (u) { u.approved = true; u.suspended = false; saveUsers(users); }
  return u;
}

function suspendUser(userId) {
  const users = getUsers();
  const u = users.find(x => x.id === userId);
  if (u) { u.suspended = true; u.approved = false; saveUsers(users); }
  return u;
}

function toggleRiderOnline(userId) {
  const users = getUsers();
  const u = users.find(x => x.id === userId);
  if (u) { u.online = !u.online; saveUsers(users); }
  return u;
}

function updateRiderGPS(userId, lat, lng) {
  const users = getUsers();
  const u = users.find(x => x.id === userId);
  if (u) {
    u.lat = Number(lat);
    u.lng = Number(lng);
    u.gpsUpdatedAt = new Date().toLocaleTimeString();
    saveUsers(users);
  }
  return u;
}

function addMenuItem(name, price, category, shopUser) {
  const menu = getMenu();
  menu.push({
    id: Date.now(),
    shopId: shopUser ? shopUser.id : 'u_shop1',
    shopName: shopUser ? shopUser.name : 'Spice Garden Kitchen',
    name: name.trim(),
    price: Number(price),
    category: category.trim() || 'General'
  });
  saveMenu(menu);
}

function deleteMenuItem(id) {
  saveMenu(getMenu().filter(item => item.id !== id));
}

function placeOrder({ customerUser, itemId, qty, paymentMethod }) {
  const menu = getMenu();
  const item = menu.find(m => m.id === Number(itemId));
  if (!item) return null;
  const s = getSettings();
  const users = getUsers();
  const shop = users.find(u => u.id === item.shopId) || users.find(u => u.role === 'shop');
  const q = Math.max(1, Number(qty));
  const itemTotal = item.price * q;
  const deliveryFee = Number(s.deliveryFee);
  const riderPayout = Math.round((deliveryFee * Number(s.riderSharePercent)) / 100);
  const adminCommission = Math.round((itemTotal * Number(s.adminCommissionPercent || 0)) / 100);
  const orders = getOrders();
  const newOrder = {
    id: 'VD-' + (1001 + orders.length),
    customerId: customerUser.id,
    customer: customerUser.name,
    phone: customerUser.whatsapp,
    address: customerUser.address,
    shopId: shop ? shop.id : 'u_shop1',
    shopName: shop ? shop.name : 'Spice Garden Kitchen',
    shopWhatsapp: shop ? shop.whatsapp : '9848011111',
    shopAddress: shop ? shop.address : 'MG Road, Vijayawada',
    itemName: item.name,
    qty: q,
    itemTotal,
    deliveryFee,
    riderPayout,
    adminCommission,
    total: itemTotal + deliveryFee,
    paymentMethod: paymentMethod || 'COD',
    pickupOtp: genOTP(),
    deliveryOtp: genOTP(),
    status: 'Pending',
    riderId: null,
    riderName: '',
    riderWhatsapp: '',
    createdAt: new Date().toLocaleTimeString()
  };
  orders.unshift(newOrder);
  saveOrders(orders);
  return newOrder;
}

function acceptOrder(orderId) {
  const orders = getOrders();
  const o = orders.find(x => x.id === orderId);
  if (o && o.status === 'Pending') {
    o.status = 'Accepted';
    saveOrders(orders);
  }
}

function verifyPickupOtp(orderId, otp, riderUser) {
  const orders = getOrders();
  const o = orders.find(x => x.id === orderId);
  if (!o) return { ok: false, msg: 'Order not found.' };
  if (String(o.pickupOtp) !== String(otp).trim()) return { ok: false, msg: 'Incorrect Pickup OTP.' };
  o.status = 'PickedUp';
  o.riderId = riderUser.id;
  o.riderName = riderUser.name;
  o.riderWhatsapp = riderUser.whatsapp;
  saveOrders(orders);
  return { ok: true, order: o };
}

function verifyDeliveryOtp(orderId, otp) {
  const orders = getOrders();
  const o = orders.find(x => x.id === orderId);
  if (!o) return { ok: false, msg: 'Order not found.' };
  if (String(o.deliveryOtp) !== String(otp).trim()) return { ok: false, msg: 'Incorrect Delivery OTP.' };
  o.status = 'Delivered';
  saveOrders(orders);
  return { ok: true, order: o };
}

function waLink(phone, text) {
  let clean = String(phone || '').replace(/\D/g, '');
  if (clean.length === 10) clean = '91' + clean;
  return 'https://wa.me/' + clean + '?text=' + encodeURIComponent(text || '');
}

function mapsLink(queryOrCoords) {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(queryOrCoords || 'Vijayawada');
}

function renderAuthSection(containerId, role, defaultUsername, onSuccess) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const extraLabel = role === 'shop' ? 'Shop / Cuisine Details' : role === 'rider' ? 'Vehicle Details (e.g. Bike No)' : 'Landmark / Notes';
  const roleTitle = role.charAt(0).toUpperCase() + role.slice(1);
  el.innerHTML = `
    <div class="card" style="max-width:480px;margin:20px auto;">
      <div class="tabs">
        <button type="button" class="tab-btn active" id="tabLoginBtn_${role}">Login (${roleTitle})</button>
        <button type="button" class="tab-btn" id="tabRegBtn_${role}">New Registration</button>
      </div>
      <div id="authMsg_${role}" class="alert hidden"></div>
      <form id="loginForm_${role}">
        <div class="form-group"><label>Username (Default: ${defaultUsername})</label><input id="lUser_${role}" value="${defaultUsername}" required></div>
        <div class="form-group"><label>Password (Default: 123)</label><input id="lPass_${role}" type="password" value="123" required></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">Login as ${roleTitle}</button>
      </form>
      <form id="regForm_${role}" class="hidden">
        <div class="form-group"><label>Full Name / Shop Name</label><input id="rName_${role}" required></div>
        <div class="form-group"><label>WhatsApp Number (10 digits)</label><input id="rWa_${role}" placeholder="9876543210" required></div>
        <div class="form-group"><label>Username</label><input id="rUser_${role}" required></div>
        <div class="form-group"><label>Password</label><input id="rPass_${role}" type="password" required></div>
        <div class="form-group"><label>${extraLabel}</label><input id="rExtra_${role}" required></div>
        <div class="form-group"><label>Address</label><input id="rAddr_${role}" required></div>
        <button type="submit" class="btn btn-success" style="width:100%;">Register ${roleTitle}</button>
      </form>
    </div>`;

  const msgEl = document.getElementById('authMsg_' + role);
  document.getElementById('tabLoginBtn_' + role).onclick = () => {
    document.getElementById('loginForm_' + role).classList.remove('hidden');
    document.getElementById('regForm_' + role).classList.add('hidden');
    document.getElementById('tabLoginBtn_' + role).classList.add('active');
    document.getElementById('tabRegBtn_' + role).classList.remove('active');
    msgEl.classList.add('hidden');
  };
  document.getElementById('tabRegBtn_' + role).onclick = () => {
    document.getElementById('regForm_' + role).classList.remove('hidden');
    document.getElementById('loginForm_' + role).classList.add('hidden');
    document.getElementById('tabRegBtn_' + role).classList.add('active');
    document.getElementById('tabLoginBtn_' + role).classList.remove('active');
    msgEl.classList.add('hidden');
  };
  document.getElementById('loginForm_' + role).onsubmit = (e) => {
    e.preventDefault();
    const res = loginUser(role, document.getElementById('lUser_' + role).value, document.getElementById('lPass_' + role).value);
    if (!res.ok) { msgEl.textContent = res.msg; msgEl.classList.remove('hidden'); return; }
    onSuccess();
  };
  document.getElementById('regForm_' + role).onsubmit = (e) => {
    e.preventDefault();
    const res = registerUser({
      role,
      name: document.getElementById('rName_' + role).value,
      whatsapp: document.getElementById('rWa_' + role).value,
      username: document.getElementById('rUser_' + role).value,
      password: document.getElementById('rPass_' + role).value,
      extra: document.getElementById('rExtra_' + role).value,
      address: document.getElementById('rAddr_' + role).value
    });
    if (!res.ok) { msgEl.textContent = res.msg; msgEl.classList.remove('hidden'); return; }
    onSuccess();
  };
}

function renderProfileSection(containerId, role, user, onUpdate) {
  const el = document.getElementById(containerId);
  if (!el || !user) return;
  const extraLabel = role === 'shop' ? 'Shop / Cuisine Details' : role === 'rider' ? 'Vehicle Details' : 'Landmark / Notes';
  el.innerHTML = `
    <div class="card">
      <h3>My Profile (${user.username})</h3>
      <form id="profForm_${role}">
        <div class="grid">
          <div class="form-group"><label>Name</label><input id="pName_${role}" value="${user.name}" required></div>
          <div class="form-group"><label>WhatsApp Number</label><input id="pWa_${role}" value="${user.whatsapp}" required></div>
          <div class="form-group"><label>${extraLabel}</label><input id="pExtra_${role}" value="${user.extra || ''}"></div>
          <div class="form-group"><label>Address</label><input id="pAddr_${role}" value="${user.address || ''}"></div>
          <div class="form-group"><label>New Password (optional)</label><input id="pPass_${role}" type="password" placeholder="Leave blank to keep"></div>
        </div>
        <div class="flex-row">
          <button type="submit" class="btn btn-primary btn-sm">Save Profile</button>
          <span id="profSaved_${role}" class="status-pill"></span>
        </div>
      </form>
    </div>`;
  document.getElementById('profForm_' + role).onsubmit = (e) => {
    e.preventDefault();
    updateUserProfile(user.id, {
      name: document.getElementById('pName_' + role).value,
      whatsapp: document.getElementById('pWa_' + role).value,
      extra: document.getElementById('pExtra_' + role).value,
      address: document.getElementById('pAddr_' + role).value,
      password: document.getElementById('pPass_' + role).value
    });
    document.getElementById('profSaved_' + role).textContent = 'Profile Updated!';
    if (onUpdate) onUpdate();
  };
}
