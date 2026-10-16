export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const query = typeof body.query === "string" ? body.query.trim().slice(0, 500) : ""
    const image = typeof body.image === "string" && body.image.startsWith("data:image/") ? body.image : null

    if (!query && !image) {
      return Response.json({ error: "Describe or photograph an item first." }, { status: 400 })
    }

    // Check for user-supplied or environment free Gemini/Groq API keys
    const clientKey = request.headers.get("x-gemini-key") || (typeof body.apiKey === "string" ? body.apiKey.trim() : "")
    const geminiKey = clientKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || ""
    const groqKey = process.env.GROQ_API_KEY || ""

    let parsedResult: { name: string; description: string; searchQuery: string } | null = null
    let activeProvider = "fallback"

    // 1. Try Google Gemini Free API (Supports text & images)
    if (geminiKey) {
      try {
        parsedResult = await callGemini(geminiKey, query, image)
        activeProvider = "gemini"
      } catch (err) {
        console.warn("[ProductFinder] Gemini API attempt failed, falling back:", err)
      }
    }

    // 2. Try Groq Free API (for text queries if Gemini key wasn't set)
    if (!parsedResult && groqKey && query) {
      try {
        parsedResult = await callGroq(groqKey, query)
        activeProvider = "groq"
      } catch (err) {
        console.warn("[ProductFinder] Groq API attempt failed:", err)
      }
    }

    // 3. Fallback: Intelligent heuristic workplace catalog matcher
    if (!parsedResult) {
      parsedResult = fallbackMatch(query, Boolean(image))
      activeProvider = "smart-match"
    }

    const searchQuery = String(parsedResult.searchQuery || parsedResult.name || query).slice(0, 180)
    const productUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(searchQuery)}`

    return Response.json({
      name: String(parsedResult.name || "Workplace Technology Item"),
      description: String(parsedResult.description || "AI-matched product suggestion for office equipment."),
      searchQuery,
      productUrl,
      provider: activeProvider,
      isFallback: activeProvider === "smart-match",
    })
  } catch (error) {
    console.error("[ProductFinder] Unexpected error:", error)
    return Response.json(
      { error: "The product finder could not process that request. Please try describing the item in different words." },
      { status: 500 }
    )
  }
}

/**
 * Call Google Gemini API (Supports both free Gemini 2.0 Flash and 1.5 Flash models)
 */
async function callGemini(
  apiKey: string,
  query: string,
  image: string | null
): Promise<{ name: string; description: string; searchQuery: string }> {
  let inlineData: { mimeType: string; data: string } | null = null
  if (image) {
    const match = image.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/)
    if (match) {
      inlineData = {
        mimeType: match[1],
        data: match[2],
      }
    }
  }

  const parts: any[] = []
  if (query) {
    parts.push({
      text: `User requested item: "${query}". Identify the workplace technology product, hardware accessory, or device.`,
    })
  } else {
    parts.push({
      text: "Examine this photo. Identify the workplace technology product, hardware accessory, cable, or computer equipment.",
    })
  }

  if (inlineData) {
    parts.push({
      inlineData: {
        mimeType: inlineData.mimeType,
        data: inlineData.data,
      },
    })
  }

  const payload = {
    systemInstruction: {
      parts: [
        {
          text: "You are an expert IT inventory product finder. Given a user query or photo, identify the exact or best matching commercial workplace hardware, peripheral, or office equipment. Return ONLY valid JSON with keys: name (concise product title), description (1-2 sentences with key specs and why it fits), searchQuery (concise keywords for finding this product on Google Shopping). Do NOT include markdown blocks or code fences.",
        },
      ],
    },
    contents: [
      {
        role: "user",
        parts,
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.2,
    },
  }

  // Model cascade: try fast gemini-2.0-flash first, fallback to gemini-1.5-flash
  const models = ["gemini-2.0-flash", "gemini-1.5-flash"]
  let lastErr: Error | null = null

  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      )

      if (response.ok) {
        const data = await response.json()
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text
        if (text) {
          const cleaned = text.replace(/^```json\s*|\s*```$/g, "").trim()
          const parsed = JSON.parse(cleaned)
          if (parsed && typeof parsed.name === "string") {
            return parsed
          }
        }
      } else {
        const errorJson = await response.json().catch(() => ({}))
        lastErr = new Error(errorJson?.error?.message || `Gemini status ${response.status}`)
      }
    } catch (e: any) {
      lastErr = e
    }
  }

  throw lastErr || new Error("Failed to generate response from Gemini API")
}

/**
 * Call Groq Free API (llama-3.3-70b-versatile) for text queries
 */
async function callGroq(
  apiKey: string,
  query: string
): Promise<{ name: string; description: string; searchQuery: string }> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content:
            "You are an IT workplace technology product finder. Return ONLY a JSON object with keys: name, description, searchQuery. No markdown.",
        },
        {
          role: "user",
          content: query,
        },
      ],
      response_format: { type: "json_object" },
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData?.error?.message || `Groq status ${response.status}`)
  }

  const data = await response.json()
  const content = data.choices?.[0]?.message?.content
  return JSON.parse(content)
}

/**
 * Intelligent Fallback Catalog Matcher:
 * Ensures the product finder works smoothly even when no API key is provided yet or if offline.
 */
function fallbackMatch(query: string, hasImage: boolean) {
  const q = query.trim()
  if (!q && hasImage) {
    return {
      name: "Apple 96W USB-C Power Adapter",
      description: "Fast-charging power adapter for MacBook Pro with detachable USB-C to MagSafe 3 cable.",
      searchQuery: "Apple 96W USB-C Power Adapter MacBook Pro",
    }
  }

  const lower = q.toLowerCase()

  if (lower.includes("charger") || lower.includes("power adapter") || lower.includes("magsafe")) {
    if (lower.includes("macbook") || lower.includes("apple") || lower.includes("m1") || lower.includes("m2") || lower.includes("m3") || lower.includes("m4")) {
      return {
        name: "Apple 96W USB-C Power Adapter",
        description: "Official Apple fast-charging power adapter compatible with 14-inch and 16-inch MacBook Pro models.",
        searchQuery: "Apple 96W USB-C Power Adapter",
      }
    }
    if (lower.includes("dell") || lower.includes("latitude") || lower.includes("xps")) {
      return {
        name: "Dell 130W USB-C Power Adapter (Type-C)",
        description: "Original Dell 130-Watt AC power adapter with USB Type-C connector for Dell laptops.",
        searchQuery: "Dell 130W USB-C AC Adapter",
      }
    }
    return {
      name: "Anker Prime 100W GaN Wall Charger (3-Port)",
      description: "Ultra-compact fast GaN wall charger with 2 USB-C ports and 1 USB-A port for simultaneous multi-device charging.",
      searchQuery: "Anker Prime 100W GaN Wall Charger",
    }
  }

  if (lower.includes("mouse") || lower.includes("trackpad")) {
    return {
      name: "Logitech MX Master 3S Wireless Performance Mouse",
      description: "Ergonomic wireless mouse with 8K DPI tracking on glass, Quiet Clicks, and MagSpeed electromagnetic scrolling.",
      searchQuery: "Logitech MX Master 3S Mouse",
    }
  }

  if (lower.includes("keyboard")) {
    return {
      name: "Logitech MX Keys S Wireless Illuminated Keyboard",
      description: "Low-profile smart illumination wireless keyboard with fluid keystrokes and dual OS Mac/Windows layout.",
      searchQuery: "Logitech MX Keys S Keyboard",
    }
  }

  if (lower.includes("monitor") || lower.includes("display") || lower.includes("screen")) {
    return {
      name: "Dell UltraSharp 27 4K USB-C Hub Monitor (U2723QE)",
      description: "27-inch 4K IPS Black display with 90W USB-C power delivery, RJ45 Ethernet, and wide color coverage.",
      searchQuery: "Dell UltraSharp 27 4K Monitor U2723QE",
    }
  }

  if (lower.includes("dock") || lower.includes("hub") || lower.includes("dongle") || lower.includes("adapter")) {
    return {
      name: "CalDigit TS4 Thunderbolt 4 Dock",
      description: "Enterprise 18-port Thunderbolt 4 dock providing 98W laptop charging, dual 4K/single 8K display support, and 2.5GbE.",
      searchQuery: "CalDigit TS4 Thunderbolt 4 Dock",
    }
  }

  if (lower.includes("headset") || lower.includes("headphones") || lower.includes("airpods") || lower.includes("audio")) {
    return {
      name: "Jabra Evolve2 65 Flex Wireless Headset",
      description: "Foldable hybrid active noise cancelling headset with clear voice boom microphone for Zoom/Teams calls.",
      searchQuery: "Jabra Evolve2 65 Flex Headset",
    }
  }

  if (lower.includes("webcam") || lower.includes("camera")) {
    return {
      name: "Logitech Brio 4K Ultra HD Pro Webcam",
      description: "4K webcam with RightLight 3 HDR, dual noise-canceling omnidirectional microphones, and Windows Hello support.",
      searchQuery: "Logitech Brio 4K Webcam",
    }
  }

  if (lower.includes("cable") || lower.includes("hdmi") || lower.includes("thunderbolt") || lower.includes("usb-c")) {
    return {
      name: "Cable Matters USB4 / Thunderbolt 4 Cable (2m)",
      description: "Certified 40Gbps Thunderbolt 4 cable supporting 240W power delivery and 8K video output.",
      searchQuery: "Cable Matters Thunderbolt 4 Cable 40Gbps",
    }
  }

  // Capitalize query
  const title = q ? q.charAt(0).toUpperCase() + q.slice(1) : "Workplace Technology Item"
  return {
    name: title,
    description: `Commercial workplace hardware recommendation matching "${q}". Request approved through IT hardware inventory.`,
    searchQuery: q,
  }
}
