// src/layouts/DashboardLayout.jsx
import { useState, useEffect, useCallback } from "react";
import { Link, NavLink, useNavigate, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import {
  LayoutDashboard, MessageSquare, Users, Bot, Shield,
  Settings, LogOut, Sun, Moon, Menu, X,
  Bell, Zap, Send, Wallet, Gift, UsersRound, BookOpen,
  Megaphone, Target, KanbanSquare, CalendarDays, BarChart3, CheckCheck, Package,
} from "lucide-react";
import { useAuthStore, useUIStore, useInboxStore } from "../store/index.js";
import { Avatar } from "../components/ui/index.jsx";
import { inboxAPI, notificationAPI } from "../services/api.js";

const NAV_ITEMS = [
  { to: "/dashboard",            icon: LayoutDashboard, labelKey: "dashboard" },
  { to: "/dashboard/publish",    icon: Send,            labelKey: "publish" },
  { to: "/dashboard/calendar",   icon: CalendarDays,    labelKey: "calendar", label: "التقويم" },
  { to: "/dashboard/inbox",      icon: MessageSquare,   labelKey: "inbox",    badge: true },
  { to: "/dashboard/crm",        icon: Users,           labelKey: "crm" },
  { to: "/dashboard/pipeline",   icon: KanbanSquare,    labelKey: "pipeline" },
  { to: "/dashboard/campaigns",  icon: Megaphone,       labelKey: "campaigns" },
  { to: "/dashboard/ads",        icon: Target,          labelKey: "ads" },
  { to: "/dashboard/reports",    icon: BarChart3,       labelKey: "reports", label: "التقارير" },
  { to: "/dashboard/automation", icon: Bot,             labelKey: "automation" },
  { to: "/dashboard/products",   icon: Package,         labelKey: "products", label: "المنتجات" },
  { to: "/dashboard/knowledge",  icon: BookOpen,        labelKey: "knowledge" },
  { to: "/dashboard/otp",        icon: Shield,          labelKey: "otp" },
  { to: "/dashboard/billing",    icon: Wallet,          labelKey: "billing" },
  { to: "/dashboard/referrals",  icon: Gift,            labelKey: "referrals" },
  { to: "/dashboard/team",       icon: UsersRound,      labelKey: "team",     ownerOnly: true },
  { to: "/dashboard/settings",   icon: Settings,        labelKey: "settings" },
];

export default function DashboardLayout() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { theme, lang, toggleTheme, toggleLang, sidebarOpen, toggleSidebar } = useUIStore();
  const { unreadCount, setConversations } = useInboxStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationCount, setNotificationCount] = useState(0);

  // Sync theme on mount
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    i18n.changeLanguage(lang);
  }, [theme, lang, i18n]);

  const loadLiveState = useCallback(async () => {
    const [notificationResult, inboxResult] = await Promise.allSettled([
      notificationAPI.list({ limit: 8 }),
      inboxAPI.list({ limit: 30 }),
    ]);

    if (notificationResult.status === "fulfilled") {
      setNotifications(notificationResult.value.data.items || []);
      setNotificationCount(notificationResult.value.data.unread || 0);
    }
    if (inboxResult.status === "fulfilled") {
      setConversations(inboxResult.value.data.data || []);
    }
  }, [setConversations]);

  useEffect(() => {
    if (!user) return undefined;
    loadLiveState();
    const timer = window.setInterval(loadLiveState, 30000);
    return () => window.clearInterval(timer);
  }, [loadLiveState, user]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const markAllNotifications = async () => {
    await notificationAPI.readAll();
    setNotifications((items) => items.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
    setNotificationCount(0);
  };

  const isRTL = lang === "ar";
  const isAdmin = ["admin", "sub_admin"].includes(user?.role);

  return (
    <div className="min-h-screen flex bg-dark-50 dark:bg-dark-950">
      {/* ── Mobile overlay ───────────────────────────────────────────── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Sidebar ──────────────────────────────────────────────────── */}
      <aside
        className={clsx(
          "sidebar",
          isRTL ? "right-0 border-s-0 border-e" : "left-0",
          // Mobile: slide in/out
          "lg:translate-x-0",
          mobileOpen
            ? "translate-x-0"
            : isRTL ? "translate-x-full lg:translate-x-0" : "-translate-x-full lg:translate-x-0",
          // Desktop: collapsed
          !sidebarOpen && "lg:w-[68px]"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-dark-100 dark:border-dark-800">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shrink-0">
            <Zap size={18} className="text-white" />
          </div>
          {sidebarOpen && (
            <div className="animate-fade-in">
              <p className="font-bold text-lg leading-none text-gradient">TAM</p>
              <p className="text-xs text-dark-400 mt-0.5">AI Social CRM</p>
            </div>
          )}
          {/* Mobile close */}
          <button onClick={() => setMobileOpen(false)} className="lg:hidden ms-auto btn-ghost p-1.5">
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto no-scrollbar">
          {NAV_ITEMS.filter(({ ownerOnly }) => !ownerOnly || user?.role !== "team_member").map(({ to, icon: Icon, labelKey, label, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/dashboard"}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                clsx("nav-item", isActive && "active", !sidebarOpen && "justify-center")
              }
            >
              <div className="relative shrink-0">
                <Icon size={18} />
                {badge && unreadCount > 0 && (
                  <span className="absolute -top-1.5 -end-1.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </div>
              {sidebarOpen && <span className="animate-fade-in">{label || t(labelKey)}</span>}
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                clsx("nav-item border-t border-dark-100 dark:border-dark-800 mt-2 pt-2", isActive && "active", !sidebarOpen && "justify-center")
              }
            >
              <Shield size={18} />
              {sidebarOpen && <span className="animate-fade-in">{t("admin")}</span>}
            </NavLink>
          )}
        </nav>

        {/* User section */}
        <div className="p-3 border-t border-dark-100 dark:border-dark-800">
          <div className={clsx("flex items-center gap-3 px-2 py-2 rounded-xl", sidebarOpen && "hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors")}>
            <Avatar name={user?.name || user?.username || "User"} size={34} />
            {sidebarOpen && (
              <div className="flex-1 min-w-0 animate-fade-in">
                <p className="text-sm font-medium truncate">{user?.name || user?.username}</p>
                <p className="text-xs text-dark-400 truncate">{user?.email}</p>
              </div>
            )}
            {sidebarOpen && (
              <button onClick={handleLogout} className="btn-ghost p-1.5 text-dark-400 hover:text-red-500">
                <LogOut size={16} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* ── Main area ────────────────────────────────────────────────── */}
      <div
        className={clsx(
          "flex-1 flex flex-col min-w-0 transition-all duration-300",
          "lg:ms-[260px]",
          !sidebarOpen && "lg:ms-[68px]"
        )}
      >
        {/* Header */}
        <header className="sticky top-0 z-10 glass border-b border-dark-200 dark:border-dark-800 h-16 flex items-center px-4 gap-3">
          {/* Mobile menu toggle */}
          <button onClick={() => setMobileOpen(true)} className="lg:hidden btn-ghost p-2">
            <Menu size={20} />
          </button>

          {/* Desktop sidebar toggle */}
          <button
            onClick={toggleSidebar}
            className="hidden lg:flex btn-ghost p-2 text-dark-400"
          >
            <Menu size={18} />
          </button>

          <div className="flex-1" />

          {/* Header actions */}
          <button onClick={toggleLang} className="btn-ghost p-2 text-dark-500 text-xs font-bold">
            {lang === "ar" ? "EN" : "عربي"}
          </button>
          <button onClick={toggleTheme} className="btn-ghost p-2 text-dark-500">
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="relative">
          <button onClick={() => setNotificationOpen((open) => !open)} className="btn-ghost p-2 text-dark-500 relative">
            <Bell size={18} />
            {notificationCount > 0 && (
              <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white rounded-full text-[10px] flex items-center justify-center">
                {notificationCount > 9 ? "9+" : notificationCount}
              </span>
            )}
          </button>
          {notificationOpen && (
            <div className="absolute end-0 mt-2 w-[min(360px,calc(100vw-2rem))] card p-0 overflow-hidden z-30 shadow-xl">
              <div className="flex items-center justify-between p-3 border-b border-dark-100 dark:border-dark-800">
                <p className="font-semibold">الإشعارات</p>
                <button onClick={markAllNotifications} className="btn-ghost btn-sm gap-1 text-xs">
                  <CheckCheck size={14} />
                  قراءة الكل
                </button>
              </div>
              <div className="max-h-[360px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-sm text-dark-400 text-center py-8">لا توجد إشعارات</p>
                ) : notifications.map((item) => (
                  <Link
                    key={item._id}
                    to={item.link || "/dashboard"}
                    onClick={async () => {
                      setNotificationOpen(false);
                      if (!item.readAt) {
                        await notificationAPI.read(item._id).catch(() => {});
                        setNotificationCount((count) => Math.max(0, count - 1));
                      }
                    }}
                    className="block p-3 border-b border-dark-100 dark:border-dark-800 hover:bg-dark-50 dark:hover:bg-dark-800"
                  >
                    <div className="flex gap-2">
                      {!item.readAt && <span className="mt-1.5 w-2 h-2 rounded-full bg-primary-500 shrink-0" />}
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{item.title}</p>
                        {item.body && <p className="text-xs text-dark-500 mt-1 leading-5">{item.body}</p>}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
          </div>
          <Avatar name={user?.name || user?.username || "User"} size={32} className="cursor-pointer" />
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
