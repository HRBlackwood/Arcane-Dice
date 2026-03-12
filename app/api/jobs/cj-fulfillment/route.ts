import { NextResponse } from "next/server"
import { processQueuedSupplierJobs } from "@/lib/supplier-fulfillment"

function authorize(request: Request) {
  const expected = process.env.JOB_RUNNER_SECRET
  if (!expected) return true
  const provided = request.headers.get("x-job-secret")
  // #region agent log
  fetch('http://127.0.0.1:7648/ingest/d1a6dcb4-be14-4c1b-8ea0-c69b7b07ec7c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'b472e6'},body:JSON.stringify({sessionId:'b472e6',runId:'pre-fix',hypothesisId:'H2',location:'app/api/jobs/cj-fulfillment/route.ts:9',message:'fulfillment auth check',data:{hasJobSecret:Boolean(expected),hasProvidedHeader:Boolean(provided)},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  return provided === expected
}

export async function POST(request: Request) {
  // #region agent log
  fetch('http://127.0.0.1:7648/ingest/d1a6dcb4-be14-4c1b-8ea0-c69b7b07ec7c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'b472e6'},body:JSON.stringify({sessionId:'b472e6',runId:'pre-fix',hypothesisId:'H3',location:'app/api/jobs/cj-fulfillment/route.ts:14',message:'fulfillment route entered',data:{hasConvexUrl:Boolean(process.env.NEXT_PUBLIC_CONVEX_URL)},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  if (!authorize(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const result = await processQueuedSupplierJobs(20)
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
