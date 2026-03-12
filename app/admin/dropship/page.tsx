import Link from "next/link"
import { convexClient, convexFns } from "@/lib/convex"
import { PRODUCTS } from "@/lib/products"
import { Button } from "@/components/ui/button"
import {
  approveCandidateAction,
  denyCandidateAction,
  importAliExpressCandidatesAction,
} from "./actions"

export const dynamic = "force-dynamic"

function formatMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100)
}

export default async function DropshipAdminPage() {
  const convex = convexClient()
  const [pendingCandidates, mappings] = await Promise.all([
    convex.query(convexFns.listPendingCandidates, {}),
    convex.query(convexFns.listActiveMappings, {}),
  ])

  return (
    <main className="min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Dropship Curation</h1>
            <p className="text-sm text-muted-foreground">
              Review imported AliExpress/CJ candidates before activating them in your storefront.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/fulfillment">
              <Button variant="outline">Fulfillment Queue</Button>
            </Link>
            <Link href="/">
              <Button variant="outline">Storefront</Button>
            </Link>
          </div>
        </div>

        <section className="rounded-xl border p-5 space-y-3">
          <h2 className="font-semibold">Import candidate URLs</h2>
          <p className="text-sm text-muted-foreground">
            Paste one AliExpress URL per line. These candidates enter the manual approval queue.
          </p>
          <form action={importAliExpressCandidatesAction} className="space-y-3">
            <textarea
              name="sourceUrls"
              required
              rows={5}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              placeholder={"https://www.aliexpress.com/item/...\nhttps://www.aliexpress.com/item/..."}
            />
            <Button type="submit">Import Candidates</Button>
          </form>
        </section>

        <section className="rounded-xl border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Pending review</h2>
            <span className="text-sm text-muted-foreground">
              {pendingCandidates.length} waiting
            </span>
          </div>

          {pendingCandidates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending candidates.</p>
          ) : (
            <div className="space-y-4">
              {pendingCandidates.map((candidate) => (
                <div key={candidate._id} className="rounded-lg border p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{candidate.title}</p>
                      <p className="text-xs text-muted-foreground break-all">{candidate.sourceUrl}</p>
                    </div>
                    <div className="text-sm text-right">
                      <p>{formatMoney(candidate.costInCents, candidate.currency)}</p>
                      <p className="text-xs text-muted-foreground">
                        Stock: {candidate.stockQty ?? "unknown"} {candidate.rating ? `· ${candidate.rating}★` : ""}
                      </p>
                    </div>
                  </div>

                  {candidate.description ? (
                    <p className="text-sm text-muted-foreground">{candidate.description}</p>
                  ) : null}

                  <form action={approveCandidateAction} className="grid gap-2 md:grid-cols-[1fr_220px_160px]">
                    <input type="hidden" name="candidateId" value={candidate._id} />
                    <select
                      name="localProductId"
                      required
                      defaultValue=""
                      className="h-10 rounded-md border bg-background px-3 text-sm"
                    >
                      <option value="" disabled>
                        Select local product/variant
                      </option>
                      {PRODUCTS.flatMap((product) => {
                        const rows = [{ id: product.id, name: product.name }]
                        for (const variant of product.variants ?? []) {
                          rows.push({
                            id: variant.id,
                            name: `${product.name} — ${variant.name}`,
                          })
                        }
                        return rows.map((row) => (
                          <option key={row.id} value={row.id}>
                            {row.name}
                          </option>
                        ))
                      })}
                    </select>
                    <input
                      name="reviewNotes"
                      placeholder="Approval notes (optional)"
                      className="h-10 rounded-md border bg-background px-3 text-sm"
                    />
                    <Button type="submit">Approve + Map</Button>
                  </form>

                  <form action={denyCandidateAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="candidateId" value={candidate._id} />
                    <input
                      name="reviewNotes"
                      placeholder="Denial reason (optional)"
                      className="h-10 w-full md:w-80 rounded-md border bg-background px-3 text-sm"
                    />
                    <Button variant="destructive" type="submit">
                      Deny Candidate
                    </Button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border p-5 space-y-3">
          <h2 className="font-semibold">Active supplier mappings</h2>
          {mappings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active mappings yet.</p>
          ) : (
            <div className="space-y-2">
              {mappings.map((map) => (
                <div
                  key={map._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{map.localProductId}</p>
                    <p className="text-xs text-muted-foreground break-all">{map.sourceUrl}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {map.stockStatus} · {map.stockQty ?? "?"} in stock
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
