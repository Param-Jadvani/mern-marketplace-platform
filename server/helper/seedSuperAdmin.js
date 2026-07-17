const bcrypt = require("bcrypt");
const User = require("../models/user.model");

const SALT_ROUNDS = Number(process.env.SALT_ROUNDS) || 11;

const seedSuperAdmin = async () => {
  const email = process.env.SUPERADMIN_EMAIL;
  const username = process.env.SUPERADMIN_USERNAME;
  const password = process.env.SUPERADMIN_PASSWORD;

  if (!email || !username || !password) {
    console.log("Superadmin seed skipped: missing SUPERADMIN_* env values.");
    return;
  }

  const existingSuperAdmin = await User.findOne({ role: "SUPERADMIN" });
  if (existingSuperAdmin) {
    return;
  }

  const existingByEmail = await User.findOne({ email });
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  if (existingByEmail) {
    existingByEmail.username = username;
    existingByEmail.role = "SUPERADMIN";
    existingByEmail.isActive = true;
    existingByEmail.isVerified = true;
    existingByEmail.password = hashedPassword;
    await existingByEmail.save();
    console.log("Superadmin account promoted from existing user.");
    return;
  }

  await User.create({
    username,
    email,
    password: hashedPassword,
    role: "SUPERADMIN",
    isActive: true,
    isVerified: true,
  });

  console.log("Superadmin account seeded successfully.");
};

module.exports = seedSuperAdmin;
