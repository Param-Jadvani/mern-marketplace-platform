const express = require("express");
const {
  createOrder,
  verifyPayment,
  handleWebhook,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
} = require("../controllers/order.controller");
const { verifyToken } = require("../middlewares/JWT_AUTH");
const { isAdminOrSuperAdmin } = require("../middlewares/role");

const orderRouter = express.Router();

orderRouter.post("/create-order", verifyToken, createOrder);
orderRouter.post("/verify-payment", verifyToken, verifyPayment);
orderRouter.post("/webhook", express.raw({ type: "application/json" }), handleWebhook);
orderRouter.get("/orders/me", verifyToken, getMyOrders);
orderRouter.get("/orders", verifyToken, isAdminOrSuperAdmin, getAllOrders);
orderRouter.get("/orders/:orderId", verifyToken, getOrderById);
orderRouter.patch("/orders/:orderId/status", verifyToken, isAdminOrSuperAdmin, updateOrderStatus);

module.exports = orderRouter;
