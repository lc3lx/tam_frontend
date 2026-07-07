// src/store/index.js
import { create } from "zustand";
import { persist } from "zustand/middleware";

// Lazy socket import to avoid circular dependency issues
let _connectSocket = null;
let _disconnectSocket = null;

async function loadSocket() {
  if (!_connectSocket) {
    try {
      const mod = await import("../services/socket.js");
      _connectSocket = mod.connectSocket;
      _disconnectSocket = mod.disconnectSocket;
    } catch (e) {
      console.warn("[Store] Socket module not available:", e.message);
    }
  }
}

// ── Auth Store ───────────────────────────────────────────────────────
export const useAuthStore = create(
  persist(
    (set) => ({
      user:  null,
      token: null,
      isAuthenticated: false,
      hasHydrated: false,
      setHasHydrated: (value) => {
        set({ hasHydrated: value });
        // Auto-connect socket after hydration (async, non-blocking, can never fail)
        try {
          if (value) {
            const state = useAuthStore.getState();
            if (state.token) {
              loadSocket().then(() => _connectSocket?.(state.token)).catch(() => {});
            }
          }
        } catch (_) { /* ignore socket errors */ }
      },
      setAuth: (user, token) => {
        localStorage.setItem("tam_token", token);
        set({ user, token, isAuthenticated: true });
        loadSocket().then(() => _connectSocket?.(token));
      },
      logout: () => {
        _disconnectSocket?.();
        localStorage.removeItem("tam_token");
        localStorage.removeItem("tam_user");
        localStorage.removeItem("tam_auth");
        set({ user: null, token: null, isAuthenticated: false });
      },
      updateUser: (data) => set((s) => ({ user: { ...s.user, ...data } })),
    }),
    {
      name: "tam_auth",
      partialize: (s) => ({ user: s.user, token: s.token, isAuthenticated: s.isAuthenticated }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

// ── UI Store ─────────────────────────────────────────────────────────
export const useUIStore = create(
  persist(
    (set) => ({
      theme:     "light",     // "light" | "dark"
      lang:      "ar",        // "ar" | "en"
      sidebarOpen: true,
      toggleTheme: () => set((s) => {
        const next = s.theme === "light" ? "dark" : "light";
        document.documentElement.classList.toggle("dark", next === "dark");
        return { theme: next };
      }),
      toggleLang: () => set((s) => {
        const next = s.lang === "ar" ? "en" : "ar";
        document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
        localStorage.setItem("lang", next);
        return { lang: next };
      }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebar: (v) => set({ sidebarOpen: v }),
    }),
    { name: "tam_ui", partialize: (s) => ({ theme: s.theme, lang: s.lang }) }
  )
);

// ── Inbox Store ──────────────────────────────────────────────────────
export const useInboxStore = create((set, get) => ({
  conversations:    [],
  activeConvId:     null,
  messages:         [],
  filter:           { platform: "", status: "" },
  loading:          false,
  loadingMessages:  false,
  unreadCount:      0,

  setConversations: (list) => {
    const unread = list.filter((c) => c.unreadCount > 0).length;
    set({ conversations: list, unreadCount: unread });
  },
  setActiveConv: (id) => set({ activeConvId: id }),
  setMessages:   (msgs) => set({ messages: msgs }),
  setFilter:     (f) => set((s) => ({ filter: { ...s.filter, ...f } })),
  setLoading:    (v) => set({ loading: v }),
  setLoadingMsg: (v) => set({ loadingMessages: v }),
  addMessage:    (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  updateConvStatus: (id, status) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c._id === id ? { ...c, status } : c
      ),
    })),
}));

// ── CRM Store ────────────────────────────────────────────────────────
export const useCrmStore = create((set) => ({
  customers: [],
  total:     0,
  stats:     null,
  page:      1,
  loading:   false,
  filter:    { platform: "", status: "", search: "", tag: "" },

  setCustomers: (list, total) => set({ customers: list, total }),
  setStats:     (data)  => set({ stats: data }),
  setPage:      (p)     => set({ page: p }),
  setLoading:   (v)     => set({ loading: v }),
  setFilter:    (f)     => set((s) => ({ filter: { ...s.filter, ...f }, page: 1 })),
  updateCustomer: (id, data) =>
    set((s) => ({
      customers: s.customers.map((c) => (c._id === id ? { ...c, ...data } : c)),
    })),
}));
