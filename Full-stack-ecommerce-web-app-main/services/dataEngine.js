const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const slugify = require('slugify');
const uniqueid = require('uniqueid');

const User = require('../models/User');
const Category = require('../models/Category');
const SubCategory = require('../models/SubCategory');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Coupon = require('../models/Coupon');
const { buildSeedData, hashPassword, verifyPassword } = require('../data/seedData');
const { sendOrderConfirmationEmail } = require('../services/mailer');

const DB_FILE = path.join(__dirname, '..', 'data', 'vespera-db.json');

let mode = 'local'; // 'mongo' | 'local'
let localDb = null;

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function loadLocalDb() {
  ensureDir(path.dirname(DB_FILE));
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
        if ((parsed.catalogVersion || 1) < 6) {
          const fresh = buildSeedData();
          parsed.catalogVersion = 6;
          parsed.categories = fresh.categories;
          parsed.subs = fresh.subs;
          parsed.products = fresh.products;
          parsed.emails = parsed.emails || [];
          parsed.users.forEach((u) => {
            const seedMatch = fresh.users.find((su) => su.email === u.email);
            if (!u.savedAddresses || !u.savedAddresses.length) {
              u.savedAddresses = seedMatch?.savedAddresses || (u.address?.address1 ? [{ _id: makeId('addr'), label: 'Primary Address', ...u.address, isDefault: true }] : []);
            }
            if (!u.savedPaymentMethods || !u.savedPaymentMethods.length) {
              u.savedPaymentMethods = seedMatch?.savedPaymentMethods || [];
            }
          });
          localDb = parsed;
          saveLocalDb();
          return localDb;
        }
        localDb = parsed;
        return localDb;
      }
    } catch (err) {
      console.warn('Failed to read local DB, re-seeding:', err.message);
    }
  }
  localDb = buildSeedData();
  saveLocalDb();
  return localDb;
}

function saveLocalDb() {
  if (!localDb) return;
  ensureDir(path.dirname(DB_FILE));
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(localDb, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function clone(obj) {
  return obj ? JSON.parse(JSON.stringify(obj)) : obj;
}

function sanitizeUser(user) {
  if (!user) return null;
  const copy = clone(user);
  delete copy.passwordHash;
  return copy;
}

function populateProduct(product) {
  if (!product) return null;
  const copy = clone(product);
  if (copy.category && typeof copy.category === 'string') {
    copy.category = clone(localDb.categories.find((c) => c._id === copy.category)) || copy.category;
  }
  if (Array.isArray(copy.subs)) {
    copy.subs = copy.subs.map((sid) => {
      if (typeof sid === 'string') {
        return clone(localDb.subs.find((s) => s._id === sid)) || sid;
      }
      return sid;
    });
  }
  return copy;
}

function populateOrder(order) {
  if (!order) return null;
  const copy = clone(order);
  copy.products = (copy.products || []).map((item) => {
    const prod =
      typeof item.product === 'string'
        ? localDb.products.find((p) => p._id === item.product)
        : item.product;
    return {
      ...item,
      product: prod
        ? populateProduct(prod)
        : {
            _id: item.product,
            title: item.title || 'Vespera Archive Piece',
            price: item.price || 0,
            brand: item.brand || 'Maison Vespera',
            color: item.color || 'Black',
            shipping: 'Yes',
            images: item.image ? [{ url: item.image }] : [],
          },
    };
  });
  if (copy.orderdBy && typeof copy.orderdBy === 'string') {
    const u = localDb.users.find((usr) => usr._id === copy.orderdBy);
    if (u) {
      copy.orderdBy = { _id: u._id, name: u.name, email: u.email, tier: u.tier };
    }
  }
  return copy;
}

async function initDatabase() {
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl && dbUrl.trim()) {
    try {
      await mongoose.connect(dbUrl, { serverSelectionTimeoutMS: 3500 });
      mode = 'mongo';
      console.log('Database connected successfully (MongoDB)');
      await seedMongoIfEmpty();
      return { mode };
    } catch (err) {
      console.warn('MongoDB connection unavailable, activating Vespera Local Persistent Engine:', err.message);
    }
  } else {
    console.log('DATABASE_URL not configured — activating Vespera Local Persistent Engine (data/vespera-db.json)');
  }
  mode = 'local';
  loadLocalDb();
  return { mode };
}

async function seedMongoIfEmpty() {
  const count = await Product.countDocuments();
  if (count > 0) return;
  const seed = buildSeedData();
  const catMap = {};
  for (const c of seed.categories) {
    const created = await new Category({
      name: c.name,
      slug: c.slug,
      images: c.images,
    }).save();
    catMap[c._id] = created._id;
  }
  const subMap = {};
  for (const s of seed.subs) {
    const created = await new SubCategory({
      name: s.name,
      slug: s.slug,
      parent: catMap[s.parent],
      images: s.images,
    }).save();
    subMap[s._id] = created._id;
  }
  const userMap = {};
  for (const u of seed.users) {
    const existing = await User.findOne({ email: u.email });
    if (existing) {
      userMap[u._id] = existing._id;
    } else {
      const created = await new User({
        name: u.name,
        email: u.email,
        passwordHash: u.passwordHash,
        role: u.role,
        tier: u.tier,
        phone: u.phone,
        address: u.address,
      }).save();
      userMap[u._id] = created._id;
    }
  }
  for (const p of seed.products) {
    await new Product({
      ...p,
      _id: undefined,
      category: catMap[p.category],
      subs: (p.subs || []).map((sid) => subMap[sid]).filter(Boolean),
      ratings: (p.ratings || []).map((r) => ({
        ...r,
        postedBy: userMap[r.postedBy] || undefined,
      })),
    }).save();
  }
  for (const cpn of seed.coupons) {
    await Coupon.findOneAndUpdate(
      { name: cpn.name },
      { name: cpn.name, discount: cpn.discount, expiry: cpn.expiry },
      { upsert: true, new: true }
    );
  }
  console.log('Seeded MongoDB with Maison Vespera luxury catalog');
}

function getMode() {
  return mode;
}

function getAverageRating(product) {
  if (!product || !Array.isArray(product.ratings) || product.ratings.length === 0) return 0;
  const sum = product.ratings.reduce((acc, r) => acc + Number(r.star || 0), 0);
  return sum / product.ratings.length;
}

/* ==================== USERS ==================== */
const users = {
  async findByEmail(email, includePassword = false) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized) return null;
    if (mode === 'mongo') {
      const q = User.findOne({ email: normalized });
      if (includePassword) q.select('+passwordHash');
      const doc = await q.exec();
      return doc ? doc.toObject() : null;
    }
    const found = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    return found ? (includePassword ? clone(found) : sanitizeUser(found)) : null;
  },

  async findById(id) {
    if (mode === 'mongo') {
      const doc = await User.findById(id).exec();
      return doc ? doc.toObject() : null;
    }
    const found = localDb.users.find((u) => u._id === id);
    return sanitizeUser(found);
  },

  async createOrUpdateFromOAuth({ name, email, picture }) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode === 'mongo') {
      let user = await User.findOneAndUpdate({ email: normalized }, { name, picture }, { new: true });
      if (!user) {
        user = await new User({
          email: normalized,
          name: name || normalized.split('@')[0],
          picture,
        }).save();
      }
      return user.toObject();
    }
    let idx = localDb.users.findIndex((u) => u.email.toLowerCase() === normalized);
    const now = new Date().toISOString();
    if (idx !== -1) {
      localDb.users[idx] = {
        ...localDb.users[idx],
        name: name || localDb.users[idx].name,
        picture: picture || localDb.users[idx].picture,
        updatedAt: now,
      };
      saveLocalDb();
      return sanitizeUser(localDb.users[idx]);
    }
    const created = {
      _id: makeId('usr'),
      name: name || normalized.split('@')[0],
      email: normalized,
      picture: picture || '',
      role: 'subscriber',
      tier: 'Private Client',
      wishlist: [],
      address: {},
      createdAt: now,
      updatedAt: now,
    };
    localDb.users.push(created);
    saveLocalDb();
    return sanitizeUser(created);
  },

  async register({ name, email, password }) {
    const normalized = String(email || '').trim().toLowerCase();
    const existing = await users.findByEmail(normalized);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }
    const passwordHash = hashPassword(password);
    if (mode === 'mongo') {
      const created = await new User({
        name: name || normalized.split('@')[0],
        email: normalized,
        passwordHash,
        role: 'subscriber',
        tier: 'Private Client',
      }).save();
      return sanitizeUser(created.toObject());
    }
    const now = new Date().toISOString();
    const created = {
      _id: makeId('usr'),
      name: name || normalized.split('@')[0],
      email: normalized,
      passwordHash,
      role: 'subscriber',
      tier: 'Private Client',
      wishlist: [],
      address: {},
      createdAt: now,
      updatedAt: now,
    };
    localDb.users.push(created);
    saveLocalDb();
    return sanitizeUser(created);
  },

  async authenticate(email, password) {
    const user = await users.findByEmail(email, true);
    if (!user || !user.passwordHash) return null;
    const valid = verifyPassword(password, user.passwordHash);
    if (!valid) return null;
    return sanitizeUser(user);
  },

  async updatePassword(email, newPassword) {
    const normalized = String(email || '').trim().toLowerCase();
    const passwordHash = hashPassword(newPassword);
    if (mode === 'mongo') {
      await User.findOneAndUpdate({ email: normalized }, { passwordHash }).exec();
      return true;
    }
    const idx = localDb.users.findIndex((u) => u.email.toLowerCase() === normalized);
    if (idx === -1) return false;
    localDb.users[idx].passwordHash = passwordHash;
    localDb.users[idx].updatedAt = new Date().toISOString();
    saveLocalDb();
    return true;
  },

  async updateProfile(email, data) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode === 'mongo') {
      const updated = await User.findOneAndUpdate(
        { email: normalized },
        { $set: { name: data.name, phone: data.phone, address: data.address } },
        { new: true }
      ).exec();
      return sanitizeUser(updated ? updated.toObject() : null);
    }
    const idx = localDb.users.findIndex((u) => u.email.toLowerCase() === normalized);
    if (idx === -1) return null;
    localDb.users[idx] = {
      ...localDb.users[idx],
      name: data.name ?? localDb.users[idx].name,
      phone: data.phone ?? localDb.users[idx].phone,
      address: data.address ?? localDb.users[idx].address,
      updatedAt: new Date().toISOString(),
    };
    saveLocalDb();
    return sanitizeUser(localDb.users[idx]);
  },

  async saveAddress(email, address) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode === 'mongo') {
      await User.findOneAndUpdate({ email: normalized }, { address }).exec();
      return { ok: true, address };
    }
    const idx = localDb.users.findIndex((u) => u.email.toLowerCase() === normalized);
    if (idx !== -1) {
      localDb.users[idx].address = address;
      localDb.users[idx].updatedAt = new Date().toISOString();
      saveLocalDb();
    }
    return { ok: true, address };
  },

  async addSavedAddress(email, addrPayload) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode !== 'local') return [];
    const user = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) throw new Error('User not found');
    user.savedAddresses = user.savedAddresses || [];
    const newAddr = {
      _id: makeId('addr'),
      label: addrPayload.label || 'Residence',
      name: addrPayload.name || user.name || '',
      email: addrPayload.email || user.email,
      number: addrPayload.number || user.phone || '+91 98252 65692',
      address1: addrPayload.address1 || '',
      address2: addrPayload.address2 || '',
      city: addrPayload.city || 'Ahmedabad',
      state: addrPayload.state || 'Gujarat',
      zipcode: addrPayload.zipcode || '380054',
      country: addrPayload.country || 'India',
      isDefault: Boolean(addrPayload.isDefault) || user.savedAddresses.length === 0,
    };
    if (newAddr.isDefault) {
      user.savedAddresses.forEach((a) => (a.isDefault = false));
      user.address = { ...newAddr };
    }
    user.savedAddresses.unshift(newAddr);
    saveLocalDb();
    return clone(user.savedAddresses);
  },

  async setDefaultAddress(email, addressId) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode !== 'local') return [];
    const user = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) throw new Error('User not found');
    user.savedAddresses = (user.savedAddresses || []).map((a) => {
      const match = a._id === addressId;
      if (match) user.address = { ...a };
      return { ...a, isDefault: match };
    });
    saveLocalDb();
    return clone(user.savedAddresses);
  },

  async removeSavedAddress(email, addressId) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode !== 'local') return [];
    const user = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) throw new Error('User not found');
    user.savedAddresses = (user.savedAddresses || []).filter((a) => a._id !== addressId);
    if (user.savedAddresses.length && !user.savedAddresses.some((a) => a.isDefault)) {
      user.savedAddresses[0].isDefault = true;
      user.address = { ...user.savedAddresses[0] };
    }
    saveLocalDb();
    return clone(user.savedAddresses);
  },

  async addSavedPaymentMethod(email, pmPayload) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode !== 'local') return [];
    const user = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) throw new Error('User not found');
    user.savedPaymentMethods = user.savedPaymentMethods || [];
    const newPm = {
      _id: makeId('pm'),
      kind: pmPayload.kind || 'upi', // 'upi' | 'wallet' | 'card'
      label: pmPayload.label || (pmPayload.kind === 'card' ? 'Saved Card' : pmPayload.kind === 'wallet' ? 'Digital Wallet' : 'UPI ID'),
      upiId: pmPayload.upiId || '',
      provider: pmPayload.provider || '',
      walletName: pmPayload.walletName || '',
      handle: pmPayload.handle || '',
      balanceUsd: pmPayload.kind === 'wallet' ? Number(pmPayload.balanceUsd || 500) : undefined,
      brand: pmPayload.brand || 'Visa',
      last4: pmPayload.last4 || '',
      expiry: pmPayload.expiry || '',
      holder: pmPayload.holder || '',
      isDefault: Boolean(pmPayload.isDefault) || user.savedPaymentMethods.length === 0,
    };
    if (newPm.isDefault) {
      user.savedPaymentMethods.forEach((p) => (p.isDefault = false));
    }
    user.savedPaymentMethods.unshift(newPm);
    saveLocalDb();
    return clone(user.savedPaymentMethods);
  },

  async setDefaultPaymentMethod(email, pmId) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode !== 'local') return [];
    const user = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) throw new Error('User not found');
    user.savedPaymentMethods = (user.savedPaymentMethods || []).map((p) => ({
      ...p,
      isDefault: p._id === pmId,
    }));
    saveLocalDb();
    return clone(user.savedPaymentMethods);
  },

  async removeSavedPaymentMethod(email, pmId) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode !== 'local') return [];
    const user = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) throw new Error('User not found');
    user.savedPaymentMethods = (user.savedPaymentMethods || []).filter((p) => p._id !== pmId);
    if (user.savedPaymentMethods.length && !user.savedPaymentMethods.some((p) => p.isDefault)) {
      user.savedPaymentMethods[0].isDefault = true;
    }
    saveLocalDb();
    return clone(user.savedPaymentMethods);
  },

  async addToWishlist(email, productId) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode === 'mongo') {
      const user = await User.findOneAndUpdate(
        { email: normalized },
        { $addToSet: { wishlist: productId } },
        { new: true }
      )
        .populate('wishlist')
        .exec();
      return { ok: true, wishlist: user ? user.wishlist : [] };
    }
    const user = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    if (user) {
      user.wishlist = user.wishlist || [];
      if (!user.wishlist.includes(productId)) {
        user.wishlist.push(productId);
        saveLocalDb();
      }
      const populated = user.wishlist
        .map((id) => populateProduct(localDb.products.find((p) => p._id === id)))
        .filter(Boolean);
      return { ok: true, wishlist: populated };
    }
    return { ok: true, wishlist: [] };
  },

  async getWishlist(email) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode === 'mongo') {
      const list = await User.findOne({ email: normalized }).select('wishlist').populate('wishlist').exec();
      return list || { wishlist: [] };
    }
    const user = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) return { wishlist: [] };
    const populated = (user.wishlist || [])
      .map((id) => populateProduct(localDb.products.find((p) => p._id === id)))
      .filter(Boolean);
    return { wishlist: populated };
  },

  async removeFromWishlist(email, productId) {
    const normalized = String(email || '').trim().toLowerCase();
    if (mode === 'mongo') {
      await User.findOneAndUpdate({ email: normalized }, { $pull: { wishlist: productId } }).exec();
      return { ok: true };
    }
    const user = localDb.users.find((u) => u.email.toLowerCase() === normalized);
    if (user) {
      user.wishlist = (user.wishlist || []).filter((id) => id !== productId);
      saveLocalDb();
    }
    return { ok: true };
  },

  async listAll() {
    if (mode === 'mongo') {
      const docs = await User.find({}).select('-passwordHash').sort({ createdAt: -1 }).exec();
      return docs.map((d) => d.toObject());
    }
    return clone(localDb.users || [])
      .map(sanitizeUser)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async updateAdminControls(userId, { role, tier, suspended }, actorEmail) {
    if (mode === 'local') {
      const idx = localDb.users.findIndex((u) => u._id === userId);
      if (idx === -1) throw new Error('User not found');
      const target = localDb.users[idx];
      if (target.email.toLowerCase() === String(actorEmail || '').toLowerCase()) {
        if (role && role !== 'admin') throw new Error('Cannot remove your own admin privileges');
        if (suspended === true) throw new Error('Cannot suspend your own active admin account');
      }
      if (role && ['admin', 'subscriber'].includes(role)) target.role = role;
      if (typeof tier === 'string' && tier.trim()) target.tier = tier.trim();
      if (typeof suspended === 'boolean') target.suspended = suspended;
      target.updatedAt = new Date().toISOString();
      saveLocalDb();
      return sanitizeUser(target);
    }
    const update = {};
    if (role && ['admin', 'subscriber'].includes(role)) update.role = role;
    if (typeof tier === 'string' && tier.trim()) update.tier = tier.trim();
    const doc = await User.findByIdAndUpdate(userId, update, { new: true }).select('-passwordHash').exec();
    return doc ? doc.toObject() : null;
  },
};

/* ==================== CATEGORIES ==================== */
const categories = {
  async listAllEmails() {
    if (mode === 'mongo') return [];
    return clone((localDb.emails || []).slice().sort((a, b) => new Date(b.sentAt || 0) - new Date(a.sentAt || 0)));
  },

  async getExecutiveOverview() {
    const base = await orders.getAnalytics();
    const allOrders = await orders.listAll();
    const allProducts = await products.listAll(500);
    const allUsers = await users.listAll();
    const allSubs = await subscribers.list();
    const allEmails = await orders.listAllEmails();
    const allCoupons = await coupons.list();

    // Payment method split
    const paymentMix = {};
    for (const o of allOrders) {
      const types = o.paymentIntent?.payment_method_types || ['card'];
      let label = 'Card Vault';
      if (types.includes('upi')) label = 'UPI Instant';
      else if (types.includes('wallet')) label = 'Wallet';
      else if (types.includes('cod') || o.paymentIntent?.status === 'Cash on Delivery') label = 'COD';
      const amt = Number((o.paymentIntent?.amount || 0) / 100);
      if (!paymentMix[label]) paymentMix[label] = { method: label, count: 0, amount: 0 };
      paymentMix[label].count += 1;
      paymentMix[label].amount += amt;
    }

    // Gender revenue & SKU split
    const genderMap = {};
    const brandMap = {};
    const sectionMap = {};
    for (const p of allProducts) {
      const g = p.gender || 'Unisex';
      if (!genderMap[g]) genderMap[g] = { gender: g, products: 0, unitsSold: 0, revenue: 0, stock: 0 };
      genderMap[g].products += 1;
      genderMap[g].unitsSold += Number(p.sold || 0);
      genderMap[g].revenue += Number(p.sold || 0) * Number(p.price || 0);
      genderMap[g].stock += Number(p.quantity || 0);

      const b = p.brand || 'Other';
      if (!brandMap[b]) brandMap[b] = { brand: b, products: 0, unitsSold: 0, revenue: 0 };
      brandMap[b].products += 1;
      brandMap[b].unitsSold += Number(p.sold || 0);
      brandMap[b].revenue += Number(p.sold || 0) * Number(p.price || 0);

      const sec = p.section || 'General';
      if (!sectionMap[sec]) sectionMap[sec] = { section: sec, products: 0, revenue: 0 };
      sectionMap[sec].products += 1;
      sectionMap[sec].revenue += Number(p.sold || 0) * Number(p.price || 0);
    }

    // Monthly revenue series (6-month window from live orders + catalog sales baseline)
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: d.toLocaleString('en-US', { month: 'short' }),
        revenue: 0,
        orders: 0,
      });
    }
    for (const o of allOrders) {
      if (o.orderStatus === 'Cancelled') continue;
      const dt = new Date(o.createdAt || Date.now());
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) {
        bucket.revenue += Number((o.paymentIntent?.amount || 0) / 100);
        bucket.orders += 1;
      }
    }

    const activeOrdersCount = allOrders.filter((o) => o.orderStatus !== 'Cancelled').length;
    const completedCount = allOrders.filter((o) => ['Completed', 'Dispatched'].includes(o.orderStatus)).length;
    const fulfillmentRate = activeOrdersCount ? Math.round((completedCount / activeOrdersCount) * 100) : 100;
    const inventoryValuation = allProducts.reduce((s, p) => s + Number(p.price || 0) * Number(p.quantity || 0), 0);

    return {
      ...base,
      totalCustomers: allUsers.length,
      adminCount: allUsers.filter((u) => u.role === 'admin').length,
      totalSubscribers: allSubs.length,
      totalEmailsSent: allEmails.length,
      activeCoupons: allCoupons.filter((c) => new Date(c.expiry) >= new Date()).length,
      fulfillmentRate,
      inventoryValuation,
      paymentMix: Object.values(paymentMix),
      genderBreakdown: Object.values(genderMap).sort((a, b) => b.revenue - a.revenue),
      brandLeaderboard: Object.values(brandMap).sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      sectionBreakdown: Object.values(sectionMap).sort((a, b) => b.revenue - a.revenue),
      monthlySeries: months,
      recentOrders: allOrders.slice(0, 6),
      recentAuditLogs: (localDb?.auditLogs || []).slice(0, 8),
    };
  },

  async list() {
    if (mode === 'mongo') {
      return await Category.find({}).sort({ createdAt: -1 }).exec();
    }
    return clone(localDb.categories)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((cat) => ({
        ...cat,
        productCount: localDb.products.filter((p) => p.category === cat._id).length,
      }));
  },

  async create({ name, images, description }) {
    const slug = slugify(name, { lower: true, strict: true });
    if (mode === 'mongo') {
      return await new Category({ name, images, slug }).save();
    }
    if (localDb.categories.some((c) => c.slug === slug)) {
      throw new Error('Category already exists');
    }
    const now = new Date().toISOString();
    const created = {
      _id: makeId('cat'),
      name: name.trim(),
      slug,
      description: description || '',
      images: images || [],
      createdAt: now,
      updatedAt: now,
    };
    localDb.categories.push(created);
    saveLocalDb();
    return clone(created);
  },

  async read(slug) {
    if (mode === 'mongo') {
      const category = await Category.findOne({ slug }).exec();
      const prods = category ? await Product.find({ category }).populate('category').populate('subs') : [];
      return { category, products: prods };
    }
    const category = localDb.categories.find((c) => c.slug === slug) || null;
    let prods = [];
    if (category) {
      if (slug === 'men' || slug === 'women') {
        const targetGender = slug === 'men' ? 'men' : 'women';
        prods = localDb.products
          .filter((p) => p.category === category._id || String(p.gender || '').toLowerCase() === targetGender)
          .map(populateProduct);
      } else {
        prods = localDb.products.filter((p) => p.category === category._id).map(populateProduct);
      }
    }
    return { category: clone(category), products: prods };
  },

  async update(slug, { name, images, description }) {
    const newSlug = slugify(name, { lower: true, strict: true });
    if (mode === 'mongo') {
      return await Category.findOneAndUpdate(
        { slug },
        { name, slug: newSlug, images },
        { new: true }
      ).exec();
    }
    const idx = localDb.categories.findIndex((c) => c.slug === slug);
    if (idx === -1) return null;
    localDb.categories[idx] = {
      ...localDb.categories[idx],
      name: name.trim(),
      slug: newSlug,
      images: images ?? localDb.categories[idx].images,
      description: description ?? localDb.categories[idx].description,
      updatedAt: new Date().toISOString(),
    };
    saveLocalDb();
    return clone(localDb.categories[idx]);
  },

  async remove(slug) {
    if (mode === 'mongo') {
      return await Category.findOneAndDelete({ slug }).exec();
    }
    const idx = localDb.categories.findIndex((c) => c.slug === slug);
    if (idx === -1) return null;
    const [deleted] = localDb.categories.splice(idx, 1);
    saveLocalDb();
    return clone(deleted);
  },

  async getSubs(parentId) {
    if (mode === 'mongo') {
      return await SubCategory.find({ parent: parentId }).exec();
    }
    return clone(localDb.subs.filter((s) => s.parent === parentId));
  },
};

/* ==================== SUBCATEGORIES ==================== */
const subs = {
  async listAllEmails() {
    if (mode === 'mongo') return [];
    return clone((localDb.emails || []).slice().sort((a, b) => new Date(b.sentAt || 0) - new Date(a.sentAt || 0)));
  },

  async getExecutiveOverview() {
    const base = await orders.getAnalytics();
    const allOrders = await orders.listAll();
    const allProducts = await products.listAll(500);
    const allUsers = await users.listAll();
    const allSubs = await subscribers.list();
    const allEmails = await orders.listAllEmails();
    const allCoupons = await coupons.list();

    // Payment method split
    const paymentMix = {};
    for (const o of allOrders) {
      const types = o.paymentIntent?.payment_method_types || ['card'];
      let label = 'Card Vault';
      if (types.includes('upi')) label = 'UPI Instant';
      else if (types.includes('wallet')) label = 'Wallet';
      else if (types.includes('cod') || o.paymentIntent?.status === 'Cash on Delivery') label = 'COD';
      const amt = Number((o.paymentIntent?.amount || 0) / 100);
      if (!paymentMix[label]) paymentMix[label] = { method: label, count: 0, amount: 0 };
      paymentMix[label].count += 1;
      paymentMix[label].amount += amt;
    }

    // Gender revenue & SKU split
    const genderMap = {};
    const brandMap = {};
    const sectionMap = {};
    for (const p of allProducts) {
      const g = p.gender || 'Unisex';
      if (!genderMap[g]) genderMap[g] = { gender: g, products: 0, unitsSold: 0, revenue: 0, stock: 0 };
      genderMap[g].products += 1;
      genderMap[g].unitsSold += Number(p.sold || 0);
      genderMap[g].revenue += Number(p.sold || 0) * Number(p.price || 0);
      genderMap[g].stock += Number(p.quantity || 0);

      const b = p.brand || 'Other';
      if (!brandMap[b]) brandMap[b] = { brand: b, products: 0, unitsSold: 0, revenue: 0 };
      brandMap[b].products += 1;
      brandMap[b].unitsSold += Number(p.sold || 0);
      brandMap[b].revenue += Number(p.sold || 0) * Number(p.price || 0);

      const sec = p.section || 'General';
      if (!sectionMap[sec]) sectionMap[sec] = { section: sec, products: 0, revenue: 0 };
      sectionMap[sec].products += 1;
      sectionMap[sec].revenue += Number(p.sold || 0) * Number(p.price || 0);
    }

    // Monthly revenue series (6-month window from live orders + catalog sales baseline)
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: d.toLocaleString('en-US', { month: 'short' }),
        revenue: 0,
        orders: 0,
      });
    }
    for (const o of allOrders) {
      if (o.orderStatus === 'Cancelled') continue;
      const dt = new Date(o.createdAt || Date.now());
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) {
        bucket.revenue += Number((o.paymentIntent?.amount || 0) / 100);
        bucket.orders += 1;
      }
    }

    const activeOrdersCount = allOrders.filter((o) => o.orderStatus !== 'Cancelled').length;
    const completedCount = allOrders.filter((o) => ['Completed', 'Dispatched'].includes(o.orderStatus)).length;
    const fulfillmentRate = activeOrdersCount ? Math.round((completedCount / activeOrdersCount) * 100) : 100;
    const inventoryValuation = allProducts.reduce((s, p) => s + Number(p.price || 0) * Number(p.quantity || 0), 0);

    return {
      ...base,
      totalCustomers: allUsers.length,
      adminCount: allUsers.filter((u) => u.role === 'admin').length,
      totalSubscribers: allSubs.length,
      totalEmailsSent: allEmails.length,
      activeCoupons: allCoupons.filter((c) => new Date(c.expiry) >= new Date()).length,
      fulfillmentRate,
      inventoryValuation,
      paymentMix: Object.values(paymentMix),
      genderBreakdown: Object.values(genderMap).sort((a, b) => b.revenue - a.revenue),
      brandLeaderboard: Object.values(brandMap).sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      sectionBreakdown: Object.values(sectionMap).sort((a, b) => b.revenue - a.revenue),
      monthlySeries: months,
      recentOrders: allOrders.slice(0, 6),
      recentAuditLogs: (localDb?.auditLogs || []).slice(0, 8),
    };
  },

  async list() {
    if (mode === 'mongo') {
      return await SubCategory.find({}).sort({ createdAt: -1 }).exec();
    }
    return clone(localDb.subs).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async create({ name, parent, images }) {
    const slug = slugify(name, { lower: true, strict: true });
    if (mode === 'mongo') {
      return await new SubCategory({ name, parent, slug, images }).save();
    }
    if (localDb.subs.some((s) => s.slug === slug)) {
      throw new Error('Sub-category already exists');
    }
    const now = new Date().toISOString();
    const created = {
      _id: makeId('sub'),
      name: name.trim(),
      parent,
      slug,
      images: images || [],
      createdAt: now,
      updatedAt: now,
    };
    localDb.subs.push(created);
    saveLocalDb();
    return clone(created);
  },

  async read(slug) {
    if (mode === 'mongo') {
      const sub = await SubCategory.findOne({ slug }).exec();
      const prods = sub ? await Product.find({ subs: sub }).populate('category').populate('subs') : [];
      return { sub, products: prods };
    }
    const sub = localDb.subs.find((s) => s.slug === slug) || null;
    const prods = sub
      ? localDb.products.filter((p) => (p.subs || []).includes(sub._id)).map(populateProduct)
      : [];
    return { sub: clone(sub), products: prods };
  },

  async update(slug, { name, parent, images }) {
    const newSlug = slugify(name, { lower: true, strict: true });
    if (mode === 'mongo') {
      return await SubCategory.findOneAndUpdate(
        { slug },
        { name, parent, slug: newSlug, images },
        { new: true }
      ).exec();
    }
    const idx = localDb.subs.findIndex((s) => s.slug === slug);
    if (idx === -1) return null;
    localDb.subs[idx] = {
      ...localDb.subs[idx],
      name: name.trim(),
      parent: parent || localDb.subs[idx].parent,
      slug: newSlug,
      images: images ?? localDb.subs[idx].images,
      updatedAt: new Date().toISOString(),
    };
    saveLocalDb();
    return clone(localDb.subs[idx]);
  },

  async remove(slug) {
    if (mode === 'mongo') {
      return await SubCategory.findOneAndDelete({ slug }).exec();
    }
    const idx = localDb.subs.findIndex((s) => s.slug === slug);
    if (idx === -1) return null;
    const [deleted] = localDb.subs.splice(idx, 1);
    saveLocalDb();
    return clone(deleted);
  },
};

/* ==================== PRODUCTS ==================== */
const products = {
  async create(body) {
    const slugBase = slugify(body.title, { lower: true, strict: true });
    if (mode === 'mongo') {
      const exists = await Product.findOne({ slug: slugBase });
      const slug = exists ? `${slugBase}-${Date.now().toString(36)}` : slugBase;
      return await new Product({ ...body, slug }).save();
    }
    const exists = localDb.products.some((p) => p.slug === slugBase);
    const slug = exists ? `${slugBase}-${Date.now().toString(36)}` : slugBase;
    const now = new Date().toISOString();
    const created = {
      _id: makeId('prd'),
      sku: body.sku || `VSP-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      title: body.title,
      subtitle: body.subtitle || '',
      slug,
      description: body.description,
      craftsmanship: body.craftsmanship || 'Handcrafted in our Maison Vespera atelier.',
      price: Number(body.price),
      originalPrice: body.originalPrice ? Number(body.originalPrice) : undefined,
      badge: body.badge || 'New Arrival',
      featured: Boolean(body.featured),
      category: body.category || '',
      subs: Array.isArray(body.subs) ? body.subs : [],
      quantity: Number(body.quantity || 0),
      sold: Number(body.sold || 0),
      images: Array.isArray(body.images) ? body.images : [],
      shipping: body.shipping || 'Yes',
      color: body.color || 'Black',
      colors: Array.isArray(body.colors) && body.colors.length ? body.colors : [body.color || 'Black'],
      sizes: Array.isArray(body.sizes) && body.sizes.length ? body.sizes : ['Standard'],
      brand: body.brand || 'Maison Vespera',
      specs: Array.isArray(body.specs) ? body.specs : [],
      ratings: [],
      createdAt: now,
      updatedAt: now,
    };
    localDb.products.unshift(created);
    saveLocalDb();
    return populateProduct(created);
  },

  async listAll(count = 100) {
    const limit = parseInt(count, 10) || 100;
    if (mode === 'mongo') {
      return await Product.find({})
        .limit(limit)
        .populate('category')
        .populate('subs')
        .sort([['createdAt', 'desc']])
        .exec();
    }
    return localDb.products
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit)
      .map(populateProduct);
  },

  async count() {
    if (mode === 'mongo') {
      return await Product.find({}).estimatedDocumentCount();
    }
    return localDb.products.length;
  },

  async list({ sort = 'createdAt', order = 'desc', page = 1, perPage = 8 }) {
    const currentPage = Number(page) || 1;
    const limit = Number(perPage) || 8;
    if (mode === 'mongo') {
      return await Product.find({})
        .skip((currentPage - 1) * limit)
        .populate('category')
        .populate('subs')
        .sort([[sort, order]])
        .limit(limit)
        .exec();
    }
    const dir = order === 'asc' ? 1 : -1;
    const sorted = localDb.products.slice().sort((a, b) => {
      if (sort === 'price' || sort === 'sold' || sort === 'quantity') {
        return ((a[sort] || 0) - (b[sort] || 0)) * dir;
      }
      if (sort === 'rating') {
        return (getAverageRating(a) - getAverageRating(b)) * dir;
      }
      return (new Date(a[sort] || a.createdAt) - new Date(b[sort] || b.createdAt)) * dir;
    });
    const start = (currentPage - 1) * limit;
    return sorted.slice(start, start + limit).map(populateProduct);
  },

  async read(slug) {
    if (mode === 'mongo') {
      return await Product.findOne({ slug }).populate('category').populate('subs').exec();
    }
    const found = localDb.products.find((p) => p.slug === slug);
    return populateProduct(found);
  },

  async update(slug, body) {
    const nextSlug = body.title ? slugify(body.title, { lower: true, strict: true }) : slug;
    if (mode === 'mongo') {
      const payload = { ...body };
      if (body.title) payload.slug = nextSlug;
      if (body._id) {
        return await Product.findByIdAndUpdate(body._id, payload, { new: true }).exec();
      }
      return await Product.findOneAndUpdate({ slug }, payload, { new: true }).exec();
    }
    const idx = localDb.products.findIndex((p) => p._id === body._id || p.slug === slug);
    if (idx === -1) return null;
    const prev = localDb.products[idx];
    const cleanCategory =
      body.category && typeof body.category === 'object' ? body.category._id : body.category;
    const cleanSubs = Array.isArray(body.subs)
      ? body.subs.map((s) => (s && typeof s === 'object' ? s._id : s))
      : prev.subs;
    localDb.products[idx] = {
      ...prev,
      ...body,
      _id: prev._id,
      slug: nextSlug,
      category: cleanCategory !== undefined ? cleanCategory : prev.category,
      subs: cleanSubs,
      price: body.price !== undefined ? Number(body.price) : prev.price,
      originalPrice:
        body.originalPrice !== undefined && body.originalPrice !== ''
          ? Number(body.originalPrice)
          : prev.originalPrice,
      quantity: body.quantity !== undefined ? Number(body.quantity) : prev.quantity,
      updatedAt: new Date().toISOString(),
    };
    saveLocalDb();
    return populateProduct(localDb.products[idx]);
  },

  async remove(slug) {
    if (mode === 'mongo') {
      return await Product.findOneAndDelete({ slug }).exec();
    }
    const idx = localDb.products.findIndex((p) => p.slug === slug);
    if (idx === -1) return null;
    const [deleted] = localDb.products.splice(idx, 1);
    saveLocalDb();
    return clone(deleted);
  },

  async rate(productId, userEmail, { star, title, comment }) {
    const user = await users.findByEmail(userEmail);
    if (!user) throw new Error('User not found');
    const numericStar = Math.min(5, Math.max(1, Number(star)));
    if (mode === 'mongo') {
      const product = await Product.findById(productId).exec();
      if (!product) throw new Error('Product not found');
      const existing = product.ratings.find(
        (ele) => ele.postedBy && ele.postedBy.toString() === user._id.toString()
      );
      if (!existing) {
        return await Product.findByIdAndUpdate(
          productId,
          {
            $push: {
              ratings: {
                star: numericStar,
                title: title || '',
                comment: comment || '',
                userName: user.name || user.email.split('@')[0],
                verifiedPurchase: true,
                postedBy: user._id,
                createdAt: new Date(),
              },
            },
          },
          { new: true }
        ).exec();
      }
      return await Product.findOneAndUpdate(
        { _id: productId, 'ratings._id': existing._id },
        {
          $set: {
            'ratings.$.star': numericStar,
            'ratings.$.title': title || existing.title,
            'ratings.$.comment': comment || existing.comment,
            'ratings.$.createdAt': new Date(),
          },
        },
        { new: true }
      ).exec();
    }

    const idx = localDb.products.findIndex((p) => p._id === productId);
    if (idx === -1) throw new Error('Product not found');
    const product = localDb.products[idx];
    product.ratings = product.ratings || [];
    const existingIdx = product.ratings.findIndex((r) => String(r.postedBy) === String(user._id));
    const reviewObj = {
      star: numericStar,
      title: title || '',
      comment: comment || '',
      userName: user.name || user.email.split('@')[0],
      verifiedPurchase: true,
      postedBy: user._id,
      createdAt: new Date().toISOString(),
    };
    if (existingIdx === -1) {
      product.ratings.unshift(reviewObj);
    } else {
      product.ratings[existingIdx] = { ...product.ratings[existingIdx], ...reviewObj };
    }
    saveLocalDb();
    return populateProduct(product);
  },

  async related(productId) {
    if (mode === 'mongo') {
      const product = await Product.findById(productId);
      if (!product) return [];
      return await Product.find({ _id: { $ne: product._id }, category: product.category })
        .limit(4)
        .populate('category')
        .populate('subs')
        .exec();
    }
    const product = localDb.products.find((p) => p._id === productId);
    if (!product) return [];
    const sameCategory = localDb.products.filter(
      (p) => p._id !== product._id && p.category === product.category
    );
    const others = localDb.products.filter(
      (p) => p._id !== product._id && p.category !== product.category
    );
    return [...sameCategory, ...others].slice(0, 4).map(populateProduct);
  },

  async searchFilters(filters = {}) {
    const {
      query,
      price,
      category,
      categories: categoriesFilter,
      stars,
      sub,
      subs: subsFilter,
      shipping,
      color,
      brand,
      brands: brandsFilter,
      gender,
      section,
      inStock,
      sort = 'createdAt',
      order = 'desc',
    } = filters;

    if (mode === 'mongo') {
      const mongoQuery = {};
      if (query && query.trim()) {
        const regex = new RegExp(query.trim(), 'i');
        mongoQuery.$or = [{ title: regex }, { description: regex }, { brand: regex }, { subtitle: regex }];
      }
      if (Array.isArray(price) && price.length === 2 && (price[0] > 0 || price[1] > 0)) {
        mongoQuery.price = { $gte: Number(price[0]), $lte: Number(price[1]) };
      }
      const catList = Array.isArray(categoriesFilter)
        ? categoriesFilter
        : Array.isArray(category)
        ? category
        : category
        ? [category]
        : [];
      if (catList.length > 0) mongoQuery.category = { $in: catList };
      const subList = Array.isArray(subsFilter)
        ? subsFilter
        : sub
        ? [typeof sub === 'object' ? sub._id : sub]
        : [];
      if (subList.length > 0) mongoQuery.subs = { $in: subList };
      if (shipping) mongoQuery.shipping = shipping;
      if (color) mongoQuery.color = color;
      const brandList = Array.isArray(brandsFilter) ? brandsFilter : brand ? [brand] : [];
      if (brandList.length > 0) mongoQuery.brand = { $in: brandList };
      if (inStock) mongoQuery.quantity = { $gt: 0 };

      let docs = await Product.find(mongoQuery)
        .populate('category', '_id name slug')
        .populate('subs', '_id name slug')
        .sort([[sort === 'rating' ? 'sold' : sort, order]])
        .exec();

      if (stars) {
        docs = docs.filter((p) => Math.floor(getAverageRating(p)) >= Number(stars));
      }
      return docs;
    }

    let list = localDb.products.slice();

    if (query && String(query).trim()) {
      const q = String(query).trim().toLowerCase();
      list = list.filter((p) => {
        const cat = localDb.categories.find((c) => c._id === p.category);
        return (
          (p.title || '').toLowerCase().includes(q) ||
          (p.subtitle || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (cat && cat.name.toLowerCase().includes(q))
        );
      });
    }

    if (Array.isArray(price) && price.length === 2 && (price[0] > 0 || price[1] > 0)) {
      const min = Number(price[0]) || 0;
      const max = Number(price[1]) || Number.MAX_SAFE_INTEGER;
      list = list.filter((p) => p.price >= min && p.price <= max);
    }

    const catList = Array.isArray(categoriesFilter)
      ? categoriesFilter
      : Array.isArray(category)
      ? category
      : category
      ? [category]
      : [];
    if (catList.length > 0) {
      list = list.filter((p) => catList.includes(p.category));
    }

    const subList = Array.isArray(subsFilter)
      ? subsFilter
      : sub
      ? [typeof sub === 'object' ? sub._id : sub]
      : [];
    if (subList.length > 0) {
      list = list.filter((p) => (p.subs || []).some((sid) => subList.includes(sid)));
    }

    if (stars) {
      const minStars = Number(stars);
      list = list.filter((p) => getAverageRating(p) >= minStars);
    }

    if (shipping) {
      list = list.filter((p) => p.shipping === shipping);
    }

    if (color) {
      list = list.filter(
        (p) => p.color === color || (Array.isArray(p.colors) && p.colors.includes(color))
      );
    }

    const brandList = Array.isArray(brandsFilter) ? brandsFilter : brand ? [brand] : [];
    if (brandList.length > 0) {
      list = list.filter((p) => brandList.includes(p.brand));
    }

    if (inStock) {
      list = list.filter((p) => Number(p.quantity) > 0);
    }

    if (gender) {
      const g = String(gender).toLowerCase();
      list = list.filter((p) => {
        const pg = String(p.gender || '').toLowerCase();
        return pg === g || pg === 'unisex';
      });
    }

    if (section) {
      const sec = String(section).toLowerCase();
      list = list.filter((p) => String(p.section || '').toLowerCase() === sec);
    }

    const dir = order === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sort === 'price' || sort === 'sold' || sort === 'quantity') {
        return ((a[sort] || 0) - (b[sort] || 0)) * dir;
      }
      if (sort === 'rating') {
        return (getAverageRating(a) - getAverageRating(b)) * dir;
      }
      return (new Date(a.createdAt) - new Date(b.createdAt)) * dir;
    });

    return list.map(populateProduct);
  },
};

/* ==================== CARTS & ORDERS ==================== */
const carts = {
  async saveUserCart(email, cartItems) {
    const user = await users.findByEmail(email);
    if (!user) throw new Error('User not found');

    if (mode === 'mongo') {
      await Cart.findOneAndDelete({ orderdBy: user._id }).exec();
      const items = [];
      for (const item of cartItems) {
        const prod = await Product.findById(item._id).exec();
        if (!prod) continue;
        items.push({
          product: prod._id,
          count: Math.max(1, Number(item.count || 1)),
          color: item.color || prod.color || 'Black',
          price: prod.price,
        });
      }
      const cartTotal = items.reduce((sum, i) => sum + i.price * i.count, 0);
      await new Cart({ products: items, cartTotal, orderdBy: user._id }).save();
      return { ok: true };
    }

    localDb.carts = localDb.carts.filter((c) => c.orderdBy !== user._id);
    const items = [];
    for (const item of cartItems) {
      const prod = localDb.products.find((p) => p._id === item._id);
      if (!prod) continue;
      items.push({
        product: prod._id,
        title: prod.title,
        image: prod.images?.[0]?.url || '',
        brand: prod.brand,
        count: Math.max(1, Number(item.count || 1)),
        color: item.color || prod.color || 'Black',
        size: item.size || (prod.sizes && prod.sizes[0]) || 'Standard',
        price: prod.price,
      });
    }
    const cartTotal = items.reduce((sum, i) => sum + i.price * i.count, 0);
    localDb.carts.push({
      _id: makeId('crt'),
      products: items,
      cartTotal,
      totalAfterDiscount: 0,
      couponCode: '',
      orderdBy: user._id,
      updatedAt: new Date().toISOString(),
    });
    saveLocalDb();
    return { ok: true };
  },

  async getUserCart(email) {
    const user = await users.findByEmail(email);
    if (!user) return { products: [], cartTotal: 0, totalAfterDiscount: 0 };

    if (mode === 'mongo') {
      const cart = await Cart.findOne({ orderdBy: user._id })
        .populate('products.product', '_id title price images brand color shipping slug totalAfterDiscount')
        .exec();
      if (!cart) return { products: [], cartTotal: 0, totalAfterDiscount: 0 };
      return {
        products: cart.products,
        cartTotal: cart.cartTotal,
        totalAfterDiscount: cart.totalAfterDiscount || 0,
      };
    }

    const cart = localDb.carts.find((c) => c.orderdBy === user._id);
    if (!cart) return { products: [], cartTotal: 0, totalAfterDiscount: 0 };
    const populatedProducts = cart.products.map((item) => {
      const prod = localDb.products.find((p) => p._id === item.product);
      return {
        ...item,
        product: prod ? populateProduct(prod) : { _id: item.product, title: item.title, price: item.price, brand: item.brand, images: item.image ? [{ url: item.image }] : [] },
      };
    });
    return {
      products: populatedProducts,
      cartTotal: cart.cartTotal,
      totalAfterDiscount: cart.totalAfterDiscount || 0,
      couponCode: cart.couponCode || '',
    };
  },

  async emptyUserCart(email) {
    const user = await users.findByEmail(email);
    if (!user) return null;
    if (mode === 'mongo') {
      return await Cart.findOneAndDelete({ orderdBy: user._id }).exec();
    }
    const prev = localDb.carts.find((c) => c.orderdBy === user._id) || null;
    localDb.carts = localDb.carts.filter((c) => c.orderdBy !== user._id);
    saveLocalDb();
    return prev;
  },

  async applyCoupon(email, couponCode) {
    const code = String(couponCode || '').trim().toUpperCase();
    const coupon = await coupons.findByCode(code);
    if (!coupon) return { err: 'Invalid privilege code. Try VESPERA20 or ATELIER15.' };
    if (new Date(coupon.expiry) < new Date()) {
      return { err: 'This privilege code has expired.' };
    }
    const user = await users.findByEmail(email);
    if (!user) return { err: 'User session required.' };

    if (mode === 'mongo') {
      const cart = await Cart.findOne({ orderdBy: user._id }).exec();
      if (!cart) return { err: 'Your bag is empty.' };
      const totalAfterDiscount = Number((cart.cartTotal - (cart.cartTotal * coupon.discount) / 100).toFixed(2));
      await Cart.findOneAndUpdate({ orderdBy: user._id }, { totalAfterDiscount }, { new: true }).exec();
      return { totalAfterDiscount, discount: coupon.discount, couponCode: coupon.name };
    }

    const idx = localDb.carts.findIndex((c) => c.orderdBy === user._id);
    if (idx === -1) return { err: 'Your bag is empty.' };
    const cart = localDb.carts[idx];
    const totalAfterDiscount = Number((cart.cartTotal - (cart.cartTotal * coupon.discount) / 100).toFixed(2));
    localDb.carts[idx].totalAfterDiscount = totalAfterDiscount;
    localDb.carts[idx].couponCode = coupon.name;
    saveLocalDb();
    return { totalAfterDiscount, discount: coupon.discount, couponCode: coupon.name };
  },
};

const orders = {
  async createStripeOrVaultOrder(email, { paymentIntent, giftWrap = false, giftMessage = '' }) {
    const user = await users.findByEmail(email);
    if (!user) throw new Error('User not found');

    if (mode === 'mongo') {
      const cart = await Cart.findOne({ orderdBy: user._id }).populate('products.product').exec();
      if (!cart || !cart.products.length) throw new Error('Cart is empty');
      const orderProducts = cart.products.map((item) => ({
        product: item.product._id,
        title: item.product.title,
        price: item.price || item.product.price,
        image: item.product.images?.[0]?.url || '',
        brand: item.product.brand,
        count: item.count,
        color: item.color,
      }));
      const orderNumber = `VSP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const discountAmount = cart.totalAfterDiscount
        ? Number((cart.cartTotal - cart.totalAfterDiscount).toFixed(2))
        : 0;
      const order = await new Order({
        orderNumber,
        products: orderProducts,
        paymentIntent,
        shippingAddress: user.address,
        giftWrap,
        giftMessage,
        discountAmount,
        timeline: [{ status: 'Not Processed', note: 'Order confirmed by Maison Vespera' }],
        orderdBy: user._id,
      }).save();

      const bulkOps = cart.products.map((item) => ({
        updateOne: {
          filter: { _id: item.product._id },
          update: { $inc: { quantity: -item.count, sold: item.count } },
        },
      }));
      await Product.bulkWrite(bulkOps, {});
      await Cart.findOneAndDelete({ orderdBy: user._id }).exec();
      const emailDispatch = await sendOrderConfirmationEmail(order, user);
      return { order, emailDispatch };
    }

    const cart = localDb.carts.find((c) => c.orderdBy === user._id);
    if (!cart || !cart.products.length) throw new Error('Cart is empty');

    const now = new Date().toISOString();
    const orderNumber = `VSP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const discountAmount = cart.totalAfterDiscount
      ? Number((cart.cartTotal - cart.totalAfterDiscount).toFixed(2))
      : 0;

    const newOrder = {
      _id: makeId('ord'),
      orderNumber,
      products: clone(cart.products),
      paymentIntent,
      shippingAddress: clone(user.address || {}),
      couponCode: cart.couponCode || '',
      discountAmount,
      giftWrap: Boolean(giftWrap),
      giftMessage: giftMessage || '',
      orderStatus: 'Not Processed',
      timeline: [{ status: 'Not Processed', note: 'Order confirmed & awaiting atelier preparation', timestamp: now }],
      orderdBy: user._id,
      createdAt: now,
      updatedAt: now,
    };
    localDb.orders.unshift(newOrder);

    for (const item of cart.products) {
      const pIdx = localDb.products.findIndex((p) => p._id === item.product);
      if (pIdx !== -1) {
        localDb.products[pIdx].quantity = Math.max(0, Number(localDb.products[pIdx].quantity || 0) - Number(item.count || 1));
        localDb.products[pIdx].sold = Number(localDb.products[pIdx].sold || 0) + Number(item.count || 1);
      }
    }
    localDb.carts = localDb.carts.filter((c) => c.orderdBy !== user._id);
    const populated = populateOrder(newOrder);
    const emailDispatch = await sendOrderConfirmationEmail(populated, user);
    localDb.emails = localDb.emails || [];
    localDb.emails.unshift({
      id: emailDispatch.id,
      to: emailDispatch.to,
      subject: emailDispatch.subject,
      orderNumber: emailDispatch.orderNumber,
      sentAt: emailDispatch.sentAt,
      transport: emailDispatch.transport,
      deliveredLive: emailDispatch.deliveredLive,
      html: emailDispatch.html,
    });
    saveLocalDb();
    return { order: populated, emailDispatch };
  },

  async createUpiOrder(email, { upiId, couponApplied, giftWrap = false, giftMessage = '', displayCurrency = 'INR' }) {
    const user = await users.findByEmail(email);
    if (!user) throw new Error('User not found');

    if (mode === 'mongo') {
      const cart = await Cart.findOne({ orderdBy: user._id }).populate('products.product').exec();
      if (!cart || !cart.products.length) throw new Error('Cart is empty');
      const finalDollars = couponApplied && cart.totalAfterDiscount ? cart.totalAfterDiscount : cart.cartTotal;
      const finalAmount = Math.round(finalDollars * 100);
      const orderProducts = cart.products.map((item) => ({
        product: item.product._id,
        title: item.product.title,
        price: item.price || item.product.price,
        image: item.product.images?.[0]?.url || '',
        brand: item.product.brand,
        count: item.count,
        color: item.color,
      }));
      const orderNumber = `VSP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const order = await new Order({
        orderNumber,
        products: orderProducts,
        paymentIntent: {
          id: `upi_${uniqueid()}`,
          amount: finalAmount,
          currency: 'usd',
          displayCurrency,
          status: 'succeeded',
          created: Math.floor(Date.now() / 1000),
          payment_method_types: ['upi'],
          upiId: upiId || '9825265692@upi',
          brand: `UPI • ${upiId || 'Verified'}`,
        },
        shippingAddress: user.address,
        giftWrap,
        giftMessage,
        orderStatus: 'Processing',
        timeline: [{ status: 'Processing', note: `UPI payment verified (${upiId || 'QR Instant Pay'})` }],
        orderdBy: user._id,
      }).save();

      const bulkOps = cart.products.map((item) => ({
        updateOne: {
          filter: { _id: item.product._id },
          update: { $inc: { quantity: -item.count, sold: item.count } },
        },
      }));
      await Product.bulkWrite(bulkOps, {});
      await Cart.findOneAndDelete({ orderdBy: user._id }).exec();
      const emailDispatch = await sendOrderConfirmationEmail(order, user);
      return { order, emailDispatch };
    }

    const cart = localDb.carts.find((c) => c.orderdBy === user._id);
    if (!cart || !cart.products.length) throw new Error('Cart is empty');
    const finalDollars = couponApplied && cart.totalAfterDiscount ? cart.totalAfterDiscount : cart.cartTotal;
    const finalAmount = Math.round(finalDollars * 100);
    const now = new Date().toISOString();
    const orderNumber = `VSP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const discountAmount = cart.totalAfterDiscount
      ? Number((cart.cartTotal - cart.totalAfterDiscount).toFixed(2))
      : 0;

    const newOrder = {
      _id: makeId('ord'),
      orderNumber,
      products: clone(cart.products),
      paymentIntent: {
        id: `upi_${uniqueid()}`,
        amount: finalAmount,
        currency: 'usd',
        displayCurrency,
        status: 'succeeded',
        created: Math.floor(Date.now() / 1000),
        payment_method_types: ['upi'],
        upiId: upiId || '9825265692@upi',
        brand: `UPI • ${upiId || 'Instant QR'}`,
      },
      shippingAddress: clone(user.address || {}),
      couponCode: cart.couponCode || '',
      discountAmount,
      giftWrap: Boolean(giftWrap),
      giftMessage: giftMessage || '',
      orderStatus: 'Processing',
      timeline: [{ status: 'Processing', note: `UPI payment verified (${upiId || 'Instant QR'})`, timestamp: now }],
      orderdBy: user._id,
      createdAt: now,
      updatedAt: now,
    };
    localDb.orders.unshift(newOrder);

    for (const item of cart.products) {
      const pIdx = localDb.products.findIndex((p) => p._id === item.product);
      if (pIdx !== -1) {
        localDb.products[pIdx].quantity = Math.max(0, Number(localDb.products[pIdx].quantity || 0) - Number(item.count || 1));
        localDb.products[pIdx].sold = Number(localDb.products[pIdx].sold || 0) + Number(item.count || 1);
      }
    }
    localDb.carts = localDb.carts.filter((c) => c.orderdBy !== user._id);
    const populated = populateOrder(newOrder);
    const emailDispatch = await sendOrderConfirmationEmail(populated, user);
    localDb.emails = localDb.emails || [];
    localDb.emails.unshift({
      id: emailDispatch.id,
      to: emailDispatch.to,
      subject: emailDispatch.subject,
      orderNumber: emailDispatch.orderNumber,
      sentAt: emailDispatch.sentAt,
      transport: emailDispatch.transport,
      deliveredLive: emailDispatch.deliveredLive,
      html: emailDispatch.html,
    });
    saveLocalDb();
    return { order: populated, emailDispatch };
  },

  async createCashOrder(email, { COD, couponApplied, giftWrap = false, giftMessage = '' }) {
    if (!COD) throw new Error('Create cash order failed');
    const user = await users.findByEmail(email);
    if (!user) throw new Error('User not found');

    if (mode === 'mongo') {
      const cart = await Cart.findOne({ orderdBy: user._id }).populate('products.product').exec();
      if (!cart || !cart.products.length) throw new Error('Cart is empty');
      const finalDollars = couponApplied && cart.totalAfterDiscount ? cart.totalAfterDiscount : cart.cartTotal;
      const finalAmount = Math.round(finalDollars * 100);
      const orderProducts = cart.products.map((item) => ({
        product: item.product._id,
        title: item.product.title,
        price: item.price || item.product.price,
        image: item.product.images?.[0]?.url || '',
        brand: item.product.brand,
        count: item.count,
        color: item.color,
      }));
      const orderNumber = `VSP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const order = await new Order({
        orderNumber,
        products: orderProducts,
        paymentIntent: {
          id: `cod_${uniqueid()}`,
          amount: finalAmount,
          currency: 'usd',
          status: 'Cash On Delivery',
          created: Math.floor(Date.now() / 1000),
          payment_method_types: ['cash'],
        },
        shippingAddress: user.address,
        giftWrap,
        giftMessage,
        orderStatus: 'Cash On Delivery',
        timeline: [{ status: 'Cash On Delivery', note: 'White-glove COD order confirmed' }],
        orderdBy: user._id,
      }).save();

      const bulkOps = cart.products.map((item) => ({
        updateOne: {
          filter: { _id: item.product._id },
          update: { $inc: { quantity: -item.count, sold: item.count } },
        },
      }));
      await Product.bulkWrite(bulkOps, {});
      await Cart.findOneAndDelete({ orderdBy: user._id }).exec();
      const emailDispatch = await sendOrderConfirmationEmail(order, user);
      return { order, emailDispatch };
    }

    const cart = localDb.carts.find((c) => c.orderdBy === user._id);
    if (!cart || !cart.products.length) throw new Error('Cart is empty');
    const finalDollars = couponApplied && cart.totalAfterDiscount ? cart.totalAfterDiscount : cart.cartTotal;
    const finalAmount = Math.round(finalDollars * 100);
    const now = new Date().toISOString();
    const orderNumber = `VSP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const discountAmount = cart.totalAfterDiscount
      ? Number((cart.cartTotal - cart.totalAfterDiscount).toFixed(2))
      : 0;

    const newOrder = {
      _id: makeId('ord'),
      orderNumber,
      products: clone(cart.products),
      paymentIntent: {
        id: `cod_${uniqueid()}`,
        amount: finalAmount,
        currency: 'usd',
        displayCurrency: 'INR',
        status: 'Cash On Delivery',
        created: Math.floor(Date.now() / 1000),
        payment_method_types: ['cash'],
      },
      shippingAddress: clone(user.address || {}),
      couponCode: cart.couponCode || '',
      discountAmount,
      giftWrap: Boolean(giftWrap),
      giftMessage: giftMessage || '',
      orderStatus: 'Cash On Delivery',
      timeline: [{ status: 'Cash On Delivery', note: 'White-glove COD order confirmed', timestamp: now }],
      orderdBy: user._id,
      createdAt: now,
      updatedAt: now,
    };
    localDb.orders.unshift(newOrder);

    for (const item of cart.products) {
      const pIdx = localDb.products.findIndex((p) => p._id === item.product);
      if (pIdx !== -1) {
        localDb.products[pIdx].quantity = Math.max(0, Number(localDb.products[pIdx].quantity || 0) - Number(item.count || 1));
        localDb.products[pIdx].sold = Number(localDb.products[pIdx].sold || 0) + Number(item.count || 1);
      }
    }
    localDb.carts = localDb.carts.filter((c) => c.orderdBy !== user._id);
    const populated = populateOrder(newOrder);
    const emailDispatch = await sendOrderConfirmationEmail(populated, user);
    localDb.emails = localDb.emails || [];
    localDb.emails.unshift({
      id: emailDispatch.id,
      to: emailDispatch.to,
      subject: emailDispatch.subject,
      orderNumber: emailDispatch.orderNumber,
      sentAt: emailDispatch.sentAt,
      transport: emailDispatch.transport,
      deliveredLive: emailDispatch.deliveredLive,
      html: emailDispatch.html,
    });
    saveLocalDb();
    return { order: populated, emailDispatch };
  },

  async listEmailsByUser(email) {
    if (mode !== 'local') return [];
    const target = String(email || '').toLowerCase();
    return clone((localDb.emails || []).filter((e) => (e.to || '').toLowerCase() === target));
  },

  async listByUser(email) {
    const user = await users.findByEmail(email);
    if (!user) return [];
    if (mode === 'mongo') {
      return await Order.find({ orderdBy: user._id }).sort('-createdAt').populate('products.product').exec();
    }
    return localDb.orders
      .filter((o) => o.orderdBy === user._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(populateOrder);
  },

  async listAll() {
    if (mode === 'mongo') {
      return await Order.find({}).sort('-createdAt').populate('products.product').populate('orderdBy', 'name email').exec();
    }
    return localDb.orders
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(populateOrder);
  },

  async updateStatus(orderId, orderStatus) {
    const noteMap = {
      'Not Processed': 'Order queued for atelier verification',
      'Cash On Delivery': 'Confirmed for white-glove COD dispatch',
      Processing: 'Curated & hand-inspected in our atelier',
      Dispatched: 'Handed to insured express courier',
      Cancelled: 'Order cancelled & inventory restored',
      Completed: 'Delivered & confirmed by recipient',
    };
    if (mode === 'mongo') {
      return await Order.findByIdAndUpdate(
        orderId,
        {
          orderStatus,
          $push: { timeline: { status: orderStatus, note: noteMap[orderStatus] || orderStatus, timestamp: new Date() } },
        },
        { new: true }
      ).exec();
    }
    const idx = localDb.orders.findIndex((o) => o._id === orderId);
    if (idx === -1) return null;
    localDb.orders[idx].orderStatus = orderStatus;
    localDb.orders[idx].updatedAt = new Date().toISOString();
    localDb.orders[idx].timeline = localDb.orders[idx].timeline || [];
    localDb.orders[idx].timeline.push({
      status: orderStatus,
      note: noteMap[orderStatus] || `Status updated to ${orderStatus}`,
      timestamp: new Date().toISOString(),
    });
    saveLocalDb();
    return populateOrder(localDb.orders[idx]);
  },

  async getAnalytics() {
    const allOrders = await orders.listAll();
    const allProducts = await products.listAll(500);
    const allCategories = await categories.list();

    const activeOrders = allOrders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = activeOrders.reduce(
      (sum, o) => sum + Number((o.paymentIntent?.amount || 0) / 100),
      0
    );
    const avgOrderValue = activeOrders.length ? totalRevenue / activeOrders.length : 0;
    const totalUnitsSold = allProducts.reduce((sum, p) => sum + Number(p.sold || 0), 0);
    const lowStockProducts = allProducts.filter((p) => Number(p.quantity) <= 5);
    const topProducts = allProducts
      .slice()
      .sort((a, b) => (b.sold || 0) - (a.sold || 0))
      .slice(0, 5)
      .map((p) => ({
        _id: p._id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        sold: p.sold || 0,
        quantity: p.quantity || 0,
        revenue: (p.sold || 0) * p.price,
        image: p.images?.[0]?.url || '',
      }));

    const statusCounts = allOrders.reduce((acc, o) => {
      acc[o.orderStatus] = (acc[o.orderStatus] || 0) + 1;
      return acc;
    }, {});

    const categoryBreakdown = allCategories.map((cat) => {
      const catProducts = allProducts.filter(
        (p) => (p.category?._id || p.category) === cat._id
      );
      const revenue = catProducts.reduce((s, p) => s + (p.sold || 0) * p.price, 0);
      return {
        name: cat.name,
        count: catProducts.length,
        revenue,
      };
    });

    return {
      totalRevenue,
      totalOrders: allOrders.length,
      avgOrderValue,
      totalProducts: allProducts.length,
      totalCategories: allCategories.length,
      totalUnitsSold,
      lowStockProducts: lowStockProducts.map((p) => ({
        _id: p._id,
        title: p.title,
        slug: p.slug,
        quantity: p.quantity,
      })),
      topProducts,
      statusCounts,
      categoryBreakdown,
    };
  },

  async listAllEmails() {
    if (mode === 'mongo') return [];
    return clone((localDb.emails || []).slice().sort((a, b) => new Date(b.sentAt || 0) - new Date(a.sentAt || 0)));
  },

  async getExecutiveOverview() {
    const base = await orders.getAnalytics();
    const allOrders = await orders.listAll();
    const allProducts = await products.listAll(500);
    const allUsers = await users.listAll();
    const allSubs = await subscribers.list();
    const allEmails = await orders.listAllEmails();
    const allCoupons = await coupons.list();

    // Payment method split
    const paymentMix = {};
    for (const o of allOrders) {
      const types = o.paymentIntent?.payment_method_types || ['card'];
      let label = 'Card Vault';
      if (types.includes('upi')) label = 'UPI Instant';
      else if (types.includes('wallet')) label = 'Wallet';
      else if (types.includes('cod') || o.paymentIntent?.status === 'Cash on Delivery') label = 'COD';
      const amt = Number((o.paymentIntent?.amount || 0) / 100);
      if (!paymentMix[label]) paymentMix[label] = { method: label, count: 0, amount: 0 };
      paymentMix[label].count += 1;
      paymentMix[label].amount += amt;
    }

    // Gender revenue & SKU split
    const genderMap = {};
    const brandMap = {};
    const sectionMap = {};
    for (const p of allProducts) {
      const g = p.gender || 'Unisex';
      if (!genderMap[g]) genderMap[g] = { gender: g, products: 0, unitsSold: 0, revenue: 0, stock: 0 };
      genderMap[g].products += 1;
      genderMap[g].unitsSold += Number(p.sold || 0);
      genderMap[g].revenue += Number(p.sold || 0) * Number(p.price || 0);
      genderMap[g].stock += Number(p.quantity || 0);

      const b = p.brand || 'Other';
      if (!brandMap[b]) brandMap[b] = { brand: b, products: 0, unitsSold: 0, revenue: 0 };
      brandMap[b].products += 1;
      brandMap[b].unitsSold += Number(p.sold || 0);
      brandMap[b].revenue += Number(p.sold || 0) * Number(p.price || 0);

      const sec = p.section || 'General';
      if (!sectionMap[sec]) sectionMap[sec] = { section: sec, products: 0, revenue: 0 };
      sectionMap[sec].products += 1;
      sectionMap[sec].revenue += Number(p.sold || 0) * Number(p.price || 0);
    }

    // Monthly revenue series (6-month window from live orders + catalog sales baseline)
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: d.toLocaleString('en-US', { month: 'short' }),
        revenue: 0,
        orders: 0,
      });
    }
    for (const o of allOrders) {
      if (o.orderStatus === 'Cancelled') continue;
      const dt = new Date(o.createdAt || Date.now());
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) {
        bucket.revenue += Number((o.paymentIntent?.amount || 0) / 100);
        bucket.orders += 1;
      }
    }

    const activeOrdersCount = allOrders.filter((o) => o.orderStatus !== 'Cancelled').length;
    const completedCount = allOrders.filter((o) => ['Completed', 'Dispatched'].includes(o.orderStatus)).length;
    const fulfillmentRate = activeOrdersCount ? Math.round((completedCount / activeOrdersCount) * 100) : 100;
    const inventoryValuation = allProducts.reduce((s, p) => s + Number(p.price || 0) * Number(p.quantity || 0), 0);

    return {
      ...base,
      totalCustomers: allUsers.length,
      adminCount: allUsers.filter((u) => u.role === 'admin').length,
      totalSubscribers: allSubs.length,
      totalEmailsSent: allEmails.length,
      activeCoupons: allCoupons.filter((c) => new Date(c.expiry) >= new Date()).length,
      fulfillmentRate,
      inventoryValuation,
      paymentMix: Object.values(paymentMix),
      genderBreakdown: Object.values(genderMap).sort((a, b) => b.revenue - a.revenue),
      brandLeaderboard: Object.values(brandMap).sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      sectionBreakdown: Object.values(sectionMap).sort((a, b) => b.revenue - a.revenue),
      monthlySeries: months,
      recentOrders: allOrders.slice(0, 6),
      recentAuditLogs: (localDb?.auditLogs || []).slice(0, 8),
    };
  },
};

/* ==================== COUPONS ==================== */
const coupons = {
  async listAllEmails() {
    if (mode === 'mongo') return [];
    return clone((localDb.emails || []).slice().sort((a, b) => new Date(b.sentAt || 0) - new Date(a.sentAt || 0)));
  },

  async getExecutiveOverview() {
    const base = await orders.getAnalytics();
    const allOrders = await orders.listAll();
    const allProducts = await products.listAll(500);
    const allUsers = await users.listAll();
    const allSubs = await subscribers.list();
    const allEmails = await orders.listAllEmails();
    const allCoupons = await coupons.list();

    // Payment method split
    const paymentMix = {};
    for (const o of allOrders) {
      const types = o.paymentIntent?.payment_method_types || ['card'];
      let label = 'Card Vault';
      if (types.includes('upi')) label = 'UPI Instant';
      else if (types.includes('wallet')) label = 'Wallet';
      else if (types.includes('cod') || o.paymentIntent?.status === 'Cash on Delivery') label = 'COD';
      const amt = Number((o.paymentIntent?.amount || 0) / 100);
      if (!paymentMix[label]) paymentMix[label] = { method: label, count: 0, amount: 0 };
      paymentMix[label].count += 1;
      paymentMix[label].amount += amt;
    }

    // Gender revenue & SKU split
    const genderMap = {};
    const brandMap = {};
    const sectionMap = {};
    for (const p of allProducts) {
      const g = p.gender || 'Unisex';
      if (!genderMap[g]) genderMap[g] = { gender: g, products: 0, unitsSold: 0, revenue: 0, stock: 0 };
      genderMap[g].products += 1;
      genderMap[g].unitsSold += Number(p.sold || 0);
      genderMap[g].revenue += Number(p.sold || 0) * Number(p.price || 0);
      genderMap[g].stock += Number(p.quantity || 0);

      const b = p.brand || 'Other';
      if (!brandMap[b]) brandMap[b] = { brand: b, products: 0, unitsSold: 0, revenue: 0 };
      brandMap[b].products += 1;
      brandMap[b].unitsSold += Number(p.sold || 0);
      brandMap[b].revenue += Number(p.sold || 0) * Number(p.price || 0);

      const sec = p.section || 'General';
      if (!sectionMap[sec]) sectionMap[sec] = { section: sec, products: 0, revenue: 0 };
      sectionMap[sec].products += 1;
      sectionMap[sec].revenue += Number(p.sold || 0) * Number(p.price || 0);
    }

    // Monthly revenue series (6-month window from live orders + catalog sales baseline)
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: d.toLocaleString('en-US', { month: 'short' }),
        revenue: 0,
        orders: 0,
      });
    }
    for (const o of allOrders) {
      if (o.orderStatus === 'Cancelled') continue;
      const dt = new Date(o.createdAt || Date.now());
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) {
        bucket.revenue += Number((o.paymentIntent?.amount || 0) / 100);
        bucket.orders += 1;
      }
    }

    const activeOrdersCount = allOrders.filter((o) => o.orderStatus !== 'Cancelled').length;
    const completedCount = allOrders.filter((o) => ['Completed', 'Dispatched'].includes(o.orderStatus)).length;
    const fulfillmentRate = activeOrdersCount ? Math.round((completedCount / activeOrdersCount) * 100) : 100;
    const inventoryValuation = allProducts.reduce((s, p) => s + Number(p.price || 0) * Number(p.quantity || 0), 0);

    return {
      ...base,
      totalCustomers: allUsers.length,
      adminCount: allUsers.filter((u) => u.role === 'admin').length,
      totalSubscribers: allSubs.length,
      totalEmailsSent: allEmails.length,
      activeCoupons: allCoupons.filter((c) => new Date(c.expiry) >= new Date()).length,
      fulfillmentRate,
      inventoryValuation,
      paymentMix: Object.values(paymentMix),
      genderBreakdown: Object.values(genderMap).sort((a, b) => b.revenue - a.revenue),
      brandLeaderboard: Object.values(brandMap).sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      sectionBreakdown: Object.values(sectionMap).sort((a, b) => b.revenue - a.revenue),
      monthlySeries: months,
      recentOrders: allOrders.slice(0, 6),
      recentAuditLogs: (localDb?.auditLogs || []).slice(0, 8),
    };
  },

  async list() {
    if (mode === 'mongo') {
      return await Coupon.find({}).sort({ createdAt: -1 }).exec();
    }
    return clone(localDb.coupons).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findByCode(code) {
    const upper = String(code || '').trim().toUpperCase();
    if (mode === 'mongo') {
      return await Coupon.findOne({ name: upper }).exec();
    }
    return clone(localDb.coupons.find((c) => c.name.toUpperCase() === upper)) || null;
  },

  async create({ name, expiry, discount }) {
    const upper = String(name || '').trim().toUpperCase();
    if (mode === 'mongo') {
      return await new Coupon({ name: upper, expiry, discount: Number(discount) }).save();
    }
    if (localDb.coupons.some((c) => c.name.toUpperCase() === upper)) {
      throw new Error('Coupon code already exists');
    }
    const created = {
      _id: makeId('cpn'),
      name: upper,
      expiry,
      discount: Number(discount),
      createdAt: new Date().toISOString(),
    };
    localDb.coupons.unshift(created);
    saveLocalDb();
    return clone(created);
  },

  async remove(couponId) {
    if (mode === 'mongo') {
      return await Coupon.findByIdAndDelete(couponId).exec();
    }
    const idx = localDb.coupons.findIndex((c) => c._id === couponId);
    if (idx === -1) return null;
    const [deleted] = localDb.coupons.splice(idx, 1);
    saveLocalDb();
    return clone(deleted);
  },
};

/* ==================== NEWSLETTER & AUDIT LOGS ==================== */
const subscribers = {
  async add(email) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) {
      throw new Error('Please enter a valid email address');
    }
    if (mode === 'local') {
      localDb.subscribers = localDb.subscribers || [];
      if (!localDb.subscribers.some((s) => s.email === normalized)) {
        localDb.subscribers.push({ email: normalized, joinedAt: new Date().toISOString() });
        saveLocalDb();
      }
    }
    return { ok: true, email: normalized };
  },

  async list() {
    if (mode === 'mongo') return [];
    return clone((localDb.subscribers || []).slice().sort((a, b) => new Date(b.joinedAt || 0) - new Date(a.joinedAt || 0)));
  },
};

const audit = {
  async log({ actorEmail = 'system', actorName = 'System', ip = '127.0.0.1', action, target = '', severity = 'INFO', details = '', requestId = '' }) {
    if (mode !== 'local') return null;
    localDb.auditLogs = localDb.auditLogs || [];
    const entry = {
      _id: makeId('aud'),
      timestamp: new Date().toISOString(),
      actorEmail,
      actorName,
      ip,
      action,
      target,
      severity,
      details,
      requestId,
    };
    localDb.auditLogs.unshift(entry);
    if (localDb.auditLogs.length > 500) {
      localDb.auditLogs = localDb.auditLogs.slice(0, 500);
    }
    saveLocalDb();
    return entry;
  },

  async list({ severity, search, limit = 200 } = {}) {
    if (mode !== 'local') return [];
    let list = clone(localDb.auditLogs || []);
    if (severity && severity !== 'ALL') {
      list = list.filter((e) => e.severity === severity);
    }
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (e) =>
          (e.action || '').toLowerCase().includes(q) ||
          (e.actorEmail || '').toLowerCase().includes(q) ||
          (e.target || '').toLowerCase().includes(q) ||
          (e.details || '').toLowerCase().includes(q)
      );
    }
    return list.slice(0, Number(limit) || 200);
  },
};

module.exports = {
  initDatabase,
  getMode,
  users,
  categories,
  subs,
  products,
  carts,
  orders,
  coupons,
  subscribers,
  audit,
};
