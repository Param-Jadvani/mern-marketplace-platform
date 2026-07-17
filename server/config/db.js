const dns = require("dns");
const { default: mongoose } = require("mongoose");
require("dotenv").config();

const applyDnsFallback = () => {
  const enabled = String(process.env.MONGODB_DNS_FALLBACK || "").toLowerCase() === "true";
  if (!enabled) {
    return;
  }

  const servers = (process.env.MONGODB_DNS_SERVERS || "1.1.1.1,1.0.0.1")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean);

  if (servers.length > 0) {
    dns.setServers(servers);
  }
};

const dbConnect = async () => {
  try {
    applyDnsFallback();
    console.log("Connecting to Mongoose DataBase...");

    if (!process.env.MONGODB_URL || !/^mongodb(\+srv)?:\/\//.test(process.env.MONGODB_URL)) {
      throw new Error(
        "MONGODB_URL is missing or invalid. It must start with mongodb:// or mongodb+srv://"
      );
    }

    await mongoose.connect(process.env.MONGODB_URL);
    console.log("Successfully connected to Mongoose DataBase");
  } catch (error) {
    console.error(
      "Failed to connect to MongoDB:",
      error.message,
      process.env.MONGODB_DNS_FALLBACK === "true"
        ? "(DNS fallback was enabled)"
        : "(DNS fallback is disabled)"
    );
    throw error;
  }
};
module.exports = dbConnect;
