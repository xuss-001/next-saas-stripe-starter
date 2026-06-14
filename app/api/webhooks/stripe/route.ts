import { headers } from "next/headers";
import Stripe from "stripe";

import { env } from "@/env.mjs";
import { logError } from "@/lib/logger";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const body = await req.text();
  const signature = headers().get("Stripe-Signature") as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    return new Response(`Webhook Error: ${error.message}`, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;

      const userId = session?.metadata?.userId;
      if (!userId) {
        logError("Missing userId in metadata", "stripe-webhook");
        return new Response("Webhook Error: Missing userId in metadata", {
          status: 400,
        });
      }

      const subscriptionId = session.subscription as string | null;
      if (!subscriptionId) {
        logError("Missing subscription ID in checkout session", "stripe-webhook");
        return new Response("Webhook Error: Missing subscription ID", {
          status: 400,
        });
      }

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);

      await prisma.user.update({
        where: { id: userId },
        data: {
          stripeSubscriptionId: subscription.id,
          stripeCustomerId: subscription.customer as string,
          stripePriceId: subscription.items.data[0].price.id,
          stripeCurrentPeriodEnd: new Date(
            subscription.current_period_end * 1000,
          ),
        },
      });
    }

    if (event.type === "invoice.payment_succeeded") {
      const invoice = event.data.object as Stripe.Invoice;

      if (invoice.billing_reason !== "subscription_create") {
        const subscriptionId = invoice.subscription as string | null;
        if (!subscriptionId) {
          logError("Missing subscription ID in invoice", "stripe-webhook");
          return new Response("Webhook Error: Missing subscription ID", {
            status: 400,
          });
        }

        const subscription = await stripe.subscriptions.retrieve(
          subscriptionId,
        );

        await prisma.user.update({
          where: { stripeSubscriptionId: subscription.id },
          data: {
            stripePriceId: subscription.items.data[0].price.id,
            stripeCurrentPeriodEnd: new Date(
              subscription.current_period_end * 1000,
            ),
          },
        });
      }
    }
  } catch (error) {
    logError(
      error instanceof Error ? error.message : "Unknown error",
      "stripe-webhook",
    );
    return new Response(
      `Webhook Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      { status: 500 },
    );
  }

  return new Response(null, { status: 200 });
}
