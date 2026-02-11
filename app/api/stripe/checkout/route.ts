import { NextRequest, NextResponse } from "next/server"
import Stripe from "stripe"
import { getOrigin } from "@/lib/origin"

export const dynamic = "force-dynamic"

type Product = "daypass"

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("STRIPE_SECRET_KEY fehlt")
  return new Stripe(key, { apiVersion: "2024-06-20" })
}

export async function POST(req: NextRequest) {
  try {
    const stripe = getStripe()
    const body = await req.json().catch(() => ({}))
    const product: Product = "daypass"
    const email: string | undefined =
      typeof body?.email === "string" ? body.email : undefined

    const price = process.env.STRIPE_PRICE_DAYPASS
    if (!price) {
      return NextResponse.json(
        { error: "STRIPE_PRICE_DAYPASS fehlt in der Umgebung." },
        { status: 500 }
      )
    }

    const origin = getOrigin(req)
    const success_url = `${origin}/success?session_id={CHECKOUT_SESSION_ID}`
    const cancel_url = `${origin}/pricing?canceled=1`

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      allow_promotion_codes: true,
      line_items: [{ price, quantity: 1 }],
      success_url,
      cancel_url,
      customer_email: email,
      metadata: {
        product,
        ...(email ? { email } : {})
      }
    })

    return NextResponse.json({ url: session.url })
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Checkout failed" },
      { status: 500 }
    )
  }
}
