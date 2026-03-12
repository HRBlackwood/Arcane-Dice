import { ConvexHttpClient } from "convex/browser"
import { makeFunctionReference } from "convex/server"

function getConvexUrl() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL
  if (!url) {
    throw new Error("Missing NEXT_PUBLIC_CONVEX_URL")
  }
  return url
}

export function isConvexConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_CONVEX_URL)
}

export function convexClient() {
  return new ConvexHttpClient(getConvexUrl())
}

export const convexFns = {
  reserveEventProcessing: makeFunctionReference<"mutation">(
    "events:reserveEventProcessing"
  ),
  completeEventProcessing: makeFunctionReference<"mutation">(
    "events:completeEventProcessing"
  ),
  createOrderFromCheckoutEvent: makeFunctionReference<"mutation">(
    "orders:createOrderFromCheckoutEvent"
  ),
  listPendingFulfillment: makeFunctionReference<"query">(
    "orders:listPendingFulfillment"
  ),
  markOrderFulfilled: makeFunctionReference<"mutation">(
    "orders:markOrderFulfilled"
  ),
  getOrderForShipmentEmail: makeFunctionReference<"query">(
    "orders:getOrderForShipmentEmail"
  ),
  bulkUpsertCandidates: makeFunctionReference<"mutation">(
    "suppliers:bulkUpsertCandidates"
  ),
  listPendingCandidates: makeFunctionReference<"query">(
    "suppliers:listPendingCandidates"
  ),
  approveCandidate: makeFunctionReference<"mutation">(
    "suppliers:approveCandidate"
  ),
  denyCandidate: makeFunctionReference<"mutation">(
    "suppliers:denyCandidate"
  ),
  listActiveMappings: makeFunctionReference<"query">(
    "suppliers:listActiveMappings"
  ),
  getMappingsForCheckout: makeFunctionReference<"query">(
    "suppliers:getMappingsForCheckout"
  ),
  refreshMappingStock: makeFunctionReference<"mutation">(
    "suppliers:refreshMappingStock"
  ),
  enqueueFulfillmentJob: makeFunctionReference<"mutation">(
    "suppliers:enqueueFulfillmentJob"
  ),
  claimDueFulfillmentJobs: makeFunctionReference<"mutation">(
    "suppliers:claimDueFulfillmentJobs"
  ),
  completeFulfillmentJob: makeFunctionReference<"mutation">(
    "suppliers:completeFulfillmentJob"
  ),
  failFulfillmentJob: makeFunctionReference<"mutation">(
    "suppliers:failFulfillmentJob"
  ),
  listDeadLetterJobs: makeFunctionReference<"query">(
    "suppliers:listDeadLetterJobs"
  ),
  listTrackableFulfillments: makeFunctionReference<"query">(
    "suppliers:listTrackableFulfillments"
  ),
  applyTrackingUpdate: makeFunctionReference<"mutation">(
    "suppliers:applyTrackingUpdate"
  ),
  touchSyncStatus: makeFunctionReference<"mutation">(
    "suppliers:touchSyncStatus"
  ),
  listSyncStatus: makeFunctionReference<"query">(
    "suppliers:listSyncStatus"
  ),
}
