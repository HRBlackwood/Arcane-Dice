import 'server-only'

import Stripe from 'stripe'

let stripeClient: Stripe | null = null

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    throw new Error('Missing environment variable: STRIPE_SECRET_KEY. Add it to your .env.local file.')
  }

  if (!stripeClient) {
    stripeClient = new Stripe(key)
  }
  return stripeClient
}
