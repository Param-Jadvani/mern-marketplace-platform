require('dotenv').config();
const JWT = require('jsonwebtoken');
const User = require('../models/user.model');
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;

const GenerateToken = async (data, type = 'refresh', expiresIn = '7d') => {
  return new Promise((resolve, reject) => {
    const secret = type === 'refresh' ? REFRESH_TOKEN_SECRET : ACCESS_TOKEN_SECRET;
    if (!secret) {
      reject(new Error(`${type.toUpperCase()}_TOKEN_SECRET is not configured`));
      return;
    }
    JWT.sign(data, secret, { expiresIn }, (err, token) => {
      if (err) {
        reject(err);
      } else {
        resolve(token);
      }
    });
  });
};

const verifyToken = async (req, res, next) => {
  try {
    if (!ACCESS_TOKEN_SECRET) {
      return res.status(500).json({ message: 'Access token secret is not configured' });
    }

    const authorization = req.headers.authorization;
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Token not found' });
    }
    try {
      const decodeData = JWT.verify(token, ACCESS_TOKEN_SECRET);
      if (!decodeData) {
        return res.status(401).json({ message: 'InValid Token' });
      }
      const user = await User.findById(decodeData._id).select(
        'username email number profile role isActive isVerified'
      );
      if (!user || !user.isActive || !user.isVerified) {
        return res.status(403).json({ message: 'Account is inactive, blocked, or unverified' });
      }

      req.user = {
        _id: user._id.toString(),
        username: user.username,
        email: user.email,
        number: user.number,
        profile: user.profile,
        role: user.role,
        isActive: user.isActive,
        isVerified: user.isVerified,
      };
      return next();
    } catch (error) {
      res.status(401).json({ message: 'Invalid or expired access token.' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { GenerateToken, verifyToken };
