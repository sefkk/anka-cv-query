require("dotenv").config();
const path = require("path");
const fs = require("fs");
const express = require("express");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const { buildAnalysisPrompt, buildSummaryPrompt } = require("./prompts");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

app.use(express.json({ limit: "10mb" }));
app.use(express.static(__dirname));

function getApiKey(req) {
  return req.body?.apiKey || process.env.GEMINI_API_KEY;
}

function extractJsonFromText(text) {
  const trimmed = text.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch (_) {
      return null;
    }
  }
  return null;
}

app.post("/api/analyze", async (req, res) => {
  const apiKey = getApiKey(req);
  if (!apiKey) {
    return res
      .status(400)
      .json({ error: "GEMINI_API_KEY ortam değişkeni veya istek body'sinde apiKey gerekli." });
  }

  const { cvs } = req.body;
  if (!Array.isArray(cvs) || cvs.length === 0) {
    return res.status(400).json({ error: "En az bir CV gerekli. Body: { cvs: [{ id, name, content }] }" });
  }

  const validCvs = cvs.filter(
    (c) => c && typeof c.id !== "undefined" && typeof c.name === "string" && typeof c.content === "string"
  );
  if (validCvs.length === 0) {
    return res.status(400).json({ error: "Geçerli CV formatı: { id, name, content } (hepsi dolu olmalı)." });
  }

  const committeeCounts = req.body.committeeCounts || {};

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = buildAnalysisPrompt(validCvs, committeeCounts);
    const result = await model.generateContent(prompt);
    const response = result.response;
    if (!response || !response.text) {
      return res.status(502).json({ error: "Gemini yanıt metni döndürmedi." });
    }
    const rawText = response.text();
    const parsed = extractJsonFromText(rawText);
    if (!parsed) {
      return res.status(502).json({
        error: "Gemini yanıtı geçerli JSON değil.",
        raw: rawText.slice(0, 500),
      });
    }
    ensureDataDir();
    fs.writeFileSync(path.join(DATA_DIR, "fits.json"), JSON.stringify(parsed, null, 2), "utf8");
    return res.json(parsed);
  } catch (err) {
    const message = err.message || "Gemini API hatası";
    const status = err.message && err.message.includes("API key") ? 401 : 502;
    return res.status(status).json({ error: message });
  }
});

app.post("/api/summarize", async (req, res) => {
  const apiKey = getApiKey(req);
  if (!apiKey) {
    return res
      .status(400)
      .json({ error: "GEMINI_API_KEY ortam değişkeni veya istek body'sinde apiKey gerekli." });
  }

  const { cvs } = req.body;
  if (!Array.isArray(cvs) || cvs.length === 0) {
    return res.status(400).json({ error: "En az bir CV gerekli." });
  }

  const validCvs = cvs.filter(
    (c) => c && typeof c.id !== "undefined" && typeof c.name === "string" && typeof c.content === "string"
  );
  if (validCvs.length === 0) {
    return res.status(400).json({ error: "Geçerli CV formatı: { id, name, content }." });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = buildSummaryPrompt(validCvs);
    const result = await model.generateContent(prompt);
    const response = result.response;
    if (!response || !response.text) {
      return res.status(502).json({ error: "Gemini yanıt metni döndürmedi." });
    }
    const rawText = response.text();
    const parsed = extractJsonFromText(rawText);
    if (!parsed || !Array.isArray(parsed.ozetler)) {
      return res.status(502).json({
        error: "Gemini yanıtı geçerli özet JSON'u değil.",
        raw: rawText.slice(0, 500),
      });
    }
    ensureDataDir();
    fs.writeFileSync(path.join(DATA_DIR, "summary.json"), JSON.stringify(parsed, null, 2), "utf8");
    return res.json(parsed);
  } catch (err) {
    const message = err.message || "Gemini API hatası";
    const status = err.message && err.message.includes("API key") ? 401 : 502;
    return res.status(status).json({ error: message });
  }
});

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`Sunucu http://localhost:${port} adresinde çalışıyor.`);
  });
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.warn(`Port ${port} kullanımda, ${port + 1} deneniyor...`);
      startServer(port + 1);
    } else {
      throw err;
    }
  });
}

startServer(PORT);
