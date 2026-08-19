import express from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { ensureSeeded } from "./sample.js";
import uploadsRouter from "./routes/uploads.js";
import brokersRouter from "./routes/brokers.js";
import analyticsRouter from "./routes/analytics.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

ensureSeeded();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/uploads", uploadsRouter);
app.use("/api/brokers", brokersRouter);
app.use("/api/analytics", analyticsRouter);

app.get("/api/health", (req, res) => res.json({ ok: true }));

// Serve the built React client, if present (production/single-process mode).
const clientDist = path.join(__dirname, "..", "..", "client", "dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Broker Intelligence API listening on :${PORT}`));
