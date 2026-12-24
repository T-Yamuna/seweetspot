const store = require("../data/store");
const { ORDER_STATUSES } = require("../models/Order");

/**
 * POST /api/orders (authenticated customer/admin)
 */
async function createOrder(req, res, next) {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      preferredDeliveryDate = "",
      instructions = "",
      items,
      paymentMethod = "cod",
    } = req.body || {};

    if (!customerName || !customerPhone || !deliveryAddress) {
      return res.status(400).json({
        success: false,
        message: "Name, phone number, and delivery address are required.",
      });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await store.findProductById(item.productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product not found: ${item.productId}`,
        });
      }
      const quantity = Number(item.quantity) || 1;
      if (!product.isAvailable || product.stock < quantity) {
        return res.status(400).json({
          success: false,
          message: `${product.name} is unavailable or does not have enough stock.`,
        });
      }
      orderItems.push({
        productId: product.id,
        name: product.name,
        flavour: product.flavour,
        price: product.price,
        quantity,
        imageKey: product.imageKey || "truffle",
        imageUrl: product.imageUrl || "",
      });
      subtotal += product.price * quantity;
    }

    // Deduct stock after validation passes
    for (const item of orderItems) {
      const product = await store.findProductById(item.productId);
      const nextStock = Math.max(0, product.stock - item.quantity);
      await store.updateProduct(product.id, {
        stock: nextStock,
        isAvailable: nextStock > 0 ? product.isAvailable : false,
      });
    }

    const order = await store.createOrder({
      orderNumber: `SS-${Date.now().toString().slice(-6)}`,
      userId: req.user.id,
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail || req.user.email).trim(),
      customerPhone: String(customerPhone).trim(),
      deliveryAddress: String(deliveryAddress).trim(),
      preferredDeliveryDate: String(preferredDeliveryDate).trim(),
      instructions: String(instructions).trim(),
      items: orderItems,
      subtotal,
      discount: 0,
      total: subtotal,
      paymentMethod: paymentMethod === "online-test" ? "online-test" : "cod",
      paymentStatus: "pending",
      orderStatus: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/orders/my (authenticated user's own orders)
 */
async function getMyOrders(req, res, next) {
  try {
    const orders = await store.listOrders({ userId: req.user.id });
    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/orders (admin only)
 */
async function getAllOrders(_req, res, next) {
  try {
    const orders = await store.listOrders();
    res.status(200).json({
      success: true,
      count: orders.length,
      statuses: ORDER_STATUSES,
      orders,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/orders/:id/status (admin only)
 */
async function updateOrderStatus(req, res, next) {
  try {
    const { orderStatus } = req.body || {};
    if (!ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({ success: false, message: "Invalid order status." });
    }

    const updated = await store.updateOrderStatus(req.params.id, orderStatus);
    if (!updated) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated.",
      order: updated,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
};
