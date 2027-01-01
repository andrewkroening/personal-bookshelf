"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";

function toAdminPath(path) {
  if (!path || path === "/") return "/admin";
  return path.startsWith("/admin") ? path : `/admin${path}`;
}

export function Link({ to, href, children, className }) {
  return (
    <NextLink href={toAdminPath(to || href)} className={className}>
      {children}
    </NextLink>
  );
}

export function useNavigate() {
  const router = useRouter();
  return (path) => router.push(toAdminPath(path));
}

export function useLocation() {
  const pathname = usePathname() || "/admin";
  const stripped = pathname.replace(/^\/admin/, "") || "/";
  return { pathname: stripped };
}
