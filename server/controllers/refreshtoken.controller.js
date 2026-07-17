const JWT = require('jsonwebtoken');
const RefreshToken = require('../models/refreshtoken.model');
const { GenerateToken } = require('../middlewares/JWT_AUTH');
const User = require('../models/user.model');

const verifyRefreshToken = async (req, res) => {
  const { refreshToken: oldRefreshToken } = req.body;

  if (!oldRefreshToken) {
    return res.status(400).json({ message: 'Refresh token is required' });
  }

  try {
    if (!process.env.REFRESH_TOKEN_SECRET) {
      return res.status(500).json({ message: 'Refresh token secret is not configured' });
    }

    const decoded = JWT.verify(oldRefreshToken, process.env.REFRESH_TOKEN_SECRET);

    const dbToken = await RefreshToken.findOne({ token: oldRefreshToken });

    if (!dbToken) {
      return res.status(403).json({ message: 'Invalid refresh token' });
    }

    if (dbToken.isUsed) {
      await RefreshToken.deleteMany({ familyId: decoded.familyId });
      return res.status(403).json({ message: 'Compromised login session. Please log in again.' });
    }

    dbToken.isUsed = true;
    await dbToken.save();

    const user = await User.findById(decoded._id).select('username email number profile role isActive isVerified');
    if (!user || !user.isActive) {
      return res.status(403).json({ message: 'Account is inactive or blocked' });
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

    const accessToken = await GenerateToken(tokenData, 'access', '15m');
    const refreshToken = await GenerateToken(
      { ...tokenData, familyId: decoded.familyId },
      'refresh',
      '7d',
    );

    await RefreshToken.create({
      token: refreshToken,
      userId: user._id,
      familyId: decoded.familyId,
    });

    res.status(200).json({ accessToken, refreshToken });
  } catch (error) {
    res.status(403).json({ message: 'Token expired or invalid.', error: error.message });
  }
};

module.exports = { verifyRefreshToken };
