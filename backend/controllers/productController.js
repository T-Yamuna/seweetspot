const store = require("../data/store");
const { CATEGORIES, FLAVOURS } = require("../models/Product");

/**
 * GET /api/products
 */
async function getProducts(req, res, next) {
  try {
    const { category, flavour, q, includeUnavailable } = req.query;
    const products = await store.listProducts({
      category,
      flavour,
      q,
      includeUnavailable: includeUnavailable === "true",
    });

    res.status(200).json({
      success: true,
      count: products.length,
      categories: CATEGORIES,
      flavours: FLAVOURS,
      products,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/:id
 */
async function getProductById(req, res, next) {
  try {
    const product = await store.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }
    return res.status(200).json({ success: true, product });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/products (admin only)
 */
async function createProduct(req, res, next) {
  try {
    const { name, description, category, flavour, price, stock, isAvailable, featured, imageKey, imageUrl } =
      req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: "Product name is required." });
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ success: false, message: "Product description is required." });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: "Invalid product category." });
    }
    if (!FLAVOURS.includes(flavour)) {
      return res.status(400).json({ success: false, message: "Invalid cake flavour." });
    }
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ success: false, message: "Price must be a valid non-negative number." });
    }
    const numericStock = stock !== undefined ? Number(stock) : 10;
    const uploadedUrl = req.file ? `/uploads/${req.file.filename}` : "";

    const product = await store.createProduct({
      name: String(name).trim(),
      description: String(description).trim(),
      category,
      flavour,
      price: numericPrice,
      stock: Number.isNaN(numericStock) || numericStock < 0 ? 0 : numericStock,
      isAvailable: isAvailable === undefined ? true : isAvailable === true || isAvailable === "true",
      featured: featured === true || featured === "true",
      imageKey: imageKey || "truffle",
      imageUrl: uploadedUrl || (imageUrl ? String(imageUrl).trim() : ""),
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/products/:id (admin only)
 */
async function updateProduct(req, res, next) {
  try {
    const body = req.body || {};
    const updates = {};

    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.category !== undefined) {
      if (!CATEGORIES.includes(body.category)) {
        return res.status(400).json({ success: false, message: "Invalid product category." });
      }
      updates.category = body.category;
    }
    if (body.flavour !== undefined) {
      if (!FLAVOURS.includes(body.flavour)) {
        return res.status(400).json({ success: false, message: "Invalid cake flavour." });
      }
      updates.flavour = body.flavour;
    }
    if (body.price !== undefined) {
      const p = Number(body.price);
      if (Number.isNaN(p) || p < 0) {
        return res.status(400).json({ success: false, message: "Invalid price." });
      }
      updates.price = p;
    }
    if (body.stock !== undefined) {
      const s = Number(body.stock);
      if (Number.isNaN(s) || s < 0) {
        return res.status(400).json({ success: false, message: "Invalid stock quantity." });
      }
      updates.stock = s;
    }
    if (body.isAvailable !== undefined) {
      updates.isAvailable = body.isAvailable === true || body.isAvailable === "true";
    }
    if (body.featured !== undefined) {
      updates.featured = body.featured === true || body.featured === "true";
    }
    if (body.imageKey !== undefined) updates.imageKey = String(body.imageKey).trim();
    if (req.file) {
      updates.imageUrl = `/uploads/${req.file.filename}`;
    } else if (body.imageUrl !== undefined) {
      updates.imageUrl = String(body.imageUrl).trim();
    }

    const updated = await store.updateProduct(req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      product: updated,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/products/:id (admin only)
 */
async function deleteProduct(req, res, next) {
  try {
    const removed = await store.deleteProduct(req.params.id);
    if (!removed) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }
    return res.status(200).json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
