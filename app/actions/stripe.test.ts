import { beforeEach, describe, expect, it, vi } from "vitest"

const createSessionMock = vi.fn()
const getMappingsForCheckoutMock = vi.fn()

vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({
    checkout: {
      sessions: {
        create: createSessionMock,
      },
    },
  }),
}))

vi.mock("@/lib/convex", () => ({
  convexFns: {
    getMappingsForCheckout: { _name: "getMappingsForCheckout" },
  },
  isConvexConfigured: () => true,
  convexClient: () => ({
    query: getMappingsForCheckoutMock,
  }),
}))

describe("startCheckoutSession", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getMappingsForCheckoutMock.mockResolvedValue([
      {
        localProductId: "shadowthorn-gothic-dice",
        source: "cj",
        sourceUrl: "https://supplier.example/1",
        supplierSku: "sku-1",
        stockQty: 10,
        stockStatus: "in_stock",
        isActive: true,
      },
      {
        localProductId: "eye-of-sauron-resin-dice",
        source: "cj",
        sourceUrl: "https://supplier.example/2",
        supplierSku: "sku-2",
        stockQty: 8,
        stockStatus: "in_stock",
        isActive: true,
      },
    ])
  })

  it("throws when cart is empty", async () => {
    const { startCheckoutSession } = await import("./stripe")
    await expect(startCheckoutSession([], "https://example.com")).rejects.toThrow("Cart is empty")
  })

  it("throws when product id is invalid", async () => {
    const { startCheckoutSession } = await import("./stripe")

    await expect(
      startCheckoutSession([{ productId: "not-a-real-product", quantity: 1 }], "https://example.com")
    ).rejects.toThrow('Product "not-a-real-product" is not approved for supplier fulfillment yet.')
  })

  it("creates hosted checkout session and returns session id", async () => {
    createSessionMock.mockResolvedValue({ id: "cs_test_123" })
    const { startCheckoutSession } = await import("./stripe")

    const result = await startCheckoutSession([
      { productId: "shadowthorn-gothic-dice", quantity: 2 },
      { productId: "eye-of-sauron-resin-dice", quantity: 1 },
    ], "https://example.com")

    expect(result).toBe("cs_test_123")
    expect(createSessionMock).toHaveBeenCalledTimes(1)

    expect(createSessionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "payment",
        allow_promotion_codes: true,
        metadata: {
          cart: JSON.stringify([
            { productId: "shadowthorn-gothic-dice", quantity: 2 },
            { productId: "eye-of-sauron-resin-dice", quantity: 1 },
          ]),
          d20DiscountPercent: "0",
          source: "arcane-dice-web",
        },
        success_url: "https://example.com/checkout?status=success",
        cancel_url: "https://example.com/checkout?status=cancelled",
        shipping_address_collection: {
          allowed_countries: ["US", "CA", "GB", "AU", "DE", "FR", "JP"],
        },
        line_items: [
          expect.objectContaining({
            quantity: 2,
            price_data: expect.objectContaining({
              currency: "usd",
              unit_amount: 4999,
              product_data: expect.objectContaining({
                name: "Gothic Dice Set",
              }),
            }),
          }),
          expect.objectContaining({
            quantity: 1,
            price_data: expect.objectContaining({
              currency: "usd",
              unit_amount: 4999,
              product_data: expect.objectContaining({
                name: "Eye of Sauron Resin Dice Set",
              }),
            }),
          }),
        ],
      })
    )
  })

  it("throws when origin is invalid", async () => {
    const { startCheckoutSession } = await import("./stripe")

    await expect(
      startCheckoutSession([{ productId: "shadowthorn-gothic-dice", quantity: 1 }], "javascript:alert(1)")
    ).rejects.toThrow("Invalid checkout origin")
  })
})
