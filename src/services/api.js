import axios from "axios";
import { useAuthStore } from "../store/index.js";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("tam_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLoginRequest = err.config?.url === "/login";
    if (err.response?.status === 401 && !isLoginRequest) {
      useAuthStore.getState().logout();
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (data) => api.post("/login", data),
  register: (data) => api.post("/register", data),
  me: () => api.get("/user"),
};

export const inboxAPI = {
  list: (params) => api.get("/crm/conversations", { params }),
  get: (id) => api.get(`/crm/conversations/${id}`),
  reply: (id, data) => api.post(`/crm/conversations/${id}/reply`, data),
  suggest: (id, data = {}) => api.post(`/crm/conversations/${id}/suggest`, data),
  setStatus: (id, status) => api.patch(`/crm/conversations/${id}/status`, { status }),
  assign: (id, data) => api.post(`/crm/conversations/${id}/assign`, data),
  transfer: (id, data) => api.post(`/crm/conversations/${id}/transfer`, data),
  available: () => api.get("/crm/team/available"),
};

export const notificationAPI = {
  list: (params) => api.get("/notifications", { params }),
  read: (id) => api.patch(`/notifications/${id}/read`),
  readAll: () => api.post("/notifications/read-all"),
};

export const onboardingAPI = {
  get: () => api.get("/onboarding"),
  update: (data) => api.patch("/onboarding", data),
};

export const reportsAPI = {
  overview: (params) => api.get("/reports/overview", { params }),
  exportCsv: () => api.get("/reports/export.csv", { responseType: "blob" }),
};

export const crmAPI = {
  list: (params) => api.get("/crm/customers", { params }),
  get: (id) => api.get(`/crm/customers/${id}`),
  timeline: (id) => api.get(`/crm/customers/${id}/timeline`),
  update: (id, data) => api.patch(`/crm/customers/${id}`, data),
  delete: (id) => api.delete(`/crm/customers/${id}`),
  stats: () => api.get("/crm/customers/stats/overview"),
};

export const dealsAPI = {
  stages: () => api.get("/crm/pipeline/stages"),
  list: (params) => api.get("/crm/deals", { params }),
  followUps: (params) => api.get("/crm/follow-ups", { params }),
  create: (data) => api.post("/crm/deals", data),
  update: (id, data) => api.patch(`/crm/deals/${id}`, data),
  move: (id, stageId) => api.patch(`/crm/deals/${id}/stage`, { stageId }),
  followUp: (id, nextFollowUpAt) => api.patch(`/crm/deals/${id}/follow-up`, { nextFollowUpAt }),
  markLost: (id, reason) => api.patch(`/crm/deals/${id}/lost`, { reason }),
};

export const teamAPI = {
  list:         ()         => api.get("/crm/team"),
  invite:       (data)     => api.post("/crm/team/invite", data),
  update:       (id, data) => api.patch(`/crm/team/${id}`, data),
  remove:       (id)       => api.delete(`/crm/team/${id}`),
  disable:      (id)       => api.post(`/crm/team/${id}/disable`),
  acceptInvite: (data)     => api.post("/crm/team/accept-invite", data),
  myTeams:      ()         => api.get("/crm/team/my-teams"),
};

export const roleAPI = {
  list:   ()         => api.get("/crm/roles"),
  create: (data)     => api.post("/crm/roles", data),
  update: (id, data) => api.patch(`/crm/roles/${id}`, data),
  remove: (id)       => api.delete(`/crm/roles/${id}`),
};

export const shiftAPI = {
  list:   ()         => api.get("/crm/shifts"),
  create: (data)     => api.post("/crm/shifts", data),
  update: (id, data) => api.patch(`/crm/shifts/${id}`, data),
  remove: (id)       => api.delete(`/crm/shifts/${id}`),
};

export const aiAPI = {
  get: () => api.get("/crm/ai-settings"),
  save: (data) => api.put("/crm/ai-settings", data),
  addRule: (data) => api.post("/crm/ai-settings/rules", data),
  deleteRule: (id) => api.delete(`/crm/ai-settings/rules/${id}`),
};

export const knowledgeAPI = {
  list: (params) => api.get("/crm/knowledge", { params }),
  create: (data) => api.post("/crm/knowledge", data),
  update: (id, data) => api.patch(`/crm/knowledge/${id}`, data),
  remove: (id) => api.delete(`/crm/knowledge/${id}`),
};

export const otpAPI = {
  send: (data) => api.post("/otp/send", data),
  verify: (data) => api.post("/otp/verify", data),
  keys: () => api.get("/otp/api-keys"),
  createKey: (data) => api.post("/otp/api-keys", data),
  revokeKey: (id) => api.delete(`/otp/api-keys/${id}`),
};

export const accountsAPI = {
  list: () => api.get("/accounts"),
  limit: () => api.get("/accounts/limit"),
  disconnect: (platform) => api.delete(`/accounts/${platform}`),
  waSetup: (data) => api.post("/whatsapp/quick-setup", data),
  waConfig: () => api.get("/whatsapp/config"),
  waTemplates: () => api.get("/whatsapp/templates"),
  fbAuth: () => api.get("/facebook/auth"),
  igAuth: () => api.get("/instagram/auth"),
  youtubeAuth: () => api.get("/youtube/auth"),
  linkedinAuth: () => api.get("/linkedin/auth"),
  tiktokAuth: () => api.get("/tiktok/auth"),
  telegramAuth: () => api.get("/telegram/auth"),
};

export const broadcastAPI = {
  send: (data) => api.post("/whatsapp/broadcast", data),
  stats: () => api.get("/whatsapp/broadcast/stats"),
};

export const whatsappAPI = {
  templates: () => api.get("/whatsapp/templates"),
  templatePreview: (name, params) =>
    api.get(`/whatsapp/templates/${encodeURIComponent(name)}/preview`, { params }),
};

export const campaignAPI = {
  list:       (params) => api.get("/crm/campaigns", { params }),
  get:        (id)     => api.get(`/crm/campaigns/${id}`),
  create:     (data)   => api.post("/crm/campaigns", data),
  update:     (id, data) => api.patch(`/crm/campaigns/${id}`, data),
  send:       (id)     => api.post(`/crm/campaigns/${id}/send`),
  cancel:     (id)     => api.post(`/crm/campaigns/${id}/cancel`),
  remove:     (id)     => api.delete(`/crm/campaigns/${id}`),
  recipients: (id)     => api.get(`/crm/campaigns/${id}/recipients`),
};

export const adsAPI = {
  list:          (params) => api.get("/crm/ads", { params }),
  get:           (id)     => api.get(`/crm/ads/${id}`),
  create:        (data)   => api.post("/crm/ads", data),
  publish:       (id)     => api.post(`/crm/ads/${id}/publish`),
  pause:         (id)     => api.post(`/crm/ads/${id}/pause`),
  resume:        (id)     => api.post(`/crm/ads/${id}/resume`),
  remove:        (id)     => api.delete(`/crm/ads/${id}`),
  syncInsights:  (id)     => api.post(`/crm/ads/${id}/sync-insights`),
  adAccounts:    ()       => api.get("/crm/ads/ad-accounts"),
  linkAdAccount: (data)   => api.post("/crm/ads/link-ad-account", data),
  interests:     (q)      => api.get("/crm/ads/targeting/interests", { params: { q } }),
  countries:     ()       => api.get("/crm/ads/targeting/countries"),
};

export const packageAPI = {
  list: () => api.get("/packages"),
  mySub: () => api.get("/packages/my-subscription"),
  buy: (data) => api.post("/packages/purchase", data),
  cancel: (data) => api.post("/packages/cancel-subscription", data),
};

export const walletAPI = {
  get: () => api.get("/wallet"),
  summary: () => api.get("/wallet/summary"),
  transactions: (params) => api.get("/wallet/transactions", { params }),
  recharge: (data) => api.post("/wallet/recharge", data),
  rechargeRequests: () => api.get("/wallet/recharge/requests"),
  gift: (data) => api.post("/wallet/gift", data),
};

export const referralAPI = {
  me: () => api.get("/referral/my-referrals"),
  leaderboard: () => api.get("/referral/leaderboard"),
};

export const uploadAPI = {
  media: (formData) =>
    api.post("/upload/media", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};

export const postAPI = {
  publish: (data) => api.post("/post", data),
  schedule: (data) => api.post("/schedule-post", data),
  scheduled: () => api.get("/scheduled-posts"),
};

export const adminAPI = {
  dashboard: () => api.get("/admin/dashboard/stats"),
  users: {
    list: (params) => api.get("/admin/users", { params }),
    toggle: (id, data) => api.patch(`/admin/users/${id}/status`, data),
    ban: (id, data) => api.post(`/admin/users/ban/${id}`, data),
    unban: (id) => api.post(`/admin/users/unban/${id}`),
    promote: (id) => api.post(`/admin/users/promote/${id}`),
  },
  subAdmins: {
    list: () => api.get("/admin/sub-admins"),
    create: (data) => api.post("/admin/sub-admins", data),
    update: (id, data) => api.patch(`/admin/sub-admins/${id}`, data),
    delete: (id) => api.delete(`/admin/sub-admins/${id}`),
  },
  payments: {
    pending: () => api.get("/admin/payments/pending"),
    recharges: (params) => api.get("/admin/payments/recharges", { params }),
    approve: (id, data) => api.post(`/admin/payments/approve/${id}`, data),
    reject: (id, data) => api.post(`/admin/payments/reject/${id}`, data),
    addMoney: (data) => api.post("/admin/payments/add-money", data),
  },
  packages: {
    list: () => api.get("/packages/admin/all"),
    create: (data) => api.post("/packages/admin/create", data),
    update: (id, data) => api.put(`/packages/admin/${id}`, data),
    delete: (id) => api.delete(`/packages/admin/${id}`),
    assignSub: (data) => api.post("/admin/assign-subscription", data),
  },
  subs: {
    list: (params) => api.get("/packages/admin/subscriptions", { params }),
  },
  audit: {
    list: () => api.get("/admin/audit-logs"),
  },
};

export default api;
