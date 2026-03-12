import "server-only"

export interface CjCatalogCandidate {
  source: "aliexpress" | "cj"
  sourceUrl: string
  sourceProductId?: string
  sourceVariantId?: string
  title: string
  description?: string
  imageUrl?: string
  currency: string
  costInCents: number
  stockQty?: number
  rating?: number
}

export interface CjOrderLineItem {
  supplierSku?: string
  sourceProductId?: string
  sourceVariantId?: string
  quantity: number
}

export interface CjShippingAddress {
  name?: string
  line1?: string
  line2?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string
  email?: string
}

export interface CjPlacedOrder {
  supplierOrderRef: string
  rawPayload?: unknown
}

export interface CjTrackingStatus {
  status: "placed" | "processing" | "shipped" | "cancelled" | "failed"
  trackingNumber?: string
  carrier?: string
  rawPayload?: unknown
}

function getConfig() {
  return {
    baseUrl: process.env.CJ_API_BASE_URL,
    apiKey: process.env.CJ_API_KEY,
    useMock: process.env.CJ_MOCK_MODE !== "false",
  }
}

function toCents(value: number | string | undefined, fallback = 0): number {
  const n = typeof value === "string" ? Number(value) : value
  if (!Number.isFinite(n)) return fallback
  return Math.max(0, Math.round(Number(n) * 100))
}

export async function searchCandidatesByAliExpressUrls(
  urls: string[]
): Promise<CjCatalogCandidate[]> {
  const cfg = getConfig()
  const cleaned = urls.map((u) => u.trim()).filter(Boolean)
  if (cleaned.length === 0) return []

  if (cfg.useMock || !cfg.baseUrl || !cfg.apiKey) {
    return cleaned.map((url, idx) => ({
      source: "aliexpress",
      sourceUrl: url,
      sourceProductId: `mock-prod-${idx + 1}`,
      sourceVariantId: `mock-var-${idx + 1}`,
      title: `AliExpress Candidate ${idx + 1}`,
      description: "Imported in mock mode. Replace with live CJ product metadata.",
      imageUrl: undefined,
      currency: "usd",
      costInCents: 1899 + idx * 100,
      stockQty: 25 - idx,
      rating: 4.5,
    }))
  }

  const response = await fetch(`${cfg.baseUrl}/catalog/aliexpress/resolve`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({ urls: cleaned }),
    cache: "no-store",
  })

  if (!response.ok) {
    throw new Error(`CJ catalog lookup failed (${response.status})`)
  }

  const json = (await response.json()) as {
    items?: Array<{
      sourceUrl: string
      sourceProductId?: string
      sourceVariantId?: string
      title?: string
      description?: string
      imageUrl?: string
      currency?: string
      cost?: number | string
      stockQty?: number
      rating?: number
    }>
  }

  return (json.items ?? []).map((item) => ({
    source: "aliexpress",
    sourceUrl: item.sourceUrl,
    sourceProductId: item.sourceProductId,
    sourceVariantId: item.sourceVariantId,
    title: item.title ?? "Untitled candidate",
    description: item.description,
    imageUrl: item.imageUrl,
    currency: (item.currency ?? "usd").toLowerCase(),
    costInCents: toCents(item.cost),
    stockQty: item.stockQty,
    rating: item.rating,
  }))
}

export async function placeSupplierOrder(input: {
  orderNumber: string
  lineItems: CjOrderLineItem[]
  shippingAddress: CjShippingAddress
}): Promise<CjPlacedOrder> {
  const cfg = getConfig()

  if (cfg.useMock || !cfg.baseUrl || !cfg.apiKey) {
    return {
      supplierOrderRef: `CJ-MOCK-${input.orderNumber}`,
      rawPayload: { mock: true, input },
    }
  }

  const response = await fetch(`${cfg.baseUrl}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify(input),
    cache: "no-store",
  })
  if (!response.ok) {
    throw new Error(`CJ place order failed (${response.status})`)
  }
  const json = (await response.json()) as {
    supplierOrderRef?: string
  }
  if (!json.supplierOrderRef) {
    throw new Error("CJ response missing supplierOrderRef")
  }
  return {
    supplierOrderRef: json.supplierOrderRef,
    rawPayload: json,
  }
}

export async function getTrackingStatus(
  supplierOrderRef: string
): Promise<CjTrackingStatus> {
  const cfg = getConfig()

  if (cfg.useMock || !cfg.baseUrl || !cfg.apiKey) {
    return {
      status: "shipped",
      trackingNumber: `MOCKTRK-${supplierOrderRef.slice(-8)}`,
      carrier: "CJ Mock Express",
      rawPayload: { mock: true, supplierOrderRef },
    }
  }

  const response = await fetch(
    `${cfg.baseUrl}/orders/${encodeURIComponent(supplierOrderRef)}/tracking`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      cache: "no-store",
    }
  )
  if (!response.ok) {
    throw new Error(`CJ tracking lookup failed (${response.status})`)
  }

  const json = (await response.json()) as {
    status?: "placed" | "processing" | "shipped" | "cancelled" | "failed"
    trackingNumber?: string
    carrier?: string
  }
  return {
    status: json.status ?? "processing",
    trackingNumber: json.trackingNumber,
    carrier: json.carrier,
    rawPayload: json,
  }
}
