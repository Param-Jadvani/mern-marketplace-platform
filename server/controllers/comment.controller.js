const Comment = require("../models/comment.model");
const Product = require("../models/product.model");
const mongoose = require("mongoose");

const getCommentByProductId = async (req, res) => {
  const { productId } = req.params;

  try {
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const comments = await Comment.find({ product: productId }).populate(
      "user",
      "username email"
    );

    res.status(200).json(comments);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to retrieve comments.", error: error.message });
  }
};

const createComment = async (req, res) => {
  const { product, text } = req.body;
  const userId = req.user._id;

  try {
    if (!mongoose.isValidObjectId(product) || !text?.trim()) {
      return res
        .status(400)
        .json({ message: "Product and comment text are required." });
    }

    const productExists = await Product.findById(product);
    if (!productExists) {
      return res.status(404).json({ message: "Product not found." });
    }

    const newComment = await Comment.create({
      user: userId,
      product,
      text: text.trim(),
    });
    await Product.findByIdAndUpdate(product, { $push: { comments: newComment._id } });

    res
      .status(201)
      .json({ message: "Comment added successfully.", comment: newComment });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to create comment.", error: error.message });
  }
};

const deleteComment = async (req, res) => {
  const { commentId } = req.params;

  try {
    if (!mongoose.isValidObjectId(commentId)) {
      return res.status(400).json({ message: "Invalid comment ID." });
    }

    const existingComment = await Comment.findById(commentId);
    if (!existingComment) {
      return res.status(404).json({ message: "Comment not found." });
    }
    if (existingComment.user.toString() !== req.user._id && req.user.role === "USER") {
      return res.status(403).json({ message: "You can only delete your own comments." });
    }

    const deletedComment = await Comment.findByIdAndDelete(commentId);
    await Product.findByIdAndUpdate(deletedComment.product, { $pull: { comments: deletedComment._id } });
    if (!deletedComment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    res.status(200).json({
      message: "Comment deleted successfully.",
      comment: deletedComment,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to delete comment.", error: error.message });
  }
};

const updateComment = async (req, res) => {
  const { commentId } = req.params;
  const { text } = req.body;

  try {
    if (!mongoose.isValidObjectId(commentId)) {
      return res.status(400).json({ message: "Invalid comment ID." });
    }
    if (!text?.trim()) {
      return res.status(400).json({ message: "Updated text is required." });
    }

    const existingComment = await Comment.findById(commentId);
    if (!existingComment) {
      return res.status(404).json({ message: "Comment not found." });
    }
    if (existingComment.user.toString() !== req.user._id) {
      return res.status(403).json({ message: "You can only update your own comments." });
    }

    const updatedComment = await Comment.findByIdAndUpdate(
      commentId,
      { text: text.trim() },
      { new: true }
    );

    res.status(200).json({
      message: "Comment updated successfully.",
      comment: updatedComment,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to update comment.", error: error.message });
  }
};

module.exports = {
  getCommentByProductId,
  createComment,
  deleteComment,
  updateComment,
};
