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

    // Stage 1: Primary AI Product Extraction
    const primaryResult = await callGemini(geminiKey, query, image)

    // Stage 2: Double Reassurance Verification & Reconciliation Layer
    // Validates that explicit model numbers, versions, or generation identifiers from the query are faithfully preserved
    const verifiedResult = query
      ? await verifyAndReassureProduct(geminiKey, query, primaryResult)
      : primaryResult

    const searchQuery = String(verifiedResult.searchQuery || verifiedResult.name || query).slice(0, 180)
    const productUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(searchQuery)}`

    return Response.json({
      name: String(verifiedResult.name || "Identified Product"),
      description: String(verifiedResult.description || "AI-matched product suggestion."),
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

// Model fallback list for high availability
const GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3-flash-preview",
]

/**
 * Universal Gemini API call helper
 */
async function fetchGeminiJSON(apiKey: string, payload: any): Promise<any> {
  let lastErr: Error | null = null

  for (const model of GEMINI_MODELS) {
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

/**
 * Stage 1: Primary AI Product Extraction (completely generic, no hardcoded devices)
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
      text: `Identify the workplace technology product, hardware, mobile device, or equipment requested in: "${query}". Identify the brand, series, and specific model requested.`,
    })
  } else {
    parts.push({
      text: "Examine this photo. Identify the workplace hardware, peripheral, cable, or computer device shown.",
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
          text: `You are an expert IT inventory product finder. Given a user query or photo, identify the exact product, workplace hardware, mobile device, peripheral, or office equipment.

CORE RULES:
1. High-Fidelity Identification: Accurately identify the manufacturer/brand, product series, and specific model.
2. Version & Generation Fidelity: Strictly respect and preserve the user's requested version, generation, or model number. Do not alter or substitute requested model numbers with different generations.
3. Clean Formatting: Strip conversational filler (e.g. "find me a", "where can I get", "show me") and output only the product itself.
4. Output Schema: Return ONLY a valid JSON object with keys:
   - "name": Full brand and product model name.
   - "description": 1-2 concise sentences outlining key specifications or product context.
   - "searchQuery": Concise keywords for Google Shopping search for this exact item.
Do NOT include markdown code fences (no \`\`\`json). Return raw JSON only.`,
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
      temperature: 0.15,
    },
  }

  return await fetchGeminiJSON(apiKey, payload)
}

/**
 * Stage 2: Double Reassurance Verification & Reconciliation Layer
 * Detects any model generation divergence between the raw user query and the AI's candidate,
 * and programmatically / AI-reconciles it to ensure zero model substitution.
 */
async function verifyAndReassureProduct(
  apiKey: string,
  query: string,
  candidate: { name: string; description: string; searchQuery: string }
): Promise<{ name: string; description: string; searchQuery: string }> {
  if (!query || !candidate?.name) return candidate

  // Extract explicit numeric or generation tokens from the user's query (e.g., "8", "m4", "15", "x1")
  const words = query.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean)
  const queryModelTokens = words.filter((w) => /^\d+$/.test(w) || /^[a-z]\d+$/i.test(w) || /^\d+[a-z]+$/i.test(w))

  const candidateLower = candidate.name.toLowerCase()
  const missingTokens = queryModelTokens.filter((token) => !candidateLower.includes(token))

  // If all specific model tokens are already present in the candidate name, it passed verification!
  if (missingTokens.length === 0) {
    return candidate
  }

  // Discrepancy detected (e.g. user specified a model number that the candidate omitted or swapped)
  // Run an automated AI reconciliation pass to double-verify the product
  try {
    const reconcilePayload = {
      systemInstruction: {
        parts: [
          {
            text: `You are an AI verification and quality reassurance engine for an IT procurement system.
Your job is to reconcile a candidate product match with the user's original query.
Ensure that any specific model number, version, or generation explicitly requested by the user is faithfully preserved in the product title and search query, while keeping the manufacturer/brand and category identified.
Return ONLY valid JSON with keys: "name", "description", "searchQuery". No code fences.`,
          },
        ],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Original User Query: "${query}"
Candidate Result: ${JSON.stringify(candidate)}
Identified Missing Model Tokens: ${missingTokens.join(", ")}

Reassurance Verification Task:
Update the product "name", "description", and "searchQuery" so that the user's specified model generation/token is faithfully represented in the product title, retaining the correct manufacturer and category.`,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    }

    const reconciled = await fetchGeminiJSON(apiKey, reconcilePayload)
    if (reconciled && typeof reconciled.name === "string" && reconciled.name.trim()) {
      return reconciled
    }
  } catch (err) {
    console.warn("[Double Reassurance Pass Notice]:", err)
  }

  // Fallback programmatic alignment: if the AI still missed a model token, ensure the search query includes the original user terms
  return {
    ...candidate,
    searchQuery: `${candidate.name} ${missingTokens.join(" ")}`.trim(),
  }
}
