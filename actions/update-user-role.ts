"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";

import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/rbac";
import { userRoleSchema } from "@/lib/validations/user";

export type FormData = {
  role: UserRole;
};

export async function updateUserRole(userId: string, data: FormData) {
  try {
    const session = await auth();

    if (!session?.user) {
      throw new Error("Unauthorized");
    }

    if (!isAdmin(session.user.role)) {
      throw new Error("Only admins can change user roles");
    }

    const { role } = userRoleSchema.parse(data);

    if (
      isAdmin(session.user.role) &&
      role !== UserRole.ADMIN &&
      session.user.id === userId
    ) {
      throw new Error("Admins cannot demote themselves");
    }

    await prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        role: role,
      },
    });

    revalidatePath("/", "layout");
    return { status: "success" };
  } catch (error) {
    return { status: "error", message: (error as Error).message };
  }
}
