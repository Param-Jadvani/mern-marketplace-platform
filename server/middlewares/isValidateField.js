const isValidateField = (req, res, next) => {
  const { email, password } = req.body;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email || "")) {
    return res.status(400).json({ message: "Invalid email address" });
  }
  if (password !== undefined && String(password).length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }
  next();
};

const isExistFields = (req, res, next) => {
  const { title, description, price, category, InStockQty } = req.body;
  if (!title || !description || price === undefined || !category || InStockQty === undefined) {
    return res.status(400).json({ message: "All fields are required." });
  }
  if (Number(price) < 0 || Number(InStockQty) < 0) {
    return res.status(400).json({ message: "Price and stock quantity must be positive numbers." });
  }
  next();
};

module.exports = {
  isValidateField,
  isExistFields,
};
