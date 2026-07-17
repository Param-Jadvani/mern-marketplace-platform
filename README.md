# Node Project Website

React/Vite client and Express/MongoDB API for a small marketplace with role-based administration and Razorpay checkout.

## Run locally

1. Copy `server/.env.example` to `server/.env` and provide strong token secrets and a MongoDB connection string.
2. Copy `client/.env.example` to `client/.env`.
3. Run `npm ci` in both `client` and `server`.
4. Start the API with `npm start` in `server`, then run `npm run dev` in `client`.

To seed safe fixture data locally, set both `NODE_ENV=development` and `SEED_DEMO_DATA=true` in `server/.env`. The seeder is deliberately disabled for every other environment. It creates `demo@example.test` with password `DemoPassword123!`.

## Verification

Run `npm test` in `server`, and `npm run lint && npm run build` in `client`.

## Production notes

The API includes Helmet security headers, request-body limits, a baseline rate limit, graceful shutdown, and `/health` for load balancers. Use a managed MongoDB deployment with backups, a real transactional inventory/reservation workflow, HTTPS, managed secrets, and centralized logs/error monitoring. Browser-stored bearer tokens remain susceptible to XSS; for a public production deployment, migrate refresh tokens to secure, HttpOnly, SameSite cookies and add CSRF protection.
