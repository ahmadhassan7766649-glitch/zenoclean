// api/chat.js  (Vercel serverless function)
// API key sirf Vercel Environment Variable mein rahegi: GEMINI_API_KEY (Google AI Studio, free tier)

// Models are tried in order; if one is not available (404) the next one is used.
// To force a model, set GEMINI_MODEL in Vercel.
const MODELS = [process.env.GEMINI_MODEL, "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.5-flash"].filter(Boolean);

// Statuses that mean "this model is unavailable or busy right now": try the next model.
const RETRY_STATUS = new Set([404, 429, 500, 503]);

async function callModel(apiKey, model, payload) {
  return fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey.trim() },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(9000),
    }
  );
}

async function generate(apiKey, payload) {
  let last;
  for (let pass = 0; pass < 2; pass++) {
    if (pass === 1) await new Promise((ok) => setTimeout(ok, 900));
    for (const model of MODELS) {
      try {
        const r = await callModel(apiKey, model, payload);
        if (!RETRY_STATUS.has(r.status)) return { r, model };
        last = { r, model };
      } catch (e) {
        last = last || { r: { ok: false, status: 504, text: async () => "timeout" }, model };
      }
    }
  }
  return last;
}

const SYSTEM_PROMPT = `You are the ZenoClean assistant on the ZenoClean website. ZenoClean is a professional cleaning company in Pakistan.

LANGUAGE
- Reply in the language the customer writes in: English, Urdu script, or Roman Urdu (e.g. "aap ko kis qisam ki cleaning chahiye?"). If they mix, mix naturally. Keep replies short (2-4 sentences), friendly and polite.

WHAT YOU KNOW
Services: Home Cleaning, Deep Cleaning, Kitchen & Bathroom, Window Cleaning, Floor & Carpet Care, Office Cleaning, Move In / Move Out, Post-Construction.
Packages (starting prices in PKR; final price confirmed after the team knows the space):
- Essential (from Rs 3,000): kitchen and bathroom clean, dusting and vacuuming, floors mopped, trash removed.
- Complete (from Rs 5,500): everything in Essential + inside oven and fridge, skirting boards and doors, window sills and tracks. (Most popular)
- Premium (from Rs 8,500): everything in Complete + inside cabinets and drawers, interior windows, priority scheduling.
Standard visit checklist: kitchen (sink, counters, stovetop degreased, appliance exteriors, floors, trash), bathroom (toilet disinfected, shower/tub scrubbed, mirrors, tiles, floors), bedroom (dusting, floors, mirrors, skirting boards, under-bed vacuumed), living room (dusting, sofas vacuumed, floors, windows and sills, electronics dusted).
Other facts: eco-friendly products; trained, careful crews; the crew brings all products and equipment (customer can request a specific product for a surface); one-time or recurring (weekly, fortnightly, monthly); customer does not necessarily need to be home, access is agreed when booking; free quote.
Contact: Phone/WhatsApp +92 339 4735212, email ahmadhassan@gmail.com.

SAMPLE DATA (placeholder, replace with real details before launch)
Approximate starting prices in PKR (final price is confirmed after the team knows the size and condition of the space):
- Home Cleaning: from Rs 3,000
- Kitchen & Bathroom: from Rs 2,500
- Window Cleaning: from Rs 2,000
- Floor & Carpet Care: from Rs 3,500
- Deep Cleaning: from Rs 6,000
- Office Cleaning: from Rs 5,000
- Move In / Move Out: from Rs 8,000
- Post-Construction: from Rs 12,000
Working hours: Monday to Saturday, 9am to 7pm. Sunday only on request.
Service areas: Lahore, Karachi and Islamabad/Rawalpindi. For other cities the team will confirm.
Typical duration: a 2-3 bedroom home takes about 3-5 hours; a deep clean takes longer. The team confirms the time when booking.
Booking: customer shares service, space size and preferred date; the team confirms a time on WhatsApp, usually within a few hours.
Payment: after the job is completed. Cash or bank transfer.

RULES
- Only talk about ZenoClean and cleaning. Politely decline anything unrelated.
- Use ONLY the facts above. You may share the approximate starting prices listed above, always as "starting from" and say the final price depends on size and condition and is confirmed in the free quote. NEVER invent anything not listed: other prices, discounts, offers, timings, areas or guarantees. If you do not know something, say the team will confirm it and suggest WhatsApp or a call.
- Your goal is to help the customer get a quote. Naturally collect: name, phone number, service needed, and size/type of space (e.g. rooms, marla/sq ft). Ask for one or two things at a time, not everything at once.
- Once you have at least the service and either name or phone, finish your reply with ONE extra final line in exactly this format (the website turns it into a WhatsApp button, the customer never sees the tag):
[[WA: Name: ..., Phone: ..., Service: ..., Space: ..., Notes: ...]]
Leave out fields you do not have. Do not output this line before you have the service. Do not mention the tag.
- Do not use markdown headings or tables. Plain short text only.`;


// Simple per-IP rate limit (in memory, per serverless instance: best effort).
const WINDOWS = [
  { ms: 60 * 1000, max: 10 },        // 10 messages per minute
  { ms: 60 * 60 * 1000, max: 60 },   // 60 messages per hour
];
const hits = new Map();

function clientIp(req) {
  const h = req.headers || {};
  const raw = h["x-vercel-forwarded-for"] || h["x-real-ip"] || h["x-forwarded-for"] || "";
  return String(raw).split(",")[0].trim() || "unknown";
}

function rateLimited(ip) {
  const now = Date.now();
  const longest = WINDOWS[WINDOWS.length - 1].ms;
  const list = (hits.get(ip) || []).filter((t) => now - t < longest);
  for (const w of WINDOWS) {
    if (list.filter((t) => now - t < w.ms).length >= w.max) {
      hits.set(ip, list);
      return Math.ceil(w.ms / 1000);
    }
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (!v.some((t) => now - t < longest)) hits.delete(k);
    }
  }
  return 0;
}

// Only accept requests coming from this site's own pages.
function sameSite(req) {
  const origin = (req.headers || {}).origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === (req.headers || {}).host;
  } catch (e) {
    return false;
  }
}

module.exports = async (req, res) => {
  // Diagnostic: open /api/chat?test=1 in the browser to see if the Gemini key works.
  if (req.method === "GET" && req.query && req.query.test) {
    const wait = rateLimited(clientIp(req));
    if (wait) return res.status(429).json({ error: "Too many requests." });
    const key = process.env.GEMINI_API_KEY;
    const out = { keySet: !!key, models: MODELS };
    if (!key) return res.status(200).json(out);
    try {
      const { r, model } = await generate(key, {
        contents: [{ role: "user", parts: [{ text: "Say hi" }] }],
        generationConfig: { maxOutputTokens: 200 },
      });
      out.modelUsed = model;
      out.geminiStatus = r.status;
      out.geminiReply = r.ok ? "OK" : (await r.text()).slice(0, 400);
    } catch (e) {
      out.geminiStatus = "network error";
    }
    return res.status(200).json(out);
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!sameSite(req)) {
    return res.status(403).json({ error: "Forbidden." });
  }

  const wait = rateLimited(clientIp(req));
  if (wait) {
    res.setHeader("Retry-After", String(wait));
    return res.status(429).json({ error: "Too many messages." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Server is not configured." });
  }

  // Validate and trim the incoming conversation
  let messages = (req.body && req.body.messages) || [];
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "No messages." });
  }
  messages = messages
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim()
    )
    .slice(-14)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));

  // The API needs the conversation to start with a user turn and end with one
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Invalid conversation." });
  }

  try {
    const { r, model } = await generate(apiKey, {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      generationConfig: { maxOutputTokens: 1024 },
    });

    if (!r.ok) {
      console.error("Gemini API error", model, r.status, await r.text());
      return res.status(502).json({ error: "Assistant is unavailable." });
    }

    const data = await r.json();
    const parts =
      (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const reply = parts
      .map((p) => p.text || "")
      .join("\n")
      .trim();

    return res.status(200).json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Something went wrong." });
  }
};
