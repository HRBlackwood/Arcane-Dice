import { NextResponse } from "next/server"
import { convexClient, convexFns } from "@/lib/convex"
import { importCandidatesFromEnvFeed } from "@/lib/supplier-catalog"

function authorize(request: Request) {
  const expected = process.env.JOB_RUNNER_SECRET
  if (!expected) return true
  const provided = request.headers.get("x-job-secret")
  // #region agent log
  fetch('http://127.0.0.1:7648/ingest/d1a6dcb4-be14-4c1b-8ea0-c69b7b07ec7c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'b472e6'},body:JSON.stringify({sessionId:'b472e6',runId:'pre-fix',hypothesisId:'H2',location:'app/api/jobs/cj-catalog-sync/route.ts:9',message:'catalog sync auth check',data:{hasJobSecret:Boolean(expected),hasProvidedHeader:Boolean(provided)},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  return provided === expected
}

export async function POST(request: Request) {
  // #region agent log
  fetch('http://127.0.0.1:7648/ingest/d1a6dcb4-be14-4c1b-8ea0-c69b7b07ec7c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'b472e6'},body:JSON.stringify({sessionId:'b472e6',runId:'pre-fix',hypothesisId:'H3',location:'app/api/jobs/cj-catalog-sync/route.ts:16',message:'catalog sync route entered',data:{hasConvexUrl:Boolean(process.env.NEXT_PUBLIC_CONVEX_URL)},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  if (!authorize(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const convex = convexClient()
  try {
    const result = await importCandidatesFromEnvFeed()
    await convex.mutation(convexFns.touchSyncStatus, {
      jobKey: "cj-catalog-sync",
      success: true,
    })
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await convex.mutation(convexFns.touchSyncStatus, {
      jobKey: "cj-catalog-sync",
      success: false,
      errorMessage: message,
    })
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
