export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const query = typeof body.query === "string" ? body.query.trim().slice(0, 500) : ""
    const image = typeof body.image === "string" && body.image.startsWith("data:image/") ? body.image : null

    if (!query && !image) {
      return Response.json({ error: "Please enter a product description or upload an image." }, { status: 400 })
    }

    // Retrieve free Gemini API key from client header, body, or server environment
    const clientKey = request.headers.get("x-gemini-key") || (typeof body.apiKey === "string" ? body.apiKey.trim() : "")
    const geminiKey = clientKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || ""

    if (!geminiKey) {
      return Response.json(
        {
          error:
            "Online AI API key is required. Please link your free Google Gemini API key by clicking 'Link Free API Key' above.",
          requiresKey: true,
        },
        { status: 401 }
      )
    }

    // Call live online Google Gemini API
    const parsedResult = await callGemini(geminiKey, query, image)

    const searchQuery = String(parsedResult.searchQuery || parsedResult.name || query).slice(0, 180)
    const productUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(searchQuery)}`

    return Response.json({
      name: String(parsedResult.name || "Identified Product"),
      description: String(parsedResult.description || "AI-matched product suggestion."),
      searchQuery,
      productUrl,
      provider: "gemini",
      isFallback: false,
    })
  } catch (error: any) {
    console.error("[ProductFinder Online API Error]:", error)
    const errorMsg = error?.message || "Failed to reach Google Gemini online API."
    return Response.json(
      {
        error: `Online AI Error: ${errorMsg}. Please verify your network connection and free API key.`,
      },
      { status: 502 }
    )
  }
}

/**
 * Live Google Gemini API call (Supports fast gemini-2.5-flash / gemini-2.0-flash / gemini-1.5-flash)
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
      text: `User requested item: "${query}". Identify the exact or best matching commercial workplace technology product, hardware accessory, or device.`,
    })
  } else {
    parts.push({
      text: "Examine this photo. Identify the exact commercial workplace hardware, peripheral, cable, or computer device shown.",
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

  // Tested and verified fast responding models for this free API tier
  const models = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
  ]
  let lastErr: Error | null = null

  for (const model of models) {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 8000)

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        }
      )
      clearTimeout(timeoutId)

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
        lastErr = new Error(errorJson?.error?.message || `Gemini API returned status ${response.status}`)
      }
    } catch (e: any) {
      lastErr = e
    }
  }

  throw lastErr || new Error("Could not receive valid response from Gemini API")
}
