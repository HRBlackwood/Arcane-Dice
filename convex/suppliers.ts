import { mutation, query } from "./_generated/server"
import { v } from "convex/values"

const candidateInputValidator = v.object({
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
})

export const bulkUpsertCandidates = mutation({
  args: {
    candidates: v.array(candidateInputValidator),
  },
  returns: v.object({
    inserted: v.number(),
    updated: v.number(),
  }),
  handler: async (ctx, args) => {
    let inserted = 0
    let updated = 0
    const now = Date.now()

    for (const candidate of args.candidates) {
      const existing = await ctx.db
        .query("supplierCandidates")
        .withIndex("by_sourceUrl", (q) => q.eq("sourceUrl", candidate.sourceUrl))
        .first()

      if (!existing) {
        await ctx.db.insert("supplierCandidates", {
          ...candidate,
          status: "pending_review",
          importedAt: now,
          updatedAt: now,
        })
        inserted += 1
        continue
      }

      await ctx.db.patch(existing._id, {
        ...candidate,
        updatedAt: now,
      })
      updated += 1
    }

    return { inserted, updated }
  },
})

export const listPendingCandidates = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("supplierCandidates"),
      source: v.union(v.literal("aliexpress"), v.literal("cj")),
      sourceUrl: v.string(),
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
  ),
  handler: async (ctx) => {
    return await ctx.db
      .query("supplierCandidates")
      .withIndex("by_status", (q) => q.eq("status", "pending_review"))
      .collect()
  },
})

export const approveCandidate = mutation({
  args: {
    candidateId: v.id("supplierCandidates"),
    localProductId: v.string(),
    reviewedBy: v.optional(v.string()),
    reviewNotes: v.optional(v.string()),
  },
  returns: v.id("supplierMappings"),
  handler: async (ctx, args) => {
    const candidate = await ctx.db.get(args.candidateId)
    if (!candidate) {
      throw new Error("Candidate not found")
    }

    const now = Date.now()
    const existingMap = await ctx.db
      .query("supplierMappings")
      .withIndex("by_localProductId", (q) =>
        q.eq("localProductId", args.localProductId)
      )
      .first()

    const stockQty = candidate.stockQty
    const stockStatus =
      typeof stockQty === "number"
        ? stockQty <= 0
          ? "out_of_stock"
          : stockQty <= 3
            ? "low_stock"
            : "in_stock"
        : "unknown"

    let mappingId = existingMap?._id
    if (!mappingId) {
      mappingId = await ctx.db.insert("supplierMappings", {
        localProductId: args.localProductId,
        source: candidate.source,
        sourceUrl: candidate.sourceUrl,
        sourceProductId: candidate.sourceProductId,
        sourceVariantId: candidate.sourceVariantId,
        supplierSku: candidate.sourceVariantId ?? candidate.sourceProductId,
        costInCents: candidate.costInCents,
        currency: candidate.currency,
        stockQty,
        stockStatus,
        isActive: true,
        approvedAt: now,
        updatedAt: now,
      })
    } else {
      await ctx.db.patch(mappingId, {
        source: candidate.source,
        sourceUrl: candidate.sourceUrl,
        sourceProductId: candidate.sourceProductId,
        sourceVariantId: candidate.sourceVariantId,
        supplierSku: candidate.sourceVariantId ?? candidate.sourceProductId,
        costInCents: candidate.costInCents,
        currency: candidate.currency,
        stockQty,
        stockStatus,
        isActive: true,
        updatedAt: now,
      })
    }

    await ctx.db.patch(args.candidateId, {
      status: "approved",
      reviewedBy: args.reviewedBy,
      reviewNotes: args.reviewNotes,
      reviewedAt: now,
      updatedAt: now,
    })

    return mappingId
  },
})

export const denyCandidate = mutation({
  args: {
    candidateId: v.id("supplierCandidates"),
    reviewedBy: v.optional(v.string()),
    reviewNotes: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.candidateId, {
      status: "denied",
      reviewedBy: args.reviewedBy,
      reviewNotes: args.reviewNotes,
      reviewedAt: Date.now(),
      updatedAt: Date.now(),
    })
    return null
  },
})

export const listActiveMappings = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("supplierMappings"),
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
  ),
  handler: async (ctx) => {
    return await ctx.db
      .query("supplierMappings")
      .withIndex("by_isActive", (q) => q.eq("isActive", true))
      .collect()
  },
})

export const getMappingsForCheckout = query({
  args: { productIds: v.array(v.string()) },
  returns: v.array(
    v.object({
      localProductId: v.string(),
      source: v.union(v.literal("aliexpress"), v.literal("cj")),
      sourceUrl: v.string(),
      supplierSku: v.optional(v.string()),
      stockQty: v.optional(v.number()),
      stockStatus: v.union(
        v.literal("in_stock"),
        v.literal("low_stock"),
        v.literal("out_of_stock"),
        v.literal("unknown")
      ),
      isActive: v.boolean(),
    })
  ),
  handler: async (ctx, args) => {
    const rows = await Promise.all(
      args.productIds.map(async (productId) => {
        return await ctx.db
          .query("supplierMappings")
          .withIndex("by_localProductId", (q) => q.eq("localProductId", productId))
          .first()
      })
    )

    return rows.filter(Boolean).map((row) => ({
      localProductId: row!.localProductId,
      source: row!.source,
      sourceUrl: row!.sourceUrl,
      supplierSku: row!.supplierSku,
      stockQty: row!.stockQty,
      stockStatus: row!.stockStatus,
      isActive: row!.isActive,
    }))
  },
})

export const refreshMappingStock = mutation({
  args: {
    localProductId: v.string(),
    stockQty: v.optional(v.number()),
    costInCents: v.optional(v.number()),
    currency: v.optional(v.string()),
    sourceUrl: v.optional(v.string()),
    supplierSku: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const mapping = await ctx.db
      .query("supplierMappings")
      .withIndex("by_localProductId", (q) => q.eq("localProductId", args.localProductId))
      .first()
    if (!mapping) return null

    const stockQty = args.stockQty
    const stockStatus =
      typeof stockQty === "number"
        ? stockQty <= 0
          ? "out_of_stock"
          : stockQty <= 3
            ? "low_stock"
            : "in_stock"
        : "unknown"

    await ctx.db.patch(mapping._id, {
      stockQty,
      stockStatus,
      costInCents: args.costInCents ?? mapping.costInCents,
      currency: args.currency ?? mapping.currency,
      sourceUrl: args.sourceUrl ?? mapping.sourceUrl,
      supplierSku: args.supplierSku ?? mapping.supplierSku,
      updatedAt: Date.now(),
    })
    return null
  },
})

export const enqueueFulfillmentJob = mutation({
  args: {
    orderId: v.id("orders"),
    stripeEventId: v.optional(v.string()),
  },
  returns: v.object({
    jobId: v.id("supplierFulfillmentJobs"),
    created: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("supplierFulfillmentJobs")
      .withIndex("by_orderId", (q) => q.eq("orderId", args.orderId))
      .first()
    if (existing) {
      return { jobId: existing._id, created: false }
    }

    const now = Date.now()
    const jobId = await ctx.db.insert("supplierFulfillmentJobs", {
      orderId: args.orderId,
      stripeEventId: args.stripeEventId,
      status: "queued",
      attemptCount: 0,
      nextAttemptAt: now,
      createdAt: now,
      updatedAt: now,
    })
    return { jobId, created: true }
  },
})

export const claimDueFulfillmentJobs = mutation({
  args: {
    now: v.number(),
    limit: v.number(),
  },
  returns: v.array(
    v.object({
      jobId: v.id("supplierFulfillmentJobs"),
      orderId: v.id("orders"),
      orderNumber: v.string(),
      stripeEventId: v.optional(v.string()),
      lineItems: v.array(
        v.object({
          productId: v.string(),
          productName: v.string(),
          quantity: v.number(),
          unitAmount: v.number(),
          currency: v.string(),
        })
      ),
      shippingAddress: v.object({
        line1: v.optional(v.string()),
        line2: v.optional(v.string()),
        city: v.optional(v.string()),
        state: v.optional(v.string()),
        postalCode: v.optional(v.string()),
        country: v.optional(v.string()),
      }),
      customerName: v.optional(v.string()),
      customerEmail: v.string(),
    })
  ),
  handler: async (ctx, args) => {
    const candidates = await ctx.db
      .query("supplierFulfillmentJobs")
      .withIndex("by_status", (q) => q.eq("status", "queued"))
      .collect()

    const due = candidates
      .filter((job) => job.nextAttemptAt <= args.now)
      .slice(0, Math.max(1, Math.min(args.limit, 20)))

    const claimed = []
    for (const job of due) {
      await ctx.db.patch(job._id, {
        status: "processing",
        updatedAt: Date.now(),
      })
      const order = await ctx.db.get(job.orderId)
      if (!order) {
        continue
      }
      claimed.push({
        jobId: job._id,
        orderId: order._id,
        orderNumber: order.orderNumber,
        stripeEventId: job.stripeEventId,
        lineItems: order.lineItems,
        shippingAddress: order.shippingAddress,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
      })
    }
    return claimed
  },
})

export const completeFulfillmentJob = mutation({
  args: {
    jobId: v.id("supplierFulfillmentJobs"),
    orderId: v.id("orders"),
    supplierOrderRef: v.string(),
    rawPayload: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const now = Date.now()
    await ctx.db.patch(args.jobId, {
      status: "succeeded",
      supplierOrderRef: args.supplierOrderRef,
      updatedAt: now,
      lastError: undefined,
    })

    const existing = await ctx.db
      .query("supplierFulfillments")
      .withIndex("by_orderId", (q) => q.eq("orderId", args.orderId))
      .first()
    if (!existing) {
      await ctx.db.insert("supplierFulfillments", {
        orderId: args.orderId,
        supplierOrderRef: args.supplierOrderRef,
        status: "placed",
        rawPayload: args.rawPayload,
        lastSyncedAt: now,
        createdAt: now,
        updatedAt: now,
      })
    } else {
      await ctx.db.patch(existing._id, {
        supplierOrderRef: args.supplierOrderRef,
        status: "placed",
        rawPayload: args.rawPayload,
        lastSyncedAt: now,
        updatedAt: now,
      })
    }

    await ctx.db.patch(args.orderId, {
      supplierOrderRef: args.supplierOrderRef,
      updatedAt: now,
    })
    return null
  },
})

export const failFulfillmentJob = mutation({
  args: {
    jobId: v.id("supplierFulfillmentJobs"),
    errorMessage: v.string(),
  },
  returns: v.object({
    deadLettered: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId)
    if (!job) return { deadLettered: true }

    const nextAttemptCount = job.attemptCount + 1
    const now = Date.now()
    if (nextAttemptCount >= 5) {
      await ctx.db.patch(args.jobId, {
        status: "dead_letter",
        attemptCount: nextAttemptCount,
        lastError: args.errorMessage,
        updatedAt: now,
      })
      return { deadLettered: true }
    }

    const backoffMs = Math.pow(2, nextAttemptCount) * 60_000
    await ctx.db.patch(args.jobId, {
      status: "queued",
      attemptCount: nextAttemptCount,
      nextAttemptAt: now + backoffMs,
      lastError: args.errorMessage,
      updatedAt: now,
    })
    return { deadLettered: false }
  },
})

export const listDeadLetterJobs = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("supplierFulfillmentJobs"),
      orderId: v.id("orders"),
      attemptCount: v.number(),
      lastError: v.optional(v.string()),
      updatedAt: v.number(),
    })
  ),
  handler: async (ctx) => {
    return await ctx.db
      .query("supplierFulfillmentJobs")
      .withIndex("by_status", (q) => q.eq("status", "dead_letter"))
      .collect()
  },
})

export const listTrackableFulfillments = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("supplierFulfillments"),
      orderId: v.id("orders"),
      supplierOrderRef: v.string(),
      status: v.union(
        v.literal("placed"),
        v.literal("processing"),
        v.literal("shipped"),
        v.literal("cancelled"),
        v.literal("failed")
      ),
      supplierTrackingNumber: v.optional(v.string()),
      supplierCarrier: v.optional(v.string()),
      lastSyncedAt: v.number(),
    })
  ),
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("supplierFulfillments")
      .withIndex("by_status", (q) => q.eq("status", "placed"))
      .collect()
    const processing = await ctx.db
      .query("supplierFulfillments")
      .withIndex("by_status", (q) => q.eq("status", "processing"))
      .collect()
    return [...rows, ...processing]
  },
})

export const applyTrackingUpdate = mutation({
  args: {
    fulfillmentId: v.id("supplierFulfillments"),
    orderId: v.id("orders"),
    status: v.union(
      v.literal("placed"),
      v.literal("processing"),
      v.literal("shipped"),
      v.literal("cancelled"),
      v.literal("failed")
    ),
    supplierTrackingNumber: v.optional(v.string()),
    supplierCarrier: v.optional(v.string()),
    rawPayload: v.optional(v.string()),
  },
  returns: v.object({
    becameShipped: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const current = await ctx.db.get(args.fulfillmentId)
    if (!current) return { becameShipped: false }

    const becameShipped = current.status !== "shipped" && args.status === "shipped"
    const now = Date.now()

    await ctx.db.patch(args.fulfillmentId, {
      status: args.status,
      supplierTrackingNumber: args.supplierTrackingNumber,
      supplierCarrier: args.supplierCarrier,
      rawPayload: args.rawPayload,
      lastSyncedAt: now,
      updatedAt: now,
    })

    if (args.status === "shipped") {
      await ctx.db.patch(args.orderId, {
        fulfillmentStatus: "fulfilled",
        trackingNumber: args.supplierTrackingNumber,
        supplierOrderRef: current.supplierOrderRef,
        updatedAt: now,
      })
    }

    return { becameShipped }
  },
})

export const touchSyncStatus = mutation({
  args: {
    jobKey: v.string(),
    success: v.boolean(),
    errorMessage: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const now = Date.now()
    const row = await ctx.db
      .query("supplierSyncStatus")
      .withIndex("by_jobKey", (q) => q.eq("jobKey", args.jobKey))
      .first()

    if (!row) {
      await ctx.db.insert("supplierSyncStatus", {
        jobKey: args.jobKey,
        lastRunAt: now,
        lastSuccessAt: args.success ? now : undefined,
        lastError: args.success ? undefined : args.errorMessage,
        updatedAt: now,
      })
      return null
    }

    await ctx.db.patch(row._id, {
      lastRunAt: now,
      lastSuccessAt: args.success ? now : row.lastSuccessAt,
      lastError: args.success ? undefined : args.errorMessage,
      updatedAt: now,
    })
    return null
  },
})

export const listSyncStatus = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("supplierSyncStatus"),
      jobKey: v.string(),
      lastRunAt: v.number(),
      lastSuccessAt: v.optional(v.number()),
      lastError: v.optional(v.string()),
      updatedAt: v.number(),
    })
  ),
  handler: async (ctx) => {
    return await ctx.db.query("supplierSyncStatus").collect()
  },
})
