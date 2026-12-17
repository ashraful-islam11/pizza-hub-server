import express from "express";
import cors from "cors";
import "dotenv/config";
import { MongoClient } from "mongodb";

const app = express();
const port = process.env.PORT || 8000;

if (!process.env.MONGODB_URI) {
  console.error("Missing MONGODB_URI in environment variables.");
  process.exit(1);
}

// 1. Stripe Webhook MUST come BEFORE express.json() so raw signature verification works
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  (req, res) => {
    // Handle Stripe webhook event here (verify signature, save transaction, upgrade vendor plan)
    res.status(200).json({ received: true });
  }
);

// 2. Standard Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());

// 3. MongoDB Client & Shared DB Helper
const client = new MongoClient(process.env.MONGODB_URI);
let dbInstance = null;

export async function connectToMongoDB() {
  if (dbInstance) return dbInstance;
  await client.connect();
  dbInstance = client.db(process.env.DB_NAME || "pizzahub");
  console.log("Successfully connected to MongoDB!");
  return dbInstance;
}

export function getDB() {
  if (!dbInstance) {
    throw new Error("Database not initialized. Call connectToMongoDB() first.");
  }
  return dbInstance;
}

// Root route
app.get("/", (req, res) => {
  res.send({
    message: "Welcome to PizzaHub Platform!",
  });
});

// Start server
async function startServer() {
  try {
    await connectToMongoDB();
    app.listen(port, () => {
      console.log(`PizzaHub server running on port ${port}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();