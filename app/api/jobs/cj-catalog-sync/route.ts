import { NextResponse } from "next/server"
import { convexClient, convexFns, isConvexConfigured } from "@/lib/convex"
import { importCandidatesFromEnvFeed } from "@/lib/supplier-catalog"

function authorize(request: Request) {
  const expected = process.env.JOB_RUNNER_SECRET
  if (!expected) return true
  const provided = request.headers.get("x-job-secret")
  return provided === expected
}

export async function POST(request: Request) {
  if (!authorize(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!isConvexConfigured()) {
    return NextResponse.json(
      { error: "Convex is not configured. Set NEXT_PUBLIC_CONVEX_URL first." },
      { status: 503 }
    )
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
