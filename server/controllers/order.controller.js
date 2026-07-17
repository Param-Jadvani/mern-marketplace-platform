const crypto = require("crypto");
const Razorpay = require("razorpay");
const mongoose = require("mongoose");
const Order = require("../models/order.model");
const Cart = require("../models/cart.model");

const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

const razorpay =
  razorpayKeyId && razorpayKeySecret
    ? new Razorpay({
        key_id: razorpayKeyId,
        key_secret: razorpayKeySecret,
      })
    : null;

const buildOrderPayload = (cartItems, amount, receipt) => ({
  amount: Math.round(amount),
  currency: "INR",
  receipt,
  payment_capture: 1,
});

const getCartSnapshot = (cartItems) =>
  cartItems.map((item) => ({
    product: item.product._id,
    title: item.product.title,
    price: item.product.price,
    quantity: item.quantity,
    image: item.product.image || "",
  }));

const getCartTotal = (cartItems) =>
  cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

const clearUserCart = async (userId) => {
  await Cart.deleteMany({ user: userId });
};

const markOrderPaid = async ({
  orderDoc,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  verifiedViaWebhook = false,
}) => {
  if (!orderDoc) {
    return null;
  }

  if (orderDoc.status === "PAID") {
    return orderDoc;
  }

  orderDoc.status = "PAID";
  orderDoc.razorpayOrderId = razorpayOrderId || orderDoc.razorpayOrderId;
  orderDoc.razorpayPaymentId = razorpayPaymentId || orderDoc.razorpayPaymentId;
  orderDoc.razorpaySignature = razorpaySignature || orderDoc.razorpaySignature;
  orderDoc.paidAt = new Date();
  orderDoc.verifiedViaWebhook = verifiedViaWebhook;
  await orderDoc.save();
  await clearUserCart(orderDoc.user);
  return orderDoc;
};

const createOrder = async (req, res) => {
  try {
    if (!razorpay) {
      return res.status(500).json({ message: "Razorpay is not configured." });
    }

    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized." });
    }

    const cartItems = await Cart.find({ user: userId }).populate("product");
    if (!cartItems.length) {
      return res.status(400).json({ message: "Cart is empty." });
    }
    if (cartItems.some((item) => !item.product || !item.product.isVerified || item.quantity > item.product.InStockQty)) {
      return res.status(400).json({ message: "One or more cart items are unavailable or out of stock." });
    }

    const amount = Math.round(Number(req.body.amount));
    const currency = "INR";
    const receipt = req.body.receipt || `rcpt_${Date.now()}`;

    const subtotal = getCartTotal(cartItems);
    const gst = subtotal * 0.18;
    const expectedAmount = Math.max(100, Math.round((subtotal + gst) * 100));
    if (!Number.isFinite(amount) || amount < 100) {
      return res.status(400).json({ message: "Amount must be at least 100 paise." });
    }

    if (amount !== expectedAmount) {
      return res.status(400).json({ message: "Amount does not match cart total." });
    }

    const existingOrder = await Order.findOne({ receipt });
    if (existingOrder) {
      return res.status(409).json({ message: "Order already exists for this receipt." });
    }

    const razorpayOrder = await razorpay.orders.create(
      buildOrderPayload(cartItems, amount, receipt)
    );

    const orderDoc = await Order.create({
      user: userId,
      items: getCartSnapshot(cartItems),
      amount,
      currency,
      receipt,
      status: "CREATED",
      razorpayOrderId: razorpayOrder.id,
    });

    return res.status(200).json({
      order_id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      receipt: orderDoc.receipt,
      internal_order_id: orderDoc._id,
    });
  } catch (error) {
    if (error.statusCode === 401) {
      return res.status(401).json({ message: "Razorpay authentication failed." });
    }
    return res.status(500).json({ message: "Failed to create Razorpay order." });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing payment verification fields." });
    }

    if (!razorpayKeySecret) {
      return res.status(500).json({ message: "Razorpay is not configured." });
    }

    const expectedSignature = crypto
      .createHmac("sha256", razorpayKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      const orderDoc = await Order.findOne({ razorpayOrderId: razorpay_order_id });
      if (orderDoc && orderDoc.status !== "PAID") {
        orderDoc.status = "FAILED";
        await orderDoc.save();
      }
      return res.status(400).json({ message: "Invalid payment signature." });
    }

    const orderDoc = await Order.findOne({ razorpayOrderId: razorpay_order_id });
    if (!orderDoc) {
      return res.status(404).json({ message: "Order not found." });
    }
    if (orderDoc.user.toString() !== req.user._id) {
      return res.status(403).json({ message: "Forbidden." });
    }

    await markOrderPaid({
      orderDoc,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      verifiedViaWebhook: false,
    });

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      orderId: orderDoc._id,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to verify payment." });
  }
};

const handleWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(500).json({ message: "Webhook secret not configured." });
    }

    const signature = req.headers["x-razorpay-signature"];
    const rawBody = req.body;
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (!signature || signature.length !== expectedSignature.length || !crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature))) {
      return res.status(400).json({ message: "Invalid webhook signature." });
    }

    const payload = JSON.parse(rawBody.toString("utf8"));
    const event = payload.event;
    const paymentEntity =
      payload?.payload?.payment?.entity || payload?.payload?.order?.entity;

    if (!paymentEntity) {
      return res.status(200).json({ received: true });
    }

    const razorpayOrderId = paymentEntity.order_id || paymentEntity.id;
    const razorpayPaymentId = paymentEntity.id;
    const razorpaySignature = payload?.payload?.payment?.entity?.notes?.razorpay_signature || null;

    const orderDoc = await Order.findOne({ razorpayOrderId });
    if (!orderDoc) {
      return res.status(200).json({ received: true });
    }

    if (event === "payment.captured" || event === "order.paid") {
      await markOrderPaid({
        orderDoc,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        verifiedViaWebhook: true,
      });
    } else if (event === "payment.failed" && orderDoc.status !== "PAID") {
      orderDoc.status = "FAILED";
      await orderDoc.save();
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    return res.status(500).json({ message: "Failed to process webhook." });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate("items.product", "title price image")
      .populate("user", "username email role");

    return res.status(200).json(orders);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch orders." });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .sort({ createdAt: -1 })
      .populate("items.product", "title price image")
      .populate("user", "username email role");

    return res.status(200).json(orders);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch orders." });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ message: "Invalid order ID." });
    }

    const order = await Order.findById(orderId)
      .populate("items.product", "title price image")
      .populate("user", "username email role");

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    const isOwner = order.user?._id?.toString() === req.user?._id?.toString();
    const isStaff = ["ADMIN", "SUPERADMIN"].includes(req.user?.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({ message: "Forbidden." });
    }

    return res.status(200).json(order);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch order." });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ message: "Invalid order ID." });
    }

    if (status !== "CANCELLED") {
      return res.status(400).json({ message: "Invalid order status." });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.status === "PAID") {
      return res.status(400).json({ message: "Paid orders cannot be manually changed." });
    }
    order.status = status;
    await order.save();

    return res.status(200).json(order);
  } catch (error) {
    return res.status(500).json({ message: "Failed to update order status." });
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  handleWebhook,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};
