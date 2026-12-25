
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

import connectDB from "./config/database.js";
import destinationRoutes from "./routes/destinationRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import startDeliveryWorker from "./workers/deliveryWorker.js";
import dlqRoutes from "./routes/dlqRoutes.js";

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL
}));

app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "HookRelay API is running",
    timestamp: new Date().toISOString()
  });
});

app.use("/api/destinations", destinationRoutes);

app.use("/api/events", eventRoutes);

app.use("/api/dlq", dlqRoutes);

// Start server only after database connects
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`HookRelay API running on port ${PORT}`);
    });

    startDeliveryWorker();
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
