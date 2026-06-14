import { UserRole } from "@prisma/client";

import { NavItem, SidebarNavItem } from "types";

export function hasPermission(
  userRole: UserRole | undefined | null,
  authorizeOnly: UserRole | undefined,
): boolean {
  if (!authorizeOnly) return true;
  if (!userRole) return false;
  return userRole === authorizeOnly;
}

export function filterNavItemsByRole<T extends NavItem>(
  items: T[],
  userRole: UserRole | undefined | null,
): T[] {
  return items.filter((item) => hasPermission(userRole, item.authorizeOnly));
}

export function filterSidebarLinksByRole(
  links: SidebarNavItem[],
  userRole: UserRole | undefined | null,
): SidebarNavItem[] {
  return links.map((section) => ({
    ...section,
    items: filterNavItemsByRole(section.items, userRole),
  }));
}

export function isAdmin(userRole: UserRole | undefined | null): boolean {
  return userRole === UserRole.ADMIN;
}

export function isUser(userRole: UserRole | undefined | null): boolean {
  return userRole === UserRole.USER;
}
