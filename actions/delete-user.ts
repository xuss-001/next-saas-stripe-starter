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
      },
    });

    if (!dbUser) {
      throw new Error("User not found");
    }

    if (dbUser.stripeCustomerId) {
      await stripe.customers.del(dbUser.stripeCustomerId);
    }

    await prisma.user.delete({
      where: { id: user.id },
    });

    return { status: "success" as const };
  } catch (error) {
    console.error("Failed to delete user:", error);
    return {
      status: "error" as const,
      message: error instanceof Error ? error.message : "Failed to delete account",
    };
  }
}
