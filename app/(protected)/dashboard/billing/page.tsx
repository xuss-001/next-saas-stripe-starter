import { redirect } from "next/navigation";

import { pricingData } from "@/config/subscriptions";
import { getCurrentUser } from "@/lib/session";
import { getUserSubscriptionPlan } from "@/lib/subscription";
import { constructMetadata } from "@/lib/utils";
import { UserSubscriptionPlan } from "types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { DashboardHeader } from "@/components/dashboard/header";
import { BillingInfo } from "@/components/pricing/billing-info";
import { Icons } from "@/components/shared/icons";

export const metadata = constructMetadata({
  title: "Billing – SaaS Starter",
  description: "Manage billing and your subscription plan.",
});

let cachedFallbackPlan: UserSubscriptionPlan | null = null;

function getFallbackPlan(): UserSubscriptionPlan {
  if (!cachedFallbackPlan) {
    const basePlan = pricingData[0];
    cachedFallbackPlan = {
      ...basePlan,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      stripePriceId: null,
      stripeCurrentPeriodEnd: 0,
      isPaid: false,
      interval: null,
      isCanceled: false,
    };
  }
  return cachedFallbackPlan;
}

export default async function BillingPage() {
  const user = await getCurrentUser();

  if (!user?.id) redirect("/login");

  let userSubscriptionPlan: UserSubscriptionPlan;
  try {
    userSubscriptionPlan = await getUserSubscriptionPlan(user.id);
  } catch {
    userSubscriptionPlan = getFallbackPlan();
  }

  return (
    <>
      <DashboardHeader
        heading="Billing"
        text="Manage billing and your subscription plan."
      />
      <div className="grid gap-8">
        <Alert className="!pl-14">
          <Icons.warning />
          <AlertTitle>This is a demo app.</AlertTitle>
          <AlertDescription className="text-balance">
            SaaS Starter app is a demo app using a Stripe test environment. You
            can find a list of test card numbers on the{" "}
            <a
              href="https://stripe.com/docs/testing#cards"
              target="_blank"
              rel="noreferrer"
              className="font-medium underline underline-offset-8"
            >
              Stripe docs
            </a>
            .
          </AlertDescription>
        </Alert>
        <BillingInfo userSubscriptionPlan={userSubscriptionPlan} />
      </div>
    </>
  );
}
