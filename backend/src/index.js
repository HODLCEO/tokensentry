import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { z } from "zod";

const app = express();

app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("tiny"));

const corsOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map(s => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (corsOrigins.length === 0) return cb(null, true);
      if (corsOrigins.includes(origin)) return cb(null, true);
      return cb(new Error("CORS blocked"), false);
    }
  })
);

app.get("/health", (_req, res) => res.json({ ok: true }));

function pseudoRiskScore(key) {
  const a = String(key || "").toLowerCase();
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a.charCodeAt(i) * (i + 1);
  return Math.min(98, Math.max(4, (sum % 95) + 3));
}

const ScanSchema = z.object({
  chain: z.enum(["ethereum", "base", "solana"]),
  address: z.string().min(1)
});

app.post("/api/scan", (req, res) => {
  const parsed = ScanSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid payload" });

  const { chain, address } = parsed.data;
  const score = pseudoRiskScore(`${chain}:${address}`);
  res.json({ chain, address, score });
});

app.post("/api/wallet/snapshot", (req, res) => {
  const parsed = ScanSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid payload" });

  const { chain, address } = parsed.data;
  const score = pseudoRiskScore(`wallet:${chain}:${address}`);

  res.json({
    chain,
    address,
    score,
    updatedAt: Date.now(),
    note: "Demo snapshot. Replace with real indexer calls later."
  });
});

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`API listening on ${port}`));
