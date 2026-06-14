"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe";

export async function deleteUser() {
  try {
    const session = await auth();
    const user = session?.user;

    if (!user || !user.id) {
      throw new Error("Unauthorized");
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        stripeCustomerId: true,
        stripeSubscriptionId: true,
      },
    });

    if (!dbUser) {
      throw new Error("User not found");
    }

    if (dbUser.stripeSubscriptionId) {
      try {
        await stripe.subscriptions.cancel(dbUser.stripeSubscriptionId);
      } catch (stripeError) {
        console.error(
          `Failed to cancel Stripe subscription ${dbUser.stripeSubscriptionId}:`,
          stripeError
        );
      }
    }

    if (dbUser.stripeCustomerId) {
      try {
        await stripe.customers.del(dbUser.stripeCustomerId);
      } catch (stripeError) {
        console.error(
          `Failed to delete Stripe customer ${dbUser.stripeCustomerId}:`,
          stripeError
        );
      }
    }

    await prisma.user.delete({
      where: { id: user.id },
    });

    return { status: "success" as const };
  } catch (error) {
    console.error("Failed to delete user:", error);
    return { status: "error" as const, message: "Failed to delete account" };
  }
}
