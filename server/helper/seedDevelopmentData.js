const bcrypt = require('bcrypt');
const Product = require('../models/product.model');
const User = require('../models/user.model');

// Deliberately opt-in: this fixture must never run from a production process.
const seedDevelopmentData = async () => {
  if (process.env.NODE_ENV !== 'development' || process.env.SEED_DEMO_DATA !== 'true') {
    return;
  }

  const email = 'demo@example.test';
  let demoUser = await User.findOne({ email });
  if (!demoUser) {
    demoUser = await User.create({
      username: 'Demo Shopper',
      email,
      password: await bcrypt.hash('DemoPassword123!', 11),
      role: 'USER',
      isActive: true,
      isVerified: true,
    });
  }

  if (await Product.exists({ user: demoUser._id })) return;

  await Product.insertMany([
    { title: 'Demo T-shirt', description: 'Development fixture product.', price: 499, category: 'Apparel', InStockQty: 20, image: 'No picture uploaded', user: demoUser._id, isVerified: true },
    { title: 'Demo Mug', description: 'Development fixture product.', price: 299, category: 'Home', InStockQty: 15, image: 'No picture uploaded', user: demoUser._id, isVerified: true },
  ]);
  console.log('Development demo data seeded. Demo login: demo@example.test / DemoPassword123!');
};

module.exports = seedDevelopmentData;
