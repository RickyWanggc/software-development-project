import { generateText, gateway } from "ai"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const query = typeof body.query === "string" ? body.query.trim().slice(0, 500) : ""
    const image = typeof body.image === "string" && body.image.startsWith("data:image/") ? body.image : null
    if (!query && !image) return Response.json({ error: "Describe or photograph an item first." }, { status: 400 })

    const result = await generateText({
      model: gateway("openai/o4-mini"),
      system: "You identify purchasable workplace technology items. Return only valid JSON with keys name, description, searchQuery. Do not include markdown. searchQuery should be a concise retailer search phrase.",
      messages: [{
        role: "user",
        content: [
          ...(query ? [{ type: "text" as const, text: query }] : []),
          ...(image ? [{ type: "image" as const, image }] : []),
        ],
      }],
    })
    const parsed = JSON.parse(result.text.replace(/^```json\s*|\s*```$/g, ""))
    const searchQuery = String(parsed.searchQuery || parsed.name || query).slice(0, 180)
    return Response.json({
      name: String(parsed.name || "Workplace item"),
      description: String(parsed.description || "AI-matched product suggestion."),
      searchQuery,
      productUrl: `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(searchQuery)}`,
    })
  } catch (error) {
    console.error("[v0] product finder failed", error)
    return Response.json({ error: "The product finder could not identify that item. Try describing it another way." }, { status: 500 })
  }
}
