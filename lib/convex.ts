import { ConvexHttpClient } from "convex/browser"
import { makeFunctionReference } from "convex/server"

function getConvexUrl() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL
  if (!url) {
    // #region agent log
    fetch('http://127.0.0.1:7648/ingest/d1a6dcb4-be14-4c1b-8ea0-c69b7b07ec7c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'b472e6'},body:JSON.stringify({sessionId:'b472e6',runId:'pre-fix',hypothesisId:'H1',location:'lib/convex.ts:7',message:'NEXT_PUBLIC_CONVEX_URL missing in runtime',data:{hasConvexUrl:false},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    throw new Error("Missing NEXT_PUBLIC_CONVEX_URL")
  }
  // #region agent log
  fetch('http://127.0.0.1:7648/ingest/d1a6dcb4-be14-4c1b-8ea0-c69b7b07ec7c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'b472e6'},body:JSON.stringify({sessionId:'b472e6',runId:'pre-fix',hypothesisId:'H1',location:'lib/convex.ts:11',message:'NEXT_PUBLIC_CONVEX_URL present in runtime',data:{hasConvexUrl:true},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  return url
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
