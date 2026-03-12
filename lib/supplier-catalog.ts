import "server-only"

import { convexClient, convexFns } from "@/lib/convex"
import { searchCandidatesByAliExpressUrls } from "@/lib/cjdropshipping"

export async function importAliExpressCandidates(urls: string[]) {
  const candidates = await searchCandidatesByAliExpressUrls(urls)
  if (candidates.length === 0) {
    return { inserted: 0, updated: 0 }
  }

  const convex = convexClient()
  return await convex.mutation(convexFns.bulkUpsertCandidates, {
    candidates,
  })
}

export async function importCandidatesFromEnvFeed() {
  const raw = process.env.CJ_CANDIDATE_FEED_JSON
  if (!raw) {
    return { inserted: 0, updated: 0 }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error("Invalid CJ_CANDIDATE_FEED_JSON: expected valid JSON array")
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Invalid CJ_CANDIDATE_FEED_JSON: expected JSON array")
  }

  const normalized = parsed
    .map((item) => {
      if (!item || typeof item !== "object") return null
      const row = item as Record<string, unknown>
      const sourceUrl = String(row.sourceUrl ?? "")
      const title = String(row.title ?? "")
      if (!sourceUrl || !title) return null

      return {
        source:
          row.source === "cj" || row.source === "aliexpress"
            ? row.source
            : "cj",
        sourceUrl,
        sourceProductId:
          typeof row.sourceProductId === "string" ? row.sourceProductId : undefined,
        sourceVariantId:
          typeof row.sourceVariantId === "string" ? row.sourceVariantId : undefined,
        title,
        description:
          typeof row.description === "string" ? row.description : undefined,
        imageUrl: typeof row.imageUrl === "string" ? row.imageUrl : undefined,
        currency:
          typeof row.currency === "string" ? row.currency.toLowerCase() : "usd",
        costInCents:
          typeof row.costInCents === "number"
            ? row.costInCents
            : typeof row.cost === "number"
              ? Math.round(row.cost * 100)
              : 0,
        stockQty: typeof row.stockQty === "number" ? row.stockQty : undefined,
        rating: typeof row.rating === "number" ? row.rating : undefined,
      }
    })
    .filter(Boolean)

  if (normalized.length === 0) {
    return { inserted: 0, updated: 0 }
  }

  const convex = convexClient()
  return await convex.mutation(convexFns.bulkUpsertCandidates, {
    candidates: normalized,
  })
}
