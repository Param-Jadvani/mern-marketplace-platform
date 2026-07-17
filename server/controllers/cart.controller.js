const Cart = require("../models/cart.model");
const Product = require("../models/product.model");
const mongoose = require("mongoose");

const getCartByUserId = async (req, res) => {
  try {
    const userId = req.user._id;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required." });
    }

    const cart = await Cart.find({ user: userId }).populate("product"); // Populate product details

    res.status(200).json(cart);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const addToCart = async (req, res) => {
  try {
    const { product } = req.body;
    const userId = req.user._id;

    if (!mongoose.isValidObjectId(product)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const productExists = await Product.findById(product);
    if (!productExists || !productExists.isVerified) {
      return res.status(404).json({ message: "Product not found." });
    }

    const existingCart = await Cart.findOne({ product, user: userId });

    if (existingCart) {
      if (existingCart.quantity >= productExists.InStockQty) {
        return res.status(400).json({ message: "Requested quantity exceeds available stock." });
      }
      existingCart.quantity += 1;
      existingCart.totalPrice = existingCart.quantity * productExists.price; // Update total price
      await existingCart.save();
      return res.status(200).json({
        message: "Product quantity increased in cart.",
        cart: existingCart,
      });
    }

    // Create a new cart entry
    if (productExists.InStockQty < 1) {
      return res.status(400).json({ message: "Product is out of stock." });
    }
    const newCart = await Cart.create({
      product,
      quantity: 1,
      user: userId,
      totalPrice: productExists.price,
    });

    res.status(201).json({
      message: "Product added to cart.",
      cart: newCart,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteFromCart = async (req, res) => {
  try {
    const { cartId } = req.params;

    if (!mongoose.isValidObjectId(cartId)) {
      return res.status(400).json({ message: "Invalid cart ID." });
    }

    const deletedCart = await Cart.findOneAndDelete({ _id: cartId, user: req.user._id });

    if (!deletedCart) {
      return res.status(404).json({ message: "Cart not found." });
    }

    res
      .status(200)
      .json({ message: "Product deleted from cart.", cart: deletedCart });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateQuantity = async (req, res) => {
  try {
    const { cartId } = req.params;
    const { increase } = req.query;

    if (!mongoose.isValidObjectId(cartId)) {
      return res.status(400).json({ message: "Invalid cart ID." });
    }

    if (increase !== "true" && increase !== "false") {
      return res
        .status(400)
        .json({ message: "Invalid query parameter for increase." });
    }

    const cart = await Cart.findOne({ _id: cartId, user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: "Cart not found." });
    }

    // Increment or decrement the quantity
    if (increase === "true") {
      const product = await Product.findById(cart.product);
      if (!product || cart.quantity >= product.InStockQty) {
        return res.status(400).json({ message: "Requested quantity exceeds available stock." });
      }
      cart.quantity += 1;
    } else {
      cart.quantity -= 1;
    }

    if (cart.quantity <= 0) {
      await Cart.findByIdAndDelete(cartId);
      return res
        .status(200)
        .json({ message: "Product removed from cart.", cart: cart });
    }

    const product = await Product.findById(cart.product);
    if (!product) {
      await Cart.findByIdAndDelete(cartId);
      return res.status(404).json({ message: "Product not found." });
    }
    cart.totalPrice = cart.quantity * product.price; // Update total price
    await cart.save();

    res.status(200).json({ message: "Quantity updated.", cart });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getCartByUserId,
  addToCart,
  deleteFromCart,
  updateQuantity,
};
