// /api/scan — reads a food photo and infers its amino-acid profile in one pass.
//
// Why vision instead of a barcode lookup: most packaged-food labels do not list
// lysine or arginine anywhere, and those two values are the entire point of the
// app. A vision model can read the food (or its label) and infer amino-acid
// content from food knowledge directly. Same pattern proven in the sister app.
//
// Compliance note: this endpoint returns nutrition information only. It never
// tells the user to eat or avoid anything, and it makes no claim about outbreaks
// or risk. The `note` field is descriptive ("higher in arginine than lysine"),
// never directive.

export const runtime = "edge";

const MODEL = "claude-haiku-4-5-20251001";

// Shown when no ANTHROPIC_API_KEY is configured, or if the upstream call fails.
// The demo never hard-breaks from a missing key — it shows a representative food
// and flags itself as demo mode so the UI can be honest about it.
const DEMO_FOODS = [
  { name: "Greek yogurt", emoji: "🥛", serving: "1 cup (245g)", lysine_mg: 810, arginine_mg: 280, zinc_mg: 1.6, confidence: "demo", note: "Higher in lysine than arginine." },
  { name: "Almonds", emoji: "🌰", serving: "28g (~23 nuts)", lysine_mg: 170, arginine_mg: 720, zinc_mg: 0.9, confidence: "demo", note: "Notably higher in arginine than lysine." },
  { name: "Chicken breast", emoji: "🍗", serving: "100g", lysine_mg: 2200, arginine_mg: 1500, zinc_mg: 0.9, confidence: "demo", note: "Higher in lysine than arginine." },
  { name: "Lentils", emoji: "🫘", serving: "1 cup cooked", lysine_mg: 1240, arginine_mg: 1380, zinc_mg: 2.5, confidence: "demo", note: "Roughly balanced, leaning slightly to arginine." },
];

function pickDemoFood() {
  return DEMO_FOODS[Math.floor(Math.random() * DEMO_FOODS.length)];
}

const PROMPT = `You are a nutrition-data extractor for a wellness app. Look at the food in this image and estimate its amino-acid profile for one typical serving.

Return ONLY a single JSON object, no prose, no markdown, no code fences. Use exactly these keys:
{
  "name": string,            // the food, e.g. "Greek yogurt"
  "emoji": string,           // one food emoji that best represents it
  "serving": string,         // a typical serving, e.g. "1 cup (245g)"
  "lysine_mg": number,       // estimated lysine in mg for that serving
  "arginine_mg": number,     // estimated arginine in mg for that serving
  "zinc_mg": number,         // estimated zinc in mg for that serving
  "confidence": "high" | "medium" | "low",
  "note": string             // one short, purely descriptive sentence about the lysine-to-arginine balance. Describe the food only. Never tell the user to eat or avoid it. Never mention outbreaks, risk, or medical outcomes.
}

If you cannot identify a food in the image, set name to "Unclear", confidence to "low", numbers to 0, and note to "Couldn't identify a food in this photo. Try again in better light."`;

function parseMediaType(dataUrl) {
  const m = /^data:(image\/[a-zA-Z0-9.+-]+);base64,/.exec(dataUrl || "");
  return m ? m[1] : "image/jpeg";
}

function stripBase64(dataUrl) {
  const i = (dataUrl || "").indexOf("base64,");
  return i >= 0 ? dataUrl.slice(i + "base64,".length) : dataUrl;
}

function extractJson(text) {
  if (!text) return null;
  // Be forgiving: strip any accidental fences, then grab the first {...} block.
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function coerceResult(obj) {
  if (!obj || typeof obj !== "object") return null;
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
  };
  return {
    name: String(obj.name || "Unclear").slice(0, 60),
    emoji: String(obj.emoji || "🍽️").slice(0, 4),
    serving: String(obj.serving || "1 serving").slice(0, 40),
    lysine_mg: num(obj.lysine_mg),
    arginine_mg: num(obj.arginine_mg),
    zinc_mg: (() => {
      const n = Number(obj.zinc_mg);
      return Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : 0;
    })(),
    confidence: ["high", "medium", "low"].includes(obj.confidence) ? obj.confidence : "medium",
    note: String(obj.note || "").slice(0, 160),
  };
}

export async function POST(request) {
  let image;
  try {
    const body = await request.json();
    image = body.image;
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }

  if (!image || typeof image !== "string") {
    return Response.json({ error: "No image provided." }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;

  // No key configured → graceful demo response.
  if (!apiKey) {
    return Response.json({ ...pickDemoFood(), demo_fallback: true });
  }

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 400,
        temperature: 0,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: parseMediaType(image),
                  data: stripBase64(image),
                },
              },
              { type: "text", text: PROMPT },
            ],
          },
        ],
      }),
    });

    if (!upstream.ok) {
      // Upstream error (rate limit, bad key, etc.) — degrade to demo mode
      // rather than breaking the user's flow.
      return Response.json({ ...pickDemoFood(), demo_fallback: true });
    }

    const data = await upstream.json();
    const text = Array.isArray(data.content)
      ? data.content.filter((b) => b.type === "text").map((b) => b.text).join("\n")
      : "";

    const parsed = coerceResult(extractJson(text));
    if (!parsed) {
      return Response.json({ ...pickDemoFood(), demo_fallback: true });
    }

    return Response.json(parsed);
  } catch {
    return Response.json({ ...pickDemoFood(), demo_fallback: true });
  }
}
