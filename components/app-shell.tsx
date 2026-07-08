"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  BarChart3,
  Bell,
  BotMessageSquare,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  FileArchive,
  Gauge,
  Mail,
  MessageSquareText,
  Moon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
  UsersRound,
  Zap,
} from "lucide-react";
import { NAV_ITEMS, ROLES } from "@/lib/shared";
import { useRole } from "@/components/role-context";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const NAV_ICONS: Record<string, React.ElementType> = {
  "/": Gauge,
  "/tickets": MessageSquareText,
  "/compliance": ShieldCheck,
  "/operations": BriefcaseBusiness,
  "/config/inboxes": Mail,
  "/config/classifications": SlidersHorizontal,
  "/config/actions": Zap,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { role, user, setRole } = useRole();
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <div className="flex h-svh w-full flex-col bg-background text-foreground overflow-hidden">
      <div className="flex flex-1 overflow-hidden bg-white/72">
        <aside className="hidden w-[248px] shrink-0 border-r border-sidebar-border bg-sidebar px-5 py-6 lg:flex lg:flex-col">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-blue-600 text-white shadow-md transition-transform group-hover:scale-105">
              <BotMessageSquare className="size-5 text-white" />
            </span>
            <div>
              <div className="text-[17px] font-bold leading-tight tracking-tight text-foreground">MailPulse AI</div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400">Email Intelligence</div>
            </div>
          </Link>

          <nav className="mt-10 flex flex-col gap-1">
            <div className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Menu
            </div>
            {items.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = NAV_ICONS[item.href] ?? BarChart3;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex h-11 items-center gap-3 rounded-[12px] px-3 text-[14px] font-medium transition-all",
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-sidebar-accent/65 hover:text-foreground"
                  )}
                >
                  {active && (
                    <span className="absolute -left-5 h-8 w-1.5 rounded-r-full bg-primary" />
                  )}
                  <Icon
                    className={cn(
                      "size-4 transition-transform group-hover:scale-110",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto space-y-5">
            <div className="flex items-center gap-3 rounded-[16px] bg-white p-3 shadow-sm">
              <div className="grid size-10 place-items-center rounded-full bg-[#f2d7cf] text-[18px]">
                {user.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold">{user.name}</div>
                <div className="text-[11px] text-muted-foreground">{role}</div>
              </div>
              <ChevronDown className="size-4 text-muted-foreground" />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col bg-[#f7f8f6]">
          <header className="sticky top-0 z-30 border-b border-border/70 bg-[#f7f8f6]/88 backdrop-blur-xl">
            <div className="flex min-h-[78px] flex-col gap-3 px-4 py-4 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center gap-3 lg:hidden">
                <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
                  <span className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white">
                    <BotMessageSquare className="size-4 text-white" />
                  </span>
                  MailPulse AI
                </Link>
              </div>

              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (search.trim()) router.push(`/?q=${encodeURIComponent(search.trim())}`);
                  else router.push("/");
                }}
                className="flex h-11 w-full max-w-[360px] items-center gap-3 rounded-full bg-white px-4 text-[13px] text-muted-foreground shadow-sm focus-within:ring-2 focus-within:ring-primary/20"
              >
                <Search className="size-4" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
                  placeholder="Search accounts, files, or responses"
                />
                <button type="submit" className="rounded-md bg-muted px-2 py-1 text-[11px] text-foreground hover:bg-muted/80">
                  Enter
                </button>
              </form>

              <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 [-ms-overflow-style:none] [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
              {items.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "shrink-0 rounded-full px-4 py-2 text-[13px] leading-none transition-colors",
                      active
                        ? "border border-border bg-white font-semibold text-foreground"
                        : "text-muted-foreground hover:bg-white/70 hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              </nav>

              <div className="flex items-center justify-between gap-3 xl:justify-end">
                <button className="grid size-10 place-items-center rounded-full bg-white text-foreground shadow-sm transition-transform hover:-translate-y-0.5">
                  <Mail className="size-4" />
                </button>
                <button className="relative grid size-10 place-items-center rounded-full bg-white text-foreground shadow-sm transition-transform hover:-translate-y-0.5">
                  <Bell className="size-4" />
                  <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-[#d66363]" />
                </button>
                <ThemeToggle />
                <div className="relative flex items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-4 shadow-sm cursor-pointer hover:bg-gray-50">
                  <div className="grid size-9 place-items-center rounded-full bg-[#f2d7cf] text-[15px]">
                    {user.name.charAt(0)}
                  </div>
                  <div className="hidden min-w-0 flex-1 sm:block">
                    <div className="truncate text-[13px] font-semibold">{user.name}</div>
                    <div className="text-[11px] text-muted-foreground">{role}</div>
                  </div>
                  <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as (typeof ROLES)[number])}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="Role"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 overflow-y-auto">
            <div className="animate-dashboard-in mx-auto w-full max-w-[1400px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="grid size-10 place-items-center rounded-full bg-white text-foreground shadow-sm transition-transform hover:-translate-y-0.5"
      aria-label="Toggle theme"
    >
      <Moon className="size-4" />
    </button>
  );
}
