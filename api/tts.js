// api/tts.js — FPT.AI TTS v5 (giọng nữ Ban Mai - tiếng Việt chuẩn)
const fetch = require("node-fetch");

const FPT_TTS_ENDPOINT = "https://api.fpt.ai/hmi/tts/v5";
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).send("Method Not Allowed");

  const { text, voice = "banmai", format = "mp3", speed } = req.body || {};
  if (!text || text.trim().length < 2)
    return res.status(400).json({ error: "No text or too short" });

  const API_KEY = process.env.FPT_API_KEY;
  if (!API_KEY)
    return res.status(500).json({ error: "FPT_API_KEY not configured" });

  try {
    const headers = {
      api_key: API_KEY,
      voice: voice, // "banmai" = nữ miền Bắc; "lan_nhi" = nữ miền Nam
      format: format,
      "Cache-Control": "no-cache",
    };
    if (speed) headers["speed"] = String(speed);

    // 1️⃣ Gửi text đến FPT
    const fptResp = await fetch(FPT_TTS_ENDPOINT, {
      method: "POST",
      headers,
      body: text,
    });

    if (!fptResp.ok) {
      const txt = await fptResp.text().catch(() => "");
      return res.status(502).json({ error: "FPT request failed", detail: txt });
    }

    const j = await fptResp.json().catch(() => null);
    const asyncUrl = j?.async || j?.message;
    if (!asyncUrl)
      return res.status(500).json({ error: "No async URL from FPT", j });

    // 2️⃣ Poll URL để lấy file mp3 (tối đa 8 lần)
    const maxAttempts = 8;
    let attempt = 0;
    let audioResp = null;

    while (attempt < maxAttempts) {
      attempt++;
      audioResp = await fetch(asyncUrl);
      if (audioResp.ok) break;
      await sleep(900 * attempt);
    }

    if (!audioResp || !audioResp.ok) {
      return res
        .status(202)
        .json({ message: "Audio not ready", asyncUrl, status: audioResp?.status });
    }

    // 3️⃣ Trả file audio
    const buf = Buffer.from(await audioResp.arrayBuffer());
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-cache");
    res.send(buf);
  } catch (err) {
    console.error("FPT TTS error", err);
    res.status(500).json({ error: err.message });
  }
};
