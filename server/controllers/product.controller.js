const Product = require("../models/product.model");
const User = require("../models/user.model");
const sendMailVerification = require("../service/sendMail");
const mongoose = require("mongoose");
const { uploadImage, deleteImage } = require("../utils/cloudinary");

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getProducts = async (req, res) => {
  const { title, category, id } = req.query;
  const filter = {};

  try {
    if (title) filter.title = new RegExp(escapeRegex(title), "i");
    if (category) filter.category = category;
    if (id) {
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid product ID." });
      }
      filter._id = id;
    }

    filter.isVerified = true;
    const products = await Product.find(filter).populate(
      "user",
      "username email"
    );
    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve products. Please try again later.",
      error: error.message,
    });
  }
};

const getProductById = async (req, res) => {
  const { id } = req.params;
  try {
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    let product = await Product.findById(id)
      .populate({ path: "comments", populate: { path: "user", select: "username email" } })
      .populate("ratings");

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    if (!product.isVerified) {
      return res.status(404).json({ message: "Product not found." });
    }

    res.status(200).json(product);
  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve the product. Please try again later.",
      error: error.message,
    });
  }
};

const getProductByAdminId = async (req, res) => {
  const userId = req.user._id;

  try {
    const products = await Product.find({ user: userId });
    if (!products || products.length === 0) {
      return res
        .status(404)
        .json({ message: "No products found for this admin." });
    }

    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve products for the admin.",
      error: error.message,
    });
  }
};

const createProduct = async (req, res) => {
  const { title, description, price, category, InStockQty } = req.body;
  const user = req.user._id;

  try {
    const uploadedImage = req.file
      ? await uploadImage(req.file.buffer, "node-project/products")
      : null;

    const product = await Product.create({
      title,
      description,
      price,
      category,
      image: uploadedImage?.secure_url || "No picture uploaded",
      imagePublicId: uploadedImage?.public_id || null,
      InStockQty,
      user,
    });

    await User.findByIdAndUpdate(
      user,
      {
        $push: { products: product._id },
      },
      { new: true }
    );

    res.status(201).json({
      message: "Product created successfully.",
      product,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create the product. Please try again later.",
      error: error.message,
    });
  }
};

const updateProduct = async (req, res) => {
  const { id } = req.params;

  try {
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ message: "Product not found." });
    }
    if (req.user.role === "ADMIN" && existingProduct.user.toString() !== req.user._id) {
      return res.status(403).json({ message: "You can only update your own products." });
    }

    const allowedFields = ["title", "description", "price", "category", "InStockQty"];
    const updateData = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    );
    if (req.file) {
      const uploadedImage = await uploadImage(req.file.buffer, "node-project/products");
      updateData.image = uploadedImage.secure_url;
      updateData.imagePublicId = uploadedImage.public_id;
      await deleteImage(existingProduct.imagePublicId);
    }

    const product = await Product.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update the product. Please try again later.",
      error: error.message,
    });
  }
};

const deleteProduct = async (req, res) => {
  const { id } = req.params;
  const { sendEmail } = req.query; // More descriptive query param name

  try {
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const productToDelete = await Product.findById(id);
    if (!productToDelete) {
      return res.status(404).json({ message: "Product not found." });
    }
    if (req.user.role === "ADMIN" && productToDelete.user.toString() !== req.user._id) {
      return res.status(403).json({ message: "You can only delete your own products." });
    }

    const product = await Product.findByIdAndDelete(id).populate(
      "user",
      "email"
    );
    await deleteImage(product.imagePublicId);
    await User.findByIdAndUpdate(product.user._id || product.user, { $pull: { products: product._id } });

    if (sendEmail === "true") {
      const html = `<h1>Your product has been rejected</h1>`;
      try {
        await sendMailVerification(
          product.user.email,
          "Product Rejected",
          html
        );
      } catch (error) {
        console.error("Product rejection email failed:", error.message);
      }
    }

    res.status(200).json({
      message: "Product deleted successfully.",
      product,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete the product. Please try again later.",
      error: error.message,
    });
  }
};

const approveProduct = async (req, res) => {
  const { id } = req.params;

  try {
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { isVerified: true },
      { new: true }
    ).populate("user", "email");
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    const html = `<h1>Your product has been approved</h1>`;
    try {
      await sendMailVerification(product.user.email, "Product Approved", html);
    } catch (error) {
        console.error("Product approval email failed:", error.message);
    }

    res.status(200).json({
      message: "Product approved successfully.",
      product,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to approve the product. Please try again later.",
      error: error.message,
    });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductByAdminId,
  approveProduct,
};
