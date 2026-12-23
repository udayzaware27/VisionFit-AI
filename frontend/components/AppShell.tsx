"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Bell,
  ChartNoAxesColumnIncreasing,
  Clock3,
  Dumbbell,
  HelpCircle,
  Home,
  LogOut,
  Settings,
  UserRound,
} from "lucide-react";
import { useVisionFitStore } from "@/lib/visionfit-store";

export type NavKey =
  | "dashboard"
  | "workout"
  | "progress"
  | "history"
  | "profile"
  | "settings"
  | "help";

interface AppShellProps {
  activeNav: NavKey;
  title: ReactNode;
  subtitle?: string;
  titleIcon?: ReactNode;
  backHref?: string;
  backLabel?: string;
  underlineTitle?: boolean;
  oneScreenDesktop?: boolean;
  pageClassName?: string;
  children: ReactNode;
}

const NAV_ITEMS: {
  key: NavKey;
  label: string;
  href: string;
  icon: typeof Home;
}[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", icon: Home },
  {
    key: "workout",
    label: "Workout",
    href: "/exercise-selection",
    icon: Dumbbell,
  },
  {
    key: "progress",
    label: "Progress",
    href: "/progress",
    icon: ChartNoAxesColumnIncreasing,
  },
  { key: "history", label: "History", href: "/history", icon: Clock3 },
  { key: "profile", label: "Profile", href: "/profile", icon: UserRound },
  { key: "settings", label: "Settings", href: "/settings", icon: Settings },
  {
    key: "help",
    label: "Help & Support",
    href: "/help",
    icon: HelpCircle,
  },
];

export function AppShell({
  activeNav,
  title,
  subtitle,
  titleIcon,
  backHref,
  backLabel = "Go back",
  underlineTitle = false,
  oneScreenDesktop = false,
  pageClassName = "",
  children,
}: AppShellProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const { state } = useVisionFitStore();

  return (
    <main
      className={`dashboard-page ${
        oneScreenDesktop ? "vf-one-screen" : "vf-fit-page"
      } vf-route-${activeNav} ${pageClassName}`.trim()}
    >
      <aside className="dashboard-sidebar">
        <Link href="/dashboard" className="dashboard-brand">
          <Image
            src="/assets/visionfit-logo.png"
            alt="VisionFit-AI"
            width={420}
            height={260}
            priority
            className="dashboard-logo"
          />
        </Link>

        <nav className="dashboard-navigation" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === activeNav;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`dashboard-nav-link ${isActive ? "active" : ""}`}
              >
                <Icon />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <Link href="/login" className="dashboard-logout">
          <LogOut />
          <span>Logout</span>
        </Link>
      </aside>

      <section className="dashboard-main vf-main">
        <header className="dashboard-header vf-header">
          <div className="vf-header-left">
            {backHref && (
              <Link
                href={backHref}
                className="vf-back-button"
                aria-label={backLabel}
                title={backLabel}
              >
                <ArrowLeft />
              </Link>
            )}

            <div className="dashboard-welcome vf-header-title-wrap">
              <div className="vf-title-row">
                {titleIcon && <span className="vf-title-icon">{titleIcon}</span>}
                <h1 className={underlineTitle ? "vf-title-underline" : undefined}>
                  {title}
                </h1>
              </div>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>

          <div className="dashboard-header-actions">
            <div className="notification-wrapper">
              <button
                type="button"
                className="notification-button"
                aria-label="Notifications"
                onClick={() => setShowNotifications((prev) => !prev)}
              >
                <Bell />
              </button>

              {showNotifications && (
                <div className="notification-dropdown">
                  <strong>Notifications</strong>
                  <p>You&apos;re all caught up! Keep your streak going.</p>
                </div>
              )}
            </div>

            <Link
              href="/profile"
              className="dashboard-avatar"
              aria-label="Open profile"
              title={state.profile.fullName}
            >
              {state.profile.avatarUrl ? (
                <Image
                  src={state.profile.avatarUrl}
                  alt={state.profile.fullName}
                  width={44}
                  height={44}
                  unoptimized
                />
              ) : (
                <UserRound />
              )}
            </Link>
          </div>
        </header>

        {children}
      </section>
    </main>
  );
}
