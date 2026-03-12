import "server-only"

import { convexClient, convexFns } from "@/lib/convex"
import { getTrackingStatus, placeSupplierOrder } from "@/lib/cjdropshipping"
import { sendShipmentEmail } from "@/lib/email"

export async function processQueuedSupplierJobs(limit = 10) {
  const convex = convexClient()
  const jobs = await convex.mutation(convexFns.claimDueFulfillmentJobs, {
    now: Date.now(),
    limit,
  })

  let processed = 0
  for (const job of jobs) {
    processed += 1
    try {
      const mapRows = await convex.query(convexFns.getMappingsForCheckout, {
        productIds: job.lineItems.map((x) => x.productId),
      })
      const mapByProductId = new Map(mapRows.map((x) => [x.localProductId, x]))

      const lineItems = job.lineItems.map((item) => {
        const mapping = mapByProductId.get(item.productId)
        if (!mapping || !mapping.isActive) {
          throw new Error(`No active supplier mapping for ${item.productId}`)
        }
        return {
          supplierSku: mapping.supplierSku,
          sourceProductId: undefined,
          sourceVariantId: undefined,
          quantity: item.quantity,
        }
      })

      const result = await placeSupplierOrder({
        orderNumber: job.orderNumber,
        lineItems,
        shippingAddress: {
          name: job.customerName,
          line1: job.shippingAddress.line1,
          line2: job.shippingAddress.line2,
          city: job.shippingAddress.city,
          state: job.shippingAddress.state,
          postalCode: job.shippingAddress.postalCode,
          country: job.shippingAddress.country,
          email: job.customerEmail,
        },
      })

      await convex.mutation(convexFns.completeFulfillmentJob, {
        jobId: job.jobId,
        orderId: job.orderId,
        supplierOrderRef: result.supplierOrderRef,
        rawPayload: result.rawPayload ? JSON.stringify(result.rawPayload) : undefined,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      await convex.mutation(convexFns.failFulfillmentJob, {
        jobId: job.jobId,
        errorMessage: message,
      })
    }
  }

  await convex.mutation(convexFns.touchSyncStatus, {
    jobKey: "supplier-fulfillment-worker",
    success: true,
  })

  return { processed }
}

export async function syncSupplierTracking(limit = 20) {
  const convex = convexClient()
  const pending = await convex.query(convexFns.listTrackableFulfillments, {})
  const toProcess = pending.slice(0, Math.max(1, Math.min(limit, 50)))

  let updated = 0
  let shipped = 0

  for (const row of toProcess) {
    try {
      const tracking = await getTrackingStatus(row.supplierOrderRef)
      const res = await convex.mutation(convexFns.applyTrackingUpdate, {
        fulfillmentId: row._id,
        orderId: row.orderId,
        status: tracking.status,
        supplierTrackingNumber: tracking.trackingNumber,
        supplierCarrier: tracking.carrier,
        rawPayload: tracking.rawPayload ? JSON.stringify(tracking.rawPayload) : undefined,
      })
      updated += 1

      if (res.becameShipped) {
        const order = await convex.query(convexFns.getOrderForShipmentEmail, {
          orderId: row.orderId,
        })
        if (order) {
          await sendShipmentEmail({
            to: order.customerEmail,
            orderNumber: order.orderNumber,
            trackingNumber: tracking.trackingNumber,
            carrier: tracking.carrier,
            shippingAddress: order.shippingAddress,
          })
          shipped += 1
        }
      }
    } catch (error) {
      await convex.mutation(convexFns.touchSyncStatus, {
        jobKey: "supplier-tracking-sync",
        success: false,
        errorMessage: error instanceof Error ? error.message : String(error),
      })
    }
  }

  await convex.mutation(convexFns.touchSyncStatus, {
    jobKey: "supplier-tracking-sync",
    success: true,
  })
  return { updated, shipped }
}
