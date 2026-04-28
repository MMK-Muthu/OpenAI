import "dotenv/config";
import fs from "node:fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import OpenAI from "openai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = Number(process.env.PORT) || 3000;
const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  console.error("Missing OPENAI_API_KEY in .env");
  process.exit(1);
}

const client = new OpenAI({ apiKey });
const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

/**
 * POST /api/chat
 * Body: { "input": "your prompt", "model": "gpt-5.5" } — model is optional
 */
app.post("/api/chat", async (req, res) => {
  const { input, model } = req.body ?? {};

  if (typeof input !== "string" || !input.trim()) {
    return res.status(400).json({
      error: "Bad request",
      message: 'Body must include a non-empty string field "input".',
    });
  }

  const resolvedModel =
    typeof model === "string" && model.trim() ? model.trim() : "gpt-5.5";

  try {
    const response = await client.responses.create({
      model: resolvedModel,
      input: input.trim(),
    });

    return res.json({
      output_text: response.output_text,
      model: resolvedModel,
    });
  } catch (err) {
    const status = err?.status ?? 500;
    const message =
      err?.message ?? "OpenAI request failed.";
    console.error("OpenAI error:", message);
    return res.status(status >= 400 && status < 600 ? status : 500).json({
      error: "OpenAI error",
      message,
    });
  }
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const INDEX_MARKER = "<!--NEURAL_DESK_API_ORIGIN-->";
const INDEX_SCRIPT = `<script>window.__NEURAL_DESK_API_ORIGIN__=${JSON.stringify("")};</script>`;

app.get("/", (_req, res) => {
  const filePath = path.join(__dirname, "index.html");
  let html = fs.readFileSync(filePath, "utf8");
  if (html.includes(INDEX_MARKER)) {
    html = html.replace(INDEX_MARKER, INDEX_SCRIPT);
  }
  res.type("html").send(html);
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  console.log(`POST http://localhost:${PORT}/api/chat`);
});
