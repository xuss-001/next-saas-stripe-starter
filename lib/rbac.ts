import { UserRole } from "@prisma/client";

import { NavItem, SidebarNavItem } from "types";

export function hasPermission(
  userRole: UserRole | undefined | null,
  authorizeOnly: UserRole | UserRole[] | undefined,
): boolean {
  if (!authorizeOnly) return true;
  if (!userRole) return false;
  if (Array.isArray(authorizeOnly)) {
    return authorizeOnly.includes(userRole);
  }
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
  return links
    .filter((section) => hasPermission(userRole, section.authorizeOnly))
    .map((section) => ({
      ...section,
      items: filterNavItemsByRole(section.items, userRole),
    }))
    .filter((section) => section.items.length > 0);
}

export function isAdmin(userRole: UserRole | undefined | null): boolean {
  return userRole === UserRole.ADMIN;
}
