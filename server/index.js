const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const dbConnect = require('./config/db');
const UserRouter = require('./routes/user.routes');
const productRouter = require('./routes/product.routes');
const cartRouter = require('./routes/cart.routes');
const { verifyToken } = require('./middlewares/JWT_AUTH');
const commentRouter = require('./routes/comment.routes');
const orderRouter = require('./routes/order.routes');
const seedSuperAdmin = require('./helper/seedSuperAdmin');
const seedDevelopmentData = require('./helper/seedDevelopmentData');
require('dotenv').config();

const app = express();

const PORT = process.env.PORT || 4000;
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origin is not allowed by CORS'));
    },
    credentials: true,
  }),
);
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 200,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) => req.path === '/api/webhook',
    message: { message: 'Too many requests. Please try again later.' },
  }),
);

app.use('/user', UserRouter);
app.use('/product', productRouter);
app.use('/cart', verifyToken, cartRouter);
app.use('/comment', commentRouter);
app.use('/api', orderRouter);

app.get('/', (req, res) => {
  res.status(200).send({ message: 'API is running' });
});

app.get('/health', (req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  res.status(databaseReady ? 200 : 503).json({ status: databaseReady ? 'ok' : 'unavailable' });
});

app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON payload.' });
  }
  if (err.name === 'MulterError' || err.message?.startsWith('Invalid file type')) {
    return res.status(400).json({ message: err.message });
  }
  if (err.message === 'Origin is not allowed by CORS') {
    return res.status(403).json({ message: err.message });
  }
  console.error(err);
  return res.status(500).json({ message: 'Internal server error.' });
});

let server;

const startServer = async () => {
  try {
    await dbConnect();
    await seedSuperAdmin();
    await seedDevelopmentData();
    server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Server failed to start:', error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down gracefully.`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  process.exit(0);
};

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));

if (require.main === module) startServer();

module.exports = { app, startServer };
