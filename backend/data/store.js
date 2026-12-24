const bcrypt = require("bcryptjs");
const config = require("../config/env");
const { isDbConnected } = require("../config/db");
const User = require("../models/User");
const { Product } = require("../models/Product");
const { Enquiry } = require("../models/Enquiry");
const { Order } = require("../models/Order");
const Settings = require("../models/Settings");
const { initialProducts } = require("./seedData");

// Temporary in-memory development store (used ONLY when MONGODB_URI is not configured).
const memoryStore = {
  users: [],
  products: [],
  enquiries: [],
  orders: [],
  settings: {
    bakeryName: "SweetSpot",
    email: "[TO BE PROVIDED]",
    phone: "[TO BE PROVIDED]",
    address: "[TO BE PROVIDED]",
    hours: "Tuesday – Sunday · 10:00 AM – 8:00 PM",
    codEnabled: true,
  },
};

let seq = 1;
function nextId(prefix) {
  seq += 1;
  return `${prefix}_${Date.now()}_${seq}`;
}

function normalizeDoc(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  obj.id = String(obj._id || obj.id);
  return obj;
}

async function ensureSeedData() {
  const adminEmail = config.adminEmail.toLowerCase();

  if (isDbConnected()) {
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(config.adminPassword, 10);
      await User.create({
        name: "SweetSpot Owner",
        email: adminEmail,
        passwordHash,
        role: "admin",
      });
    }

    const productCount = await Product.countDocuments();
    if (productCount === 0) {
      await Product.insertMany(initialProducts);
    }

    const existingSettings = await Settings.findOne({ key: "bakery_settings" });
    if (!existingSettings) {
      await Settings.create({ key: "bakery_settings" });
    }
    return;
  }

  // Temporary In-Memory Development Mode seeding
  if (memoryStore.users.length === 0) {
    const passwordHash = await bcrypt.hash(config.adminPassword, 10);
    memoryStore.users.push({
      id: nextId("usr"),
      name: "SweetSpot Owner",
      email: adminEmail,
      phone: "",
      address: "",
      passwordHash,
      role: "admin",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  if (memoryStore.products.length === 0) {
    const now = new Date().toISOString();
    memoryStore.products = initialProducts.map((item, idx) => ({
      ...item,
      id: `prod_${idx + 1}`,
      createdAt: now,
      updatedAt: now,
    }));
  }
}

// --- Users ---
async function findUserByEmail(email) {
  const normalized = String(email).trim().toLowerCase();
  if (isDbConnected()) {
    return normalizeDoc(await User.findOne({ email: normalized }));
  }
  return memoryStore.users.find((u) => u.email === normalized) || null;
}

async function findUserById(id) {
  if (isDbConnected()) {
    return normalizeDoc(await User.findById(id));
  }
  return memoryStore.users.find((u) => u.id === String(id)) || null;
}

async function createUser({ name, email, phone = "", address = "", passwordHash, role = "customer" }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  if (isDbConnected()) {
    const created = await User.create({
      name,
      email: normalizedEmail,
      phone,
      address,
      passwordHash,
      role,
    });
    return normalizeDoc(created);
  }
  const now = new Date().toISOString();
  const user = {
    id: nextId("usr"),
    name,
    email: normalizedEmail,
    phone,
    address,
    passwordHash,
    role,
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.users.push(user);
  return user;
}

async function listCustomers() {
  if (isDbConnected()) {
    const docs = await User.find({ role: "customer" }).select("-passwordHash").sort({ createdAt: -1 });
    return docs.map(normalizeDoc);
  }
  return memoryStore.users
    .filter((u) => u.role === "customer")
    .map(({ passwordHash: _pw, ...rest }) => rest)
    .reverse();
}

// --- Products ---
async function listProducts({ category, flavour, q, includeUnavailable = false } = {}) {
  let items;
  if (isDbConnected()) {
    const docs = await Product.find({}).sort({ featured: -1, createdAt: -1 });
    items = docs.map(normalizeDoc);
  } else {
    items = [...memoryStore.products];
  }

  const normalizedQuery = q ? String(q).trim().toLowerCase() : "";
  const normalizedCategory = category ? String(category).trim() : "";
  const normalizedFlavour = flavour ? String(flavour).trim() : "";

  return items.filter((p) => {
    if (!includeUnavailable && !p.isAvailable) return false;
    if (normalizedCategory && normalizedCategory !== "All" && p.category !== normalizedCategory) {
      return false;
    }
    if (normalizedFlavour && normalizedFlavour !== "All" && p.flavour !== normalizedFlavour) {
      return false;
    }
    if (normalizedQuery) {
      const haystack = `${p.name} ${p.description} ${p.category} ${p.flavour}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });
}

async function findProductById(id) {
  if (isDbConnected()) {
    return normalizeDoc(await Product.findById(id));
  }
  return memoryStore.products.find((p) => p.id === String(id)) || null;
}

async function createProduct(data) {
  if (isDbConnected()) {
    return normalizeDoc(await Product.create(data));
  }
  const now = new Date().toISOString();
  const product = {
    ...data,
    id: nextId("prod"),
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.products.unshift(product);
  return product;
}

async function updateProduct(id, updates) {
  if (isDbConnected()) {
    return normalizeDoc(await Product.findByIdAndUpdate(id, updates, { new: true, runValidators: true }));
  }
  const idx = memoryStore.products.findIndex((p) => p.id === String(id));
  if (idx === -1) return null;
  memoryStore.products[idx] = {
    ...memoryStore.products[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  return memoryStore.products[idx];
}

async function deleteProduct(id) {
  if (isDbConnected()) {
    return normalizeDoc(await Product.findByIdAndDelete(id));
  }
  const idx = memoryStore.products.findIndex((p) => p.id === String(id));
  if (idx === -1) return null;
  const [removed] = memoryStore.products.splice(idx, 1);
  return removed;
}

// --- Enquiries ---
async function createEnquiry(data) {
  const referenceId = `SS-ENQ-${Math.floor(100000 + Math.random() * 900000)}`;
  if (isDbConnected()) {
    return normalizeDoc(await Enquiry.create({ referenceId, seenByAdmin: false, ...data }));
  }
  const now = new Date().toISOString();
  const enquiry = {
    referenceId,
    seenByAdmin: false,
    type: "contact",
    status: "pending",
    internalNotes: "",
    quotedPrice: null,
    ...data,
    id: nextId("enq"),
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.enquiries.unshift(enquiry);
  return enquiry;
}

async function findEnquiryById(id) {
  if (isDbConnected()) {
    const byId = await Enquiry.findById(id).catch(() => null);
    if (byId) return normalizeDoc(byId);
    return normalizeDoc(await Enquiry.findOne({ referenceId: id }));
  }
  return (
    memoryStore.enquiries.find((e) => e.id === String(id) || e.referenceId === String(id)) || null
  );
}

async function listEnquiries() {
  if (isDbConnected()) {
    const docs = await Enquiry.find({}).sort({ createdAt: -1 });
    return docs.map(normalizeDoc);
  }
  return [...memoryStore.enquiries];
}

async function updateEnquiry(id, updates) {
  if (isDbConnected()) {
    return normalizeDoc(await Enquiry.findByIdAndUpdate(id, updates, { new: true, runValidators: true }));
  }
  const idx = memoryStore.enquiries.findIndex((e) => e.id === String(id));
  if (idx === -1) return null;
  memoryStore.enquiries[idx] = {
    ...memoryStore.enquiries[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  return memoryStore.enquiries[idx];
}

// --- Orders ---
async function createOrder(data) {
  if (isDbConnected()) {
    return normalizeDoc(await Order.create(data));
  }
  const now = new Date().toISOString();
  const order = {
    ...data,
    id: nextId("ord"),
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.orders.unshift(order);
  return order;
}

async function listOrders(filter = {}) {
  if (isDbConnected()) {
    const query = filter.userId ? { userId: String(filter.userId) } : {};
    const docs = await Order.find(query).sort({ createdAt: -1 });
    return docs.map(normalizeDoc);
  }
  if (filter.userId) {
    return memoryStore.orders.filter((o) => o.userId === String(filter.userId));
  }
  return [...memoryStore.orders];
}

async function updateOrderStatus(id, orderStatus) {
  if (isDbConnected()) {
    return normalizeDoc(
      await Order.findByIdAndUpdate(id, { orderStatus }, { new: true, runValidators: true }),
    );
  }
  const idx = memoryStore.orders.findIndex((o) => o.id === String(id));
  if (idx === -1) return null;
  memoryStore.orders[idx] = {
    ...memoryStore.orders[idx],
    orderStatus,
    updatedAt: new Date().toISOString(),
  };
  return memoryStore.orders[idx];
}

async function findOrderById(id) {
  if (isDbConnected()) {
    return normalizeDoc(await Order.findById(id));
  }
  return memoryStore.orders.find((o) => o.id === String(id)) || null;
}

async function updateOrderPayment(id, updates) {
  if (isDbConnected()) {
    return normalizeDoc(await Order.findByIdAndUpdate(id, updates, { new: true, runValidators: true }));
  }
  const idx = memoryStore.orders.findIndex((o) => o.id === String(id));
  if (idx === -1) return null;
  memoryStore.orders[idx] = {
    ...memoryStore.orders[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  return memoryStore.orders[idx];
}

// --- Settings ---
async function getSettings() {
  if (isDbConnected()) {
    const doc = await Settings.findOne({ key: "bakery_settings" });
    return normalizeDoc(doc) || memoryStore.settings;
  }
  return { ...memoryStore.settings };
}

async function updateSettings(updates) {
  if (isDbConnected()) {
    const doc = await Settings.findOneAndUpdate(
      { key: "bakery_settings" },
      { $set: updates },
      { new: true, upsert: true, runValidators: true },
    );
    return normalizeDoc(doc);
  }
  memoryStore.settings = { ...memoryStore.settings, ...updates };
  return { ...memoryStore.settings };
}

module.exports = {
  ensureSeedData,
  findUserByEmail,
  findUserById,
  createUser,
  listCustomers,
  listProducts,
  findProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  createEnquiry,
  findEnquiryById,
  listEnquiries,
  updateEnquiry,
  createOrder,
  findOrderById,
  listOrders,
  updateOrderStatus,
  updateOrderPayment,
  getSettings,
  updateSettings,
};
