import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  orders: defineTable({
    orderNumber: v.string(),
    stripeSessionId: v.string(),
    stripePaymentIntentId: v.optional(v.string()),
    stripeEventId: v.string(),
    customerEmail: v.string(),
    customerName: v.optional(v.string()),
    shippingAddress: v.object({
      line1: v.optional(v.string()),
      line2: v.optional(v.string()),
      city: v.optional(v.string()),
      state: v.optional(v.string()),
      postalCode: v.optional(v.string()),
      country: v.optional(v.string()),
    }),
    lineItems: v.array(
      v.object({
        productId: v.string(),
        productName: v.string(),
        quantity: v.number(),
        unitAmount: v.number(),
        currency: v.string(),
      })
    ),
    subtotalAmount: v.number(),
    discountAmount: v.number(),
    shippingAmount: v.number(),
    totalAmount: v.number(),
    currency: v.string(),
    couponCode: v.optional(v.string()),
    fulfillmentStatus: v.union(
      v.literal("pending_fulfillment"),
      v.literal("fulfilled"),
      v.literal("cancelled")
    ),
    trackingNumber: v.optional(v.string()),
    supplierOrderRef: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_stripeSessionId", ["stripeSessionId"])
    .index("by_fulfillmentStatus", ["fulfillmentStatus"])
    .index("by_createdAt", ["createdAt"]),

  processedEvents: defineTable({
    eventId: v.string(),
    eventType: v.string(),
    processedAt: v.number(),
    orderId: v.optional(v.id("orders")),
  }).index("by_eventId", ["eventId"]),

  supplierCandidates: defineTable({
    source: v.union(v.literal("aliexpress"), v.literal("cj")),
    sourceUrl: v.string(),
    sourceProductId: v.optional(v.string()),
    sourceVariantId: v.optional(v.string()),
    title: v.string(),
    description: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    currency: v.string(),
    costInCents: v.number(),
    stockQty: v.optional(v.number()),
    rating: v.optional(v.number()),
    status: v.union(
      v.literal("pending_review"),
      v.literal("approved"),
      v.literal("denied")
    ),
    reviewedBy: v.optional(v.string()),
    reviewNotes: v.optional(v.string()),
    reviewedAt: v.optional(v.number()),
    importedAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_sourceUrl", ["sourceUrl"]),

  supplierMappings: defineTable({
    localProductId: v.string(),
    source: v.union(v.literal("aliexpress"), v.literal("cj")),
    sourceUrl: v.string(),
    sourceProductId: v.optional(v.string()),
    sourceVariantId: v.optional(v.string()),
    supplierSku: v.optional(v.string()),
    costInCents: v.number(),
    currency: v.string(),
    stockQty: v.optional(v.number()),
    stockStatus: v.union(
      v.literal("in_stock"),
      v.literal("low_stock"),
      v.literal("out_of_stock"),
      v.literal("unknown")
    ),
    isActive: v.boolean(),
    approvedAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_localProductId", ["localProductId"])
    .index("by_isActive", ["isActive"]),

  supplierFulfillmentJobs: defineTable({
    orderId: v.id("orders"),
    stripeEventId: v.optional(v.string()),
    status: v.union(
      v.literal("queued"),
      v.literal("processing"),
      v.literal("succeeded"),
      v.literal("failed"),
      v.literal("dead_letter")
    ),
    attemptCount: v.number(),
    nextAttemptAt: v.number(),
    lastError: v.optional(v.string()),
    supplierOrderRef: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_orderId", ["orderId"])
    .index("by_status", ["status"])
    .index("by_nextAttemptAt", ["nextAttemptAt"]),

  supplierFulfillments: defineTable({
    orderId: v.id("orders"),
    supplierOrderRef: v.string(),
    supplierTrackingNumber: v.optional(v.string()),
    supplierCarrier: v.optional(v.string()),
    status: v.union(
      v.literal("placed"),
      v.literal("processing"),
      v.literal("shipped"),
      v.literal("cancelled"),
      v.literal("failed")
    ),
    rawPayload: v.optional(v.string()),
    lastSyncedAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_orderId", ["orderId"])
    .index("by_status", ["status"]),

  supplierSyncStatus: defineTable({
    jobKey: v.string(),
    lastRunAt: v.number(),
    lastSuccessAt: v.optional(v.number()),
    lastError: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_jobKey", ["jobKey"]),
})
