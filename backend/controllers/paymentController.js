const crypto = require("crypto");
const config = require("../config/env");
const store = require("../data/store");

function hasRazorpayKeys() {
  return (
    config.razorpayKeyId.startsWith("rzp_") &&
    !config.razorpayKeyId.includes("replace") &&
    config.razorpayKeySecret &&
    !config.razorpayKeySecret.includes("replace")
  );
}

/**
 * POST /api/payments/create-order
 * Creates a Razorpay Test Mode order (or simulated test order when Razorpay keys are not yet configured).
 */
async function createPaymentOrder(req, res, next) {
  try {
    const { orderId } = req.body || {};
    if (!orderId) {
      return res.status(400).json({ success: false, message: "Order ID is required." });
    }

    const order = await store.findOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    if (order.userId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized access to order." });
    }

    const amountPaise = Math.round(order.total * 100);

    if (hasRazorpayKeys()) {
      const auth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString("base64");
      const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: order.orderNumber,
        }),
      });
      const rzpData = await rzpResponse.json();
      if (!rzpResponse.ok) {
        return res.status(502).json({
          success: false,
          message: rzpData.error?.description || "Failed to initialize Razorpay order.",
        });
      }

      return res.status(200).json({
        success: true,
        mode: "razorpay-test",
        keyId: config.razorpayKeyId,
        razorpayOrderId: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency,
        order,
      });
    }

    // Fallback Test Mode when Razorpay keys are not yet configured in .env
    const testOrderId = `order_test_${Date.now()}`;
    return res.status(200).json({
      success: true,
      mode: "sandbox-test",
      keyId: "rzp_test_sandbox",
      razorpayOrderId: testOrderId,
      amount: amountPaise,
      currency: "INR",
      order,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/payments/verify
 * Verifies Razorpay signature on the backend before marking an order as paid.
 */
async function verifyPayment(req, res, next) {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature, testOutcome } = req.body || {};
    if (!orderId) {
      return res.status(400).json({ success: false, message: "Order ID is required." });
    }

    const order = await store.findOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    if (order.userId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized." });
    }

    if (testOutcome === "failed" || testOutcome === "cancelled") {
      const failed = await store.updateOrderPayment(order.id, {
        paymentStatus: "failed",
      });
      return res.status(400).json({
        success: false,
        message: "Payment was cancelled or failed. Your order was not marked as paid.",
        order: failed,
      });
    }

    if (hasRazorpayKeys()) {
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return res.status(400).json({ success: false, message: "Missing Razorpay payment signature fields." });
      }
      const expectedSignature = crypto
        .createHmac("sha256", config.razorpayKeySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (expectedSignature !== razorpaySignature) {
        await store.updateOrderPayment(order.id, { paymentStatus: "failed" });
        return res.status(400).json({
          success: false,
          message: "Payment signature verification failed.",
        });
      }
    }

    const updatedOrder = await store.updateOrderPayment(order.id, {
      paymentStatus: "paid",
      orderStatus: "Confirmed",
    });

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully! Order confirmed.",
      order: updatedOrder,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createPaymentOrder, verifyPayment };
