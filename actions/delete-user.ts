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

    let dbUser;
    try {
      dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: {
          stripeCustomerId: true,
        },
      });
    } catch (dbError) {
      console.error("[Database] Failed to fetch user:", dbError);
      throw new Error("Failed to fetch user data");
    }

    if (!dbUser) {
      throw new Error("User not found");
    }

    if (dbUser.stripeCustomerId) {
      try {
        await stripe.customers.del(dbUser.stripeCustomerId);
      } catch (stripeError) {
        console.error(
          `[Stripe] Failed to delete customer ${dbUser.stripeCustomerId}:`,
          stripeError
        );
        throw new Error("Failed to cancel Stripe subscription");
      }
    }

    try {
      await prisma.user.delete({
        where: { id: user.id },
      });
    } catch (dbError) {
      console.error("[Database] Failed to delete user:", dbError);
      throw new Error("Failed to delete user account");
    }

    return { status: "success" as const };
  } catch (error) {
    return {
      status: "error" as const,
      message: error instanceof Error ? error.message : "Failed to delete account",
    };
  }
}
