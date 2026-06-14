import { pricingData } from "@/config/subscriptions";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { SubscriptionPlan, UserSubscriptionPlan } from "types";

export async function getUserSubscriptionPlan(
  userId: string,
): Promise<UserSubscriptionPlan> {
  if (!userId) {
    throw new Error("Missing parameters");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      stripeSubscriptionId: true,
      stripeCurrentPeriodEnd: true,
      stripeCustomerId: true,
      stripePriceId: true,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  const isPaid =
    !!user.stripePriceId &&
    !!user.stripeCurrentPeriodEnd &&
    user.stripeCurrentPeriodEnd.getTime() + 86_400_000 > Date.now();

  let plan: SubscriptionPlan = pricingData[0];
  let interval: UserSubscriptionPlan["interval"] = null;

  if (isPaid) {
    const matchedPlan =
      pricingData.find((p) => p.stripeIds.monthly === user.stripePriceId) ||
      pricingData.find((p) => p.stripeIds.yearly === user.stripePriceId);

    if (matchedPlan) {
      plan = matchedPlan;
      interval =
        matchedPlan.stripeIds.monthly === user.stripePriceId ? "month" : "year";
    }
  }

  let isCanceled = false;
  if (isPaid && user.stripeSubscriptionId) {
    const subscription = await stripe.subscriptions.retrieve(
      user.stripeSubscriptionId,
    );
    isCanceled = subscription.cancel_at_period_end;
  }

  return {
    title: plan.title,
    description: plan.description,
    benefits: plan.benefits,
    limitations: plan.limitations,
    prices: plan.prices,
    stripeIds: plan.stripeIds,
    stripeSubscriptionId: user.stripeSubscriptionId,
    stripeCustomerId: user.stripeCustomerId,
    stripePriceId: user.stripePriceId,
    stripeCurrentPeriodEnd: user.stripeCurrentPeriodEnd?.getTime() ?? 0,
    isPaid,
    interval,
    isCanceled,
  };
}
