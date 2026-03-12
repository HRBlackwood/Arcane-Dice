import { NextResponse } from "next/server"
import { processQueuedSupplierJobs } from "@/lib/supplier-fulfillment"
import { isConvexConfigured } from "@/lib/convex"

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

  try {
    const result = await processQueuedSupplierJobs(20)
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
