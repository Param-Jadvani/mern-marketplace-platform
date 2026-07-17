const bcrypt = require('bcrypt');
const { GenerateToken } = require('../middlewares/JWT_AUTH');
const User = require('../models/user.model');
const sendMailVerification = require('../service/sendMail');
const { generateOTP, composeVerificationEmail } = require('../helper/helper');
const JWT = require('jsonwebtoken');
const crypto = require('crypto');
const RefreshToken = require('../models/refreshtoken.model');
const mongoose = require('mongoose');
const { uploadImage, deleteImage } = require('../utils/cloudinary');

const SALT_ROUNDS = Number(process.env.SALT_ROUNDS) || 11;

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Get Users (All Users or Filtered by Role)
const GetUsers = async (req, res) => {
  const { role, _id, name, email } = req.query;
  const filter = {};

  if (role) filter.role = role.toUpperCase();
  if (_id) {
    if (!mongoose.isValidObjectId(_id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }
    filter._id = _id;
  }
  if (name) filter.username = { $regex: escapeRegex(name), $options: 'i' };
  if (email) filter.email = { $regex: escapeRegex(email), $options: 'i' };

  try {
    let users = await User.find(filter, '-password');

    if (users.length === 0) {
      return res.status(404).json({ message: 'No users found.' });
    }

    // Return the users
    res.status(200).json({ message: 'Users retrieved successfully', users });
  } catch (error) {
    res.status(500).json({
      message: 'Something went wrong. Please try again later.',
      error: error.message,
    });
  }
};

// SignUp Function
const SignUp = async (req, res) => {
  const { username, email, password, number, role } = req.body;
  try {
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'This email is already used.' });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const requestedRole = role === 'ADMIN' ? 'ADMIN' : 'USER';
    const uploadedProfile = req.file
      ? await uploadImage(req.file.buffer, 'node-project/profiles')
      : null;

    const newUser = await User.create({
      username,
      email: normalizedEmail,
      password: hashedPassword,
      profile: uploadedProfile?.secure_url || undefined,
      profilePublicId: uploadedProfile?.public_id || null,
      number,
      role: requestedRole,
      isActive: requestedRole === 'ADMIN' ? false : true,
    });

    const tokenData = {
      _id: newUser._id,
      username: newUser.username,
      email: newUser.email,
      number: newUser.number,
      profile: newUser.profile,
      isActive: newUser.isActive,
      role: newUser.role,
      isVerified: newUser.isVerified,
    };

    const accessToken = await GenerateToken(tokenData, 'access', '15m');
    const otp = generateOTP();
    newUser.verificationOtpHash = crypto.createHash('sha256').update(otp).digest('hex');
    newUser.verificationOtpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await newUser.save();

    const subject = 'Email Verification';
    const html = composeVerificationEmail(newUser.username, accessToken, otp);

    sendMailVerification(newUser.email, subject, html).catch((error) => {
      console.error('Failed to send verification email:', error.message);
    });

    res.status(201).json({
      message: 'Account created. Please check your email to verify your account.',
      user: tokenData,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Something went wrong. Please try again later.',
      error: error.message,
    });
  }
};

// Login Function
const Login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ message: 'No account found with this email.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'This account is not active.' });
    }
    if (!user.isVerified) {
      return res.status(403).json({ message: 'Please verify your email before logging in.' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Wrong email or password.' });
    }

    const tokenData = {
      _id: user._id,
      username: user.username,
      email: user.email,
      number: user.number,
      profile: user.profile,
      isActive: user.isActive,
      role: user.role,
      isVerified: user.isVerified,
    };

    const familyId = crypto.randomUUID();

    const accessToken = await GenerateToken(tokenData, 'access', '15m');
    const refreshToken = await GenerateToken({ ...tokenData, familyId }, 'refresh', '7d');

    await RefreshToken.create({
      token: refreshToken,
      userId: user._id,
      familyId,
    });

    res.status(200).json({
      message: 'Login successful! Welcome back.',
      user: tokenData,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Something went wrong. Please try again later.',
      error: error.message,
    });
  }
};

// Verify Account (User or Admin)
const VerifyAccount = async (req, res) => {
  const { token, otp } = req.params;

  try {
    const decoded = JWT.verify(token, process.env.ACCESS_TOKEN_SECRET);
    const { email } = decoded;

    const user = await User.findById(decoded._id).select('+verificationOtpHash +verificationOtpExpiresAt');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const otpHash = crypto.createHash('sha256').update(String(otp)).digest('hex');
    if (!user.verificationOtpHash || !user.verificationOtpExpiresAt || user.verificationOtpExpiresAt < new Date() || !crypto.timingSafeEqual(Buffer.from(user.verificationOtpHash), Buffer.from(otpHash))) {
      return res.status(400).json({ message: 'Invalid or expired verification code.' });
    }
    user.isVerified = true;
    user.verificationOtpHash = null;
    user.verificationOtpExpiresAt = null;
    await user.save();

    const emailSubject = user.role === 'ADMIN' ? 'Admin Approval' : 'Account Verified';
    const emailBody = `<h1>${user.role} account verified successfully!</h1>`;

    sendMailVerification(user.email, emailSubject, emailBody).catch((error) => {
      console.error('Failed to send account verification email:', error.message);
    });

    res.status(200).json({
      message: `${user.role} verified successfully!`,
      user: {
        username: user.username,
        email: user.email,
        isActive: user.isActive,
        isVerified: true,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: 'Something went wrong. Please try again later.',
      error: error.message,
    });
  }
};

// Delete User Function
const deleteUser = async (req, res) => {
  const { id } = req.params;

  try {
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found. Please check the user ID.' });
    }
    await deleteImage(user.profilePublicId);
    res.status(200).json({ message: 'User deleted successfully.' });
  } catch (error) {
    res.status(500).json({
      message: 'Something went wrong. Please try again later.',
      error: error.message,
    });
  }
};

// Verify Admin Account
const verifyAdminAccount = async (req, res) => {
  const { adminId } = req.params;

  try {
    if (!mongoose.isValidObjectId(adminId)) {
      return res.status(400).json({ message: 'Invalid admin ID.' });
    }

    const updatedAdmin = await User.findByIdAndUpdate(adminId, { isActive: true }, { new: true });
    if (!updatedAdmin) {
      return res.status(404).json({ message: 'Admin not found.' });
    }

    const subject = 'Account Approved';
    const html = '<h1>Your account has been approved!</h1>';

    sendMailVerification(updatedAdmin.email, subject, html).catch((error) => {
      console.error('Failed to send admin approval email:', error.message);
    });

    res.status(200).json({ message: 'Admin verified successfully.', admin: updatedAdmin });
  } catch (error) {
    res.status(500).json({
      message: 'Something went wrong. Please try again later.',
      error: error.message,
    });
  }
};

// Block Admin Account
const blockAdminAccount = async (req, res) => {
  const { adminId } = req.params;

  try {
    if (!mongoose.isValidObjectId(adminId)) {
      return res.status(400).json({ message: 'Invalid admin ID.' });
    }

    const updatedAdmin = await User.findByIdAndUpdate(adminId, { isActive: false }, { new: true });
    if (!updatedAdmin) {
      return res.status(404).json({ message: 'Admin not found.' });
    }

    const subject = 'Account Blocked';
    const html = '<h1>Your account has been blocked.</h1>';

    sendMailVerification(updatedAdmin.email, subject, html).catch((error) => {
      console.error('Failed to send admin block email:', error.message);
    });

    res.status(200).json({ message: 'Admin blocked successfully.', admin: updatedAdmin });
  } catch (error) {
    res.status(500).json({
      message: 'Something went wrong. Please try again later.',
      error: error.message,
    });
  }
};

module.exports = {
  GetUsers,
  SignUp,
  Login,
  VerifyAccount,
  deleteUser,
  verifyAdminAccount,
  blockAdminAccount,
};
