import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/auth";
import academicRoutes from "./routes/academics";
import profileRoutes from "./routes/profile";
import postRoutes from "./routes/posts";
import searchRoutes from "./routes/search";

const app = express();
const PORT = Number(process.env.BACKEND_PORT) || 5000;

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "VYORA API" });
});

app.use("/api", authRoutes);
app.use("/api", profileRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/academics", academicRoutes);

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error("MONGODB_URI is missing.");
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
  app.listen(PORT, () => {
    console.log(`VYORA API running at http://localhost:${PORT}`);
  });
} catch (error) {
  console.error("Could not connect to MongoDB:", error instanceof Error ? error.message : error);
  process.exit(1);
}
