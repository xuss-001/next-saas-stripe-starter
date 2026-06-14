import { redirect } from "next/navigation";

import { isAdmin } from "@/lib/rbac";
import { getCurrentUser } from "@/lib/session";

interface ProtectedLayoutProps {
  children: React.ReactNode;
}

export default async function Dashboard({ children }: ProtectedLayoutProps) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.role)) redirect("/login");

  return <>{children}</>;
}
