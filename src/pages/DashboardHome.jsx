// src/pages/DashboardHome.jsx
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  MessageSquare, Users, Zap, TrendingUp,
  ArrowUpRight, Clock, CheckCircle, AlertCircle,
} from "lucide-react";
import { crmAPI, inboxAPI, packageAPI } from "../services/api.js";
import { useAuthStore, useInboxStore } from "../store/index.js";
import { Spinner, PlatformIcon } from "../components/ui/index.jsx";
import OnboardingPanel from "../components/OnboardingPanel.jsx";
import clsx from "clsx";

function hasService(subscription, serviceType) {
  const services = subscription?.packageId?.services || [];
  return services.some((service) =>
    (service.type === serviceType || service.type === "all_services") && service.enabled !== false
  );
}

function StatCard({ icon: Icon, label, value, sub, color = "primary", to }) {
  const colors = {
    primary: "bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400",
    blue:    "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400",
    pink:    "bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400",
    amber:   "bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400",
  };
  const renderedValue = value ?? <Spinner size="sm" />;
  const inner = (
    <div className="card p-5 hover:shadow-lg transition-shadow cursor-pointer group">
      <div className="flex items-start justify-between">
        <div className={clsx("p-2.5 rounded-xl", colors[color])}>
          <Icon size={20} />
        </div>
        {to && <ArrowUpRight size={15} className="text-dark-300 group-hover:text-primary-500 transition-colors" />}
      </div>
      <div className="mt-4">
        <div className="text-2xl font-bold min-h-[2rem] flex items-center">{renderedValue}</div>
        <p className="text-sm text-dark-500 dark:text-dark-400 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-dark-400 mt-1">{sub}</p>}
      </div>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}

export default function DashboardHome() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const [stats, setStats]   = useState(null);
  const [convs, setConvs]   = useState([]);
  const [sub, setSub]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const subRes = await packageAPI.mySub().catch(() => ({ data: { subscription: null } }));
        const currentSub = subRes.data.subscription || null;
        setSub(currentSub);

        if (hasService(currentSub, "crm")) {
          await Promise.allSettled([
            crmAPI.stats().then((r) => setStats(r.data.data)),
            inboxAPI.list({ limit: 5 }).then((r) => setConvs(r.data.data || [])),
          ]);
        } else {
          setStats({ total: 0, converted: 0, aiRepliesThisMonth: 0, replyRate: 0 });
          setConvs([]);
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "صباح الخير" : hour < 18 ? "مساء الخير" : "مساء النور";

  return (
    <div className="space-y-6 animate-in">
      <OnboardingPanel />

      {/* Welcome */}
      <div className="card p-6 bg-gradient-to-br from-primary-500 to-accent-500 text-white border-0">
        <p className="text-lg font-medium opacity-90 mb-1">{greeting}، {(user?.name || user?.username || "صديق").split(" ")[0]}</p>
        <p className="text-3xl font-bold">لوحة التحكم</p>
        <p className="text-sm opacity-75 mt-1">هنا نظرة عامة على نشاطك اليوم</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label={t("customers")}
          value={stats?.total}
          sub={`${stats?.converted ?? 0} عميل محوّل`}
          color="primary"
          to="/dashboard/crm"
        />
        <StatCard
          icon={MessageSquare}
          label="محادثات جديدة"
          value={convs.length}
          color="blue"
          to="/dashboard/inbox"
        />
        <StatCard
          icon={Zap}
          label="ردود ذكية"
          value={stats?.aiRepliesThisMonth ?? "—"}
          color="pink"
        />
        <StatCard
          icon={TrendingUp}
          label="معدل الرد"
          value={stats?.replyRate ? `${stats.replyRate}%` : "—"}
          color="amber"
        />
      </div>

      {/* Recent conversations + Plan */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Recent conversations */}
        <div className="lg:col-span-2 card p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">{t("conversations")} الأخيرة</h3>
            <Link to="/dashboard/inbox" className="text-sm text-primary-500 hover:underline flex items-center gap-1">
              عرض الكل <ArrowUpRight size={13} />
            </Link>
          </div>
          {loading ? (
            <div className="flex justify-center py-6"><Spinner /></div>
          ) : convs.length === 0 ? (
            <p className="text-sm text-dark-400 text-center py-4">لا توجد محادثات بعد</p>
          ) : (
            <div className="space-y-2">
              {convs.map((c) => (
                <Link
                  key={c._id}
                  to="/dashboard/inbox"
                  onClick={() => useInboxStore?.getState?.()?.setActiveConv?.(c._id)}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-dark-50 dark:hover:bg-dark-800/50 transition-colors"
                >
                  <PlatformIcon platform={c.platform} size={16} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{c.customerName || c.customerId?.displayName || c.platform || "—"}</p>
                    <p className="text-xs text-dark-400 truncate">{c.lastMessagePreview}</p>
                  </div>
                  <span className={clsx(
                    "badge shrink-0",
                    c.status === "new" ? "badge-blue" : c.status === "replied" ? "badge-green" : "badge-gray"
                  )}>
                    {c.status === "new" ? "جديد" : c.status === "replied" ? "تم الرد" : "مغلق"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Subscription */}
        <div className="card p-4 flex flex-col">
          <h3 className="font-semibold mb-4">باقتك الحالية</h3>
          {loading ? (
            <div className="flex justify-center py-6"><Spinner /></div>
          ) : sub ? (
            <div className="flex-1 flex flex-col">
              <p className="text-2xl font-bold text-primary-500">{sub.packageId?.name}</p>
              <p className="text-sm text-dark-400 mt-1">تنتهي: {new Date(sub.endDate).toLocaleDateString("ar-SA")}</p>
              <div className="mt-4 space-y-2">
                {[
                  { label: "الحسابات", val: sub.packageId?.maxAccounts },
                  { label: "ردود AI/شهر", val: sub.packageId?.maxAiRepliesPerMonth },
                  { label: "عملاء", val: sub.packageId?.maxCustomers },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between text-sm">
                    <span className="text-dark-400">{item.label}</span>
                    <span className="font-medium">{item.val === -1 ? "∞" : (item.val ?? "—")}</span>
                  </div>
                ))}
              </div>
              <div className="mt-auto pt-4">
                <Link to="/dashboard/settings" className="btn-secondary btn-sm w-full justify-center">
                  إدارة الاشتراك
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-4">
              <AlertCircle className="text-amber-400" size={32} />
              <p className="text-sm text-center text-dark-500">لا يوجد اشتراك نشط</p>
              <Link to="/dashboard/settings" className="btn-primary btn-sm">
                ابدأ الآن
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
