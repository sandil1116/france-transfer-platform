
"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "./staff-navigation.module.css";

type Props = {
  children: ReactNode;
};

export default function AdminTemplate({
  children,
}: Props) {
  const pathname = usePathname();

  // Keep the login page clean.
  // Navigation only appears inside the
  // staff management area.
  const isLoginPage =
    pathname === "/admin/login" ||
    pathname?.startsWith("/admin/login/");

  if (isLoginPage) {
    return <>{children}</>;
  }

  const isReservations =
    pathname === "/admin";

  const isPricing =
    pathname === "/admin/pricing" ||
    pathname?.startsWith("/admin/pricing/");

  return (
    <>
      <nav
        className={styles.navigation}
        aria-label="Staff portal navigation"
      >
        <div className={styles.inner}>
          <div className={styles.brand}>
            <span className={styles.brandIcon}>
              VT
            </span>

            <div className={styles.brandText}>
              <strong>VsTransfer</strong>
              <span>Staff Workspace</span>
            </div>
          </div>

          <div className={styles.links}>
            <Link
              href="/admin"
              className={
                isReservations
                  ? styles.activeLink
                  : styles.link
              }
              aria-current={
                isReservations
                  ? "page"
                  : undefined
              }
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect
                  x="3"
                  y="5"
                  width="18"
                  height="16"
                  rx="2"
                />
                <path d="M16 3v4M8 3v4M3 10h18" />
                <path d="m9 16 2 2 4-4" />
              </svg>

              <span>Reservations</span>
            </Link>

            <Link
              href="/admin/pricing"
              className={
                isPricing
                  ? styles.activeLink
                  : styles.link
              }
              aria-current={
                isPricing
                  ? "page"
                  : undefined
              }
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6a7 7 0 1 0 0 12" />
                <path d="M4 10h11M4 14h11" />
              </svg>

              <span>Pricing & Locations</span>
            </Link>
          </div>
        </div>
      </nav>

      {children}
    </>
  );
}
