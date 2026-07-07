import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import clsx from "clsx";
import {
  BarChart3,
  Users,
  Wallet,
  Package,
  ShieldCheck,
  ClipboardList,
  CheckCircle,
  XCircle,
  Ban,
  Gift,
  Search,
  UserCog,
  KeyRound,
  Trash2,
  Save,
  Map,
  TrendingUp,
  Activity,
  AlertTriangle,
  CreditCard,
  Layers,
  Clock3,
  RefreshCw,
} from "lucide-react";
import { adminAPI } from "../services/api.js";
import { useAuthStore } from "../store/index.js";
import { Avatar, Modal, Spinner } from "../components/ui/index.jsx";

const TABS = [
  { key: "overview", label: "نظرة عامة", icon: BarChart3, permission: "dashboard" },
  { key: "recharges", label: "الشحن اليدوي", icon: Wallet, permission: "payments" },
  { key: "users", label: "المستخدمون", icon: Users, permission: "users" },
  { key: "subscriptions", label: "الاشتراكات", icon: ShieldCheck, permission: "subscriptions" },
  { key: "packages", label: "الباقات", icon: Package, permission: "packages" },
  { key: "subAdmins", label: "Sub Admin", icon: UserCog, mainOnly: true },
  { key: "roadmap", label: "النواقص", icon: Map },
  { key: "audit", label: "سجل التدقيق", icon: ClipboardList, permission: "audit" },
];

export default function AdminPage() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [pending, setPending] = useState([]);
  const [packages, setPackages] = useState([]);
  const [subs, setSubs] = useState([]);
  const [logs, setLogs] = useState([]);
  const [subAdmins, setSubAdmins] = useState([]);
  const [adminPermissions, setAdminPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [assignModal, setAssignModal] = useState({ open: false, userId: null });
  const [assignPackageId, setAssignPackageId] = useState("");
  const [savingPackage, setSavingPackage] = useState(false);
  const isMainAdmin = user?.role === "admin";
  const hasPermission = (permission) => isMainAdmin || user?.adminPermissions?.includes(permission);
  const visibleTabs = TABS.filter((item) =>
    (!item.mainOnly || isMainAdmin) && (!item.permission || hasPermission(item.permission))
  );

  const load = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, pendingRes, packageRes, subsRes, auditRes, subAdminsRes] = await Promise.all([
        hasPermission("dashboard") ? adminAPI.dashboard() : Promise.resolve({ data: null }),
        hasPermission("users") ? adminAPI.users.list({ limit: 50, search }) : Promise.resolve({ data: { users: [] } }),
        hasPermission("payments") ? adminAPI.payments.pending() : Promise.resolve({ data: { pendingRequests: [] } }),
        hasPermission("packages") ? adminAPI.packages.list() : Promise.resolve({ data: { packages: [] } }),
        hasPermission("subscriptions") ? adminAPI.subs.list({ limit: 50 }) : Promise.resolve({ data: { subscriptions: [] } }),
        hasPermission("audit") ? adminAPI.audit.list().catch(() => ({ data: { logs: [] } })) : Promise.resolve({ data: { logs: [] } }),
        isMainAdmin ? adminAPI.subAdmins.list() : Promise.resolve({ data: { subAdmins: [], permissions: [] } }),
      ]);

      setStats(statsRes.data);
      setUsers(usersRes.data?.users || []);
      setPending(pendingRes.data?.pendingRequests || []);
      setPackages(packageRes.data?.packages || []);
      setSubs(subsRes.data?.subscriptions || []);
      setLogs(auditRes.data?.logs || []);
      setSubAdmins(subAdminsRes.data?.subAdmins || []);
      setAdminPermissions(subAdminsRes.data?.permissions || []);
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل تحميل لوحة الأدمن");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!visibleTabs.some((item) => item.key === tab)) {
      setTab(visibleTabs[0]?.key || "roadmap");
    }
  }, [tab, isMainAdmin, user?.adminPermissions]);

  const approveRecharge = async (requestId) => {
    const notes = window.prompt("ملاحظات الموافقة، اختياري") || "";
    try {
      await adminAPI.payments.approve(requestId, { notes });
      toast.success("تمت الموافقة على طلب الشحن");
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل قبول الطلب");
    }
  };

  const rejectRecharge = async (requestId) => {
    const reason = window.prompt("سبب الرفض") || "Rejected by admin";
    try {
      await adminAPI.payments.reject(requestId, { reason });
      toast.success("تم رفض طلب الشحن");
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل رفض الطلب");
    }
  };

  const toggleBan = async (user) => {
    try {
      await adminAPI.users.toggle(user._id, {
        action: user.isBanned ? "unban" : "ban",
        reason: user.isBanned ? "" : "إيقاف من لوحة الأدمن",
        duration: 24,
      });
      toast.success("تم تحديث حالة المستخدم");
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل تحديث المستخدم");
    }
  };

  const assignSubscription = async () => {
    if (!assignPackageId) return toast.error("اختر باقة أولاً");
    try {
      await adminAPI.packages.assignSub({
        userId: assignModal.userId,
        packageId: assignPackageId,
        notes: "Assigned from admin dashboard",
      });
      toast.success("تم تعيين الاشتراك");
      setAssignModal({ open: false, userId: null });
      setAssignPackageId("");
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل تعيين الاشتراك");
    }
  };

  const savePackage = async (payload) => {
    setSavingPackage(true);
    try {
      if (payload._id) {
        await adminAPI.packages.update(payload._id, payload);
        toast.success("تم تحديث الباقة");
      } else {
        await adminAPI.packages.create(payload);
        toast.success("تم إنشاء الباقة");
      }
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل حفظ الباقة");
    } finally {
      setSavingPackage(false);
    }
  };

  const deletePackage = async (packageId) => {
    if (!window.confirm("هل تريد حذف/تعطيل هذه الباقة؟")) return;
    try {
      await adminAPI.packages.delete(packageId);
      toast.success("تم حذف أو تعطيل الباقة");
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل حذف الباقة");
    }
  };

  const saveSubAdmin = async (payload) => {
    try {
      if (payload._id) {
        await adminAPI.subAdmins.update(payload._id, payload);
        toast.success("تم تحديث السب أدمن");
      } else {
        await adminAPI.subAdmins.create(payload);
        toast.success("تم إنشاء السب أدمن");
      }
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل حفظ السب أدمن");
    }
  };

  const deleteSubAdmin = async (subAdminId) => {
    if (!window.confirm("هل تريد حذف هذا السب أدمن؟")) return;
    try {
      await adminAPI.subAdmins.delete(subAdminId);
      toast.success("تم حذف السب أدمن");
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل حذف السب أدمن");
    }
  };

  return (
    <div className="space-y-5 animate-in">
      <div className="card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-sm text-primary-500 font-semibold">Admin Command Center</p>
          <h1 className="text-2xl font-black mt-1">لوحة إدارة المنصة</h1>
          <p className="text-sm text-dark-500 mt-1">مؤشرات تشغيل، صلاحيات، شحن يدوي، اشتراكات، ومخططات لاتخاذ القرار بسرعة.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge-gray">Production Ops</span>
          <button onClick={load} className="btn-secondary">
            <RefreshCw size={15} /> تحديث البيانات
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {visibleTabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={clsx(
              "shrink-0 px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 border",
              tab === key
                ? "bg-primary-500 text-white border-primary-500"
                : "bg-white dark:bg-dark-900 border-dark-200 dark:border-dark-700 text-dark-500"
            )}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : (
        <>
          {tab === "overview" && <Overview stats={stats} />}
          {tab === "recharges" && (
            <RechargeTable pending={pending} onApprove={approveRecharge} onReject={rejectRecharge} />
          )}
          {tab === "users" && (
            <UsersTable
              users={users}
              search={search}
              setSearch={setSearch}
              onSearch={load}
              onToggleBan={toggleBan}
              onAssign={(userId) => setAssignModal({ open: true, userId })}
            />
          )}
          {tab === "subscriptions" && <SubscriptionsTable subs={subs} />}
          {tab === "packages" && (
            <PackagesManager
              packages={packages}
              onSave={savePackage}
              onDelete={deletePackage}
              saving={savingPackage}
            />
          )}
          {tab === "subAdmins" && isMainAdmin && (
            <SubAdminsManager
              subAdmins={subAdmins}
              permissions={adminPermissions}
              onSave={saveSubAdmin}
              onDelete={deleteSubAdmin}
            />
          )}
          {tab === "roadmap" && <AdminRoadmap />}
          {tab === "audit" && <AuditLog logs={logs} />}
        </>
      )}

      <Modal
        open={assignModal.open}
        onClose={() => setAssignModal({ open: false, userId: null })}
        title="تعيين اشتراك"
        footer={
          <>
            <button className="btn-secondary btn-sm" onClick={() => setAssignModal({ open: false, userId: null })}>إلغاء</button>
            <button className="btn-primary btn-sm" onClick={assignSubscription}>تعيين</button>
          </>
        }
      >
        <label className="input-label">الباقة</label>
        <select className="input" value={assignPackageId} onChange={(event) => setAssignPackageId(event.target.value)}>
          <option value="">اختر باقة</option>
          {packages.map((pkg) => (
            <option key={pkg._id} value={pkg._id}>{pkg.nameAr || pkg.name} · {pkg.price} {pkg.currency}</option>
          ))}
        </select>
      </Modal>
    </div>
  );
}

function Overview({ stats }) {
  if (!stats) {
    return (
      <section className="card p-8 text-center">
        <AlertTriangle className="mx-auto text-amber-500" size={36} />
        <p className="font-bold mt-3">لا توجد صلاحية لعرض مؤشرات الإدارة</p>
        <p className="text-sm text-dark-400 mt-1">اطلب صلاحية dashboard من الأدمن الرئيسي.</p>
      </section>
    );
  }

  const pendingAmount = stats?.rechargeRequests?.pendingAmount || 0;
  const approvedAmount = stats?.rechargeRequests?.approvedAmount || 0;
  const userGrowth = stats?.charts?.usersByDay?.reduce((sum, item) => sum + item.count, 0) || 0;
  const rechargeVolume = stats?.charts?.rechargesByDay?.reduce((sum, item) => sum + item.value, 0) || 0;

  const kpis = [
    {
      label: "المستخدمون",
      value: stats?.users?.total || 0,
      sub: `+${userGrowth} آخر 14 يوم`,
      icon: Users,
      tone: "blue",
    },
    {
      label: "رصيد المحافظ",
      value: money(stats?.wallets?.totalBalance || 0),
      sub: `${stats?.wallets?.total || 0} محفظة`,
      icon: Wallet,
      tone: "green",
    },
    {
      label: "شحن معلق",
      value: stats?.rechargeRequests?.pending || 0,
      sub: money(pendingAmount),
      icon: Clock3,
      tone: "amber",
    },
    {
      label: "اشتراكات نشطة",
      value: stats?.subscriptions?.active || 0,
      sub: `${stats?.packages?.active || 0} باقة مفعلة`,
      icon: ShieldCheck,
      tone: "primary",
    },
    {
      label: "Sub Admin",
      value: stats?.users?.subAdmins || 0,
      sub: `${stats?.users?.admins || 0} أدمن رئيسي`,
      icon: UserCog,
      tone: "violet",
    },
  ];

  const operations = [
    {
      label: "طلبات تحتاج قرار",
      value: stats?.rechargeRequests?.pending || 0,
      hint: pendingAmount ? `قيمة معلقة ${money(pendingAmount)}` : "لا يوجد مبلغ معلق",
      icon: AlertTriangle,
      status: stats?.rechargeRequests?.pending > 0 ? "warning" : "good",
    },
    {
      label: "قيمة الشحن المقبول",
      value: money(approvedAmount),
      hint: `${stats?.rechargeRequests?.approved || 0} عملية مقبولة`,
      icon: CreditCard,
      status: "good",
    },
    {
      label: "نشاط الاشتراكات",
      value: stats?.subscriptions?.active || 0,
      hint: `${stats?.subscriptions?.byStatus?.cancelled || 0} ملغاة`,
      icon: Activity,
      status: "neutral",
    },
  ];

  return (
    <div className="space-y-5">
      <section className="card p-5 overflow-hidden relative">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-300 px-3 py-1 text-xs font-bold">
              <Activity size={14} />
              مركز قيادة المنصة
            </div>
            <h2 className="text-2xl font-black mt-3">نظرة تشغيلية جاهزة لاتخاذ القرار</h2>
            <p className="text-sm text-dark-500 mt-2 max-w-2xl leading-6">
              متابعة المستخدمين، الشحن اليدوي، الاشتراكات، وحالة الإدارة من مكان واحد مع مخططات آخر 14 يوم.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 min-w-full xl:min-w-[520px]">
            <Mini label="مستخدمين جدد" value={userGrowth} />
            <Mini label="حجم الشحن" value={money(rechargeVolume)} />
            <Mini label="محظورين" value={stats?.users?.banned || 0} />
            <Mini label="باقات غير فعالة" value={stats?.packages?.inactive || 0} />
          </div>
        </div>
      </section>

      <section className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {kpis.map((item) => <KpiCard key={item.label} {...item} />)}
      </section>

      <section className="grid xl:grid-cols-[1.4fr_1fr] gap-5">
        <ChartPanel
          title="نمو المستخدمين"
          subtitle="تسجيلات آخر 14 يوم"
          icon={TrendingUp}
        >
          <LineChart data={stats?.charts?.usersByDay || []} valueKey="count" color="#2563eb" />
        </ChartPanel>

        <ChartPanel
          title="الشحن اليومي"
          subtitle="قيمة طلبات الشحن خلال آخر 14 يوم"
          icon={Wallet}
        >
          <LineChart data={stats?.charts?.rechargesByDay || []} valueKey="value" color="#16a34a" compact />
        </ChartPanel>
      </section>

      <section className="grid xl:grid-cols-3 gap-5">
        <ChartPanel title="حالة الشحن" subtitle="توزيع كل طلبات الشحن" icon={CreditCard}>
          <StatusDonut data={stats?.charts?.rechargeStatus || []} />
        </ChartPanel>

        <ChartPanel title="الاشتراكات حسب الباقة" subtitle="أكثر الباقات النشطة استخداماً" icon={Layers}>
          <BarList data={stats?.charts?.subscriptionsByPackage || []} />
        </ChartPanel>

        <section className="card p-5">
          <TableTitle title="آخر نشاط إداري" subtitle="آخر العمليات المسجلة في سجل التدقيق." />
          <div className="space-y-3 mt-4">
            {(stats?.recentActivity || []).length === 0 && (
              <p className="text-sm text-dark-400 py-6 text-center">لا يوجد نشاط حديث</p>
            )}
            {(stats?.recentActivity || []).map((item) => (
              <div key={item._id} className="flex items-start gap-3 rounded-xl bg-dark-50 dark:bg-dark-800 p-3">
                <div className="w-8 h-8 rounded-lg bg-white dark:bg-dark-900 flex items-center justify-center text-primary-500 shrink-0">
                  <RefreshCw size={15} />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{item.action}</p>
                  <p className="text-xs text-dark-400 mt-1">
                    {item.actor || "system"} · {item.createdAt ? new Date(item.createdAt).toLocaleString("ar-SY") : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        {operations.map((item) => <OperationCard key={item.label} {...item} />)}
      </section>
    </div>
  );
}

function KpiCard({ label, value, sub, icon: Icon, tone }) {
  const toneClasses = {
    blue: "text-blue-600 bg-blue-50 dark:bg-blue-500/10",
    green: "text-green-600 bg-green-50 dark:bg-green-500/10",
    amber: "text-amber-600 bg-amber-50 dark:bg-amber-500/10",
    primary: "text-primary-600 bg-primary-50 dark:bg-primary-500/10",
    violet: "text-violet-600 bg-violet-50 dark:bg-violet-500/10",
  };

  return (
    <div className="card p-5 min-h-[150px] flex flex-col justify-between">
      <div className="flex items-center justify-between gap-3">
        <div className={clsx("w-11 h-11 rounded-xl flex items-center justify-center", toneClasses[tone])}>
          <Icon size={21} />
        </div>
        <span className="badge-gray">Live</span>
      </div>
      <div>
        <p className="text-2xl font-black mt-5 break-words">{value}</p>
        <p className="text-sm font-semibold mt-1">{label}</p>
        <p className="text-xs text-dark-400 mt-1">{sub}</p>
      </div>
    </div>
  );
}

function ChartPanel({ title, subtitle, icon: Icon, children }) {
  return (
    <section className="card p-5 min-h-[320px]">
      <div className="flex items-start justify-between gap-3 mb-4">
        <TableTitle title={title} subtitle={subtitle} />
        <div className="w-10 h-10 rounded-xl bg-dark-50 dark:bg-dark-800 flex items-center justify-center text-primary-500 shrink-0">
          <Icon size={19} />
        </div>
      </div>
      {children}
    </section>
  );
}

function LineChart({ data, valueKey = "count", color = "#16a34a", compact = false }) {
  const width = 620;
  const height = compact ? 210 : 240;
  const pad = 24;
  const values = data.map((item) => Number(item[valueKey] || 0));
  const max = Math.max(...values, 1);
  const points = data.map((item, index) => {
    const x = pad + (index * (width - pad * 2)) / Math.max(data.length - 1, 1);
    const y = height - pad - ((Number(item[valueKey] || 0) / max) * (height - pad * 2));
    return { x, y, item };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = points.length
    ? `${pad},${height - pad} ${line} ${width - pad},${height - pad}`
    : "";

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[240px]" role="img" aria-label="chart">
        {[0, 1, 2, 3].map((tick) => {
          const y = pad + tick * ((height - pad * 2) / 3);
          return <line key={tick} x1={pad} x2={width - pad} y1={y} y2={y} stroke="currentColor" className="text-dark-100 dark:text-dark-700" strokeWidth="1" />;
        })}
        <polygon points={area} fill={color} opacity="0.1" />
        <polyline points={line} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <circle key={index} cx={point.x} cy={point.y} r="4" fill="#fff" stroke={color} strokeWidth="3" />
        ))}
      </svg>
      <div className="flex justify-between text-[11px] text-dark-400 -mt-2">
        <span>{data[0]?.date?.slice(5) || ""}</span>
        <span>{data[Math.floor(data.length / 2)]?.date?.slice(5) || ""}</span>
        <span>{data[data.length - 1]?.date?.slice(5) || ""}</span>
      </div>
    </div>
  );
}

function StatusDonut({ data }) {
  const colors = {
    pending: "#f59e0b",
    approved: "#16a34a",
    rejected: "#ef4444",
    cancelled: "#64748b",
  };
  const labels = {
    pending: "معلق",
    approved: "مقبول",
    rejected: "مرفوض",
    cancelled: "ملغى",
  };
  const total = data.reduce((sum, item) => sum + item.count, 0);
  let current = 0;
  const gradient = total
    ? data.map((item) => {
      const start = current;
      const size = (item.count / total) * 100;
      current += size;
      return `${colors[item.status] || "#94a3b8"} ${start}% ${current}%`;
    }).join(", ")
    : "#e2e8f0 0% 100%";

  return (
    <div className="grid sm:grid-cols-[150px_1fr] gap-5 items-center">
      <div
        className="w-[150px] h-[150px] rounded-full mx-auto flex items-center justify-center"
        style={{ background: `conic-gradient(${gradient})` }}
      >
        <div className="w-[98px] h-[98px] rounded-full bg-white dark:bg-dark-900 flex flex-col items-center justify-center">
          <span className="text-2xl font-black">{total}</span>
          <span className="text-xs text-dark-400">طلب</span>
        </div>
      </div>
      <div className="space-y-2">
        {data.map((item) => (
          <div key={item.status} className="flex items-center justify-between gap-3 rounded-lg bg-dark-50 dark:bg-dark-800 px-3 py-2">
            <span className="flex items-center gap-2 text-sm">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: colors[item.status] }} />
              {labels[item.status] || item.status}
            </span>
            <span className="font-bold">{item.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function BarList({ data }) {
  const max = Math.max(...data.map((item) => item.count), 1);
  if (!data.length) {
    return <p className="text-sm text-dark-400 py-16 text-center">لا توجد اشتراكات نشطة حسب الباقة بعد</p>;
  }

  return (
    <div className="space-y-3">
      {data.map((item) => (
        <div key={item.name}>
          <div className="flex items-center justify-between gap-3 text-sm mb-1">
            <span className="font-medium truncate">{item.name}</span>
            <span className="text-dark-400">{item.count}</span>
          </div>
          <div className="h-2.5 rounded-full bg-dark-100 dark:bg-dark-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary-500"
              style={{ width: `${Math.max((item.count / max) * 100, 7)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function OperationCard({ label, value, hint, icon: Icon, status }) {
  const classes = {
    good: "text-green-600 bg-green-50 dark:bg-green-500/10",
    warning: "text-amber-600 bg-amber-50 dark:bg-amber-500/10",
    neutral: "text-blue-600 bg-blue-50 dark:bg-blue-500/10",
  };

  return (
    <div className="card p-4 flex items-center gap-4">
      <div className={clsx("w-11 h-11 rounded-xl flex items-center justify-center shrink-0", classes[status])}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="font-bold truncate">{label}</p>
        <p className="text-2xl font-black mt-1">{value}</p>
        <p className="text-xs text-dark-400 mt-1">{hint}</p>
      </div>
    </div>
  );
}

function money(value) {
  return `$${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function RechargeTable({ pending, onApprove, onReject }) {
  return (
    <section className="card overflow-hidden">
      <TableHeader title="طلبات الشحن اليدوي المعلقة" subtitle="لا تتم إضافة الرصيد إلا بعد موافقة الأدمن." />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-dark-500 border-y border-dark-100 dark:border-dark-800">
            <tr>
              <th className="text-start p-4">المستخدم</th>
              <th className="text-start p-4">المبلغ</th>
              <th className="text-start p-4">الطريقة</th>
              <th className="text-start p-4">المرجع</th>
              <th className="text-start p-4">الإثبات</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-100 dark:divide-dark-800">
            {pending.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-dark-400">لا توجد طلبات معلقة</td></tr>}
            {pending.map((request) => (
              <tr key={request.requestId}>
                <td className="p-4">
                  <p className="font-medium">{request.username}</p>
                  <p className="text-xs text-dark-400">{request.email}</p>
                </td>
                <td className="p-4 font-bold">{request.amount} {request.currency}</td>
                <td className="p-4">{request.paymentMethod}</td>
                <td className="p-4 text-dark-500">{request.reference || "لا يوجد"}</td>
                <td className="p-4">
                  {request.proofUrl ? (
                    <a href={request.proofUrl} target="_blank" rel="noreferrer" className="text-primary-500 hover:underline">عرض الإثبات</a>
                  ) : "لا يوجد"}
                </td>
                <td className="p-4">
                  <div className="flex gap-2 justify-end">
                    <button className="btn-primary btn-sm" onClick={() => onApprove(request.requestId)}>
                      <CheckCircle size={14} /> قبول
                    </button>
                    <button className="btn-danger btn-sm" onClick={() => onReject(request.requestId)}>
                      <XCircle size={14} /> رفض
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function UsersTable({ users, search, setSearch, onSearch, onToggleBan, onAssign }) {
  return (
    <section className="card overflow-hidden">
      <div className="p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <TableTitle title="المستخدمون" subtitle="إدارة الحظر والاشتراكات اليدوية." />
        <div className="flex gap-2">
          <div className="relative">
            <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-dark-400" />
            <input className="input ps-9 py-2" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="بحث..." />
          </div>
          <button className="btn-secondary" onClick={onSearch}>بحث</button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-dark-500 border-y border-dark-100 dark:border-dark-800">
            <tr>
              <th className="text-start p-4">المستخدم</th>
              <th className="text-start p-4">الدور</th>
              <th className="text-start p-4">الرصيد</th>
              <th className="text-start p-4">الاشتراك</th>
              <th className="text-start p-4">الحالة</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-100 dark:divide-dark-800">
            {users.map((user) => (
              <tr key={user._id}>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.username} size={34} />
                    <div>
                      <p className="font-medium">{user.username}</p>
                      <p className="text-xs text-dark-400">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4"><span className="badge badge-gray">{user.role}</span></td>
                <td className="p-4 font-medium">{user.walletBalance || 0}</td>
                <td className="p-4">{user.activeSubscription?.packageId?.nameAr || user.activeSubscription?.packageId?.name || "لا يوجد"}</td>
                <td className="p-4"><span className={clsx("badge", user.isBanned ? "badge-red" : "badge-green")}>{user.isBanned ? "محظور" : "نشط"}</span></td>
                <td className="p-4">
                  <div className="flex gap-2 justify-end">
                    <button className="btn-secondary btn-sm" onClick={() => onAssign(user._id)}>
                      <Gift size={14} /> اشتراك
                    </button>
                    {user.role !== "admin" && (
                      <button className={clsx("btn-sm", user.isBanned ? "btn-primary" : "btn-danger")} onClick={() => onToggleBan(user)}>
                        <Ban size={14} /> {user.isBanned ? "فك الحظر" : "حظر"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SubscriptionsTable({ subs }) {
  return (
    <section className="card overflow-hidden">
      <TableHeader title="الاشتراكات" subtitle="آخر الاشتراكات المسجلة في النظام." />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-dark-500 border-y border-dark-100 dark:border-dark-800">
            <tr>
              <th className="text-start p-4">المستخدم</th>
              <th className="text-start p-4">الباقة</th>
              <th className="text-start p-4">ينتهي في</th>
              <th className="text-start p-4">الحالة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-100 dark:divide-dark-800">
            {subs.map((sub) => (
              <tr key={sub._id}>
                <td className="p-4">{sub.userId?.username || "مستخدم"}</td>
                <td className="p-4">{sub.packageId?.nameAr || sub.packageId?.name}</td>
                <td className="p-4">{sub.endDate ? new Date(sub.endDate).toLocaleDateString("ar-SY") : "لا يوجد"}</td>
                <td className="p-4"><span className={clsx("badge", sub.status === "active" ? "badge-green" : "badge-gray")}>{sub.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const SERVICE_OPTIONS = [
  "whatsapp", "crm", "team", "pipeline", "ai_replies", "knowledge_base",
  "otp", "broadcast", "social_publishing", "scheduled_posts", "analytics", "ads", "all_services",
];

const LIMIT_INPUTS = [
  ["maxAccounts", "الحسابات"],
  ["maxTeamMembers", "الموظفين"],
  ["maxCustomers", "العملاء"],
  ["maxWhatsappMessagesPerMonth", "رسائل واتساب/شهر"],
  ["maxOtpPerDay", "OTP يومي"],
  ["maxOtpPerMonth", "OTP شهري"],
  ["maxAiRepliesPerMonth", "ردود AI/شهر"],
  ["maxAutoReplies", "ردود تلقائية"],
  ["maxBroadcastPerDay", "Broadcast يومي"],
  ["maxBroadcastPerMonth", "Broadcast شهري"],
  ["maxPostsPerDay", "بوستات/يوم"],
  ["maxPostsPerMonth", "بوستات/شهر"],
  ["maxScheduledPosts", "بوستات مجدولة"],
  ["maxKnowledgeSources", "مصادر معرفة"],
  ["maxKnowledgeCharacters", "أحرف المعرفة"],
  ["maxAdsPerMonth", "إعلانات/شهر"],
  ["maxAdBudgetPerMonth", "ميزانية إعلانات/شهر"],
  ["maxStorageMb", "تخزين MB"],
];

const emptyPackage = {
  name: "",
  nameAr: "",
  description: "",
  descriptionAr: "",
  packageType: "base",
  price: 0,
  currency: "USD",
  duration: 30,
  services: [],
  isActive: true,
  isPopular: false,
  sortOrder: 0,
  maxAccounts: 0,
  maxTeamMembers: 0,
  maxCustomers: 0,
  maxWhatsappMessagesPerMonth: 0,
  maxOtpPerDay: 0,
  maxOtpPerMonth: 0,
  maxAiRepliesPerMonth: 0,
  maxAutoReplies: 0,
  maxBroadcastPerDay: 0,
  maxBroadcastPerMonth: 0,
  maxPostsPerDay: 0,
  maxPostsPerMonth: 0,
  maxScheduledPosts: 0,
  maxKnowledgeSources: 0,
  maxKnowledgeCharacters: 0,
  maxAdsPerMonth: 0,
  maxAdBudgetPerMonth: 0,
  maxStorageMb: 0,
};

function PackagesManager({ packages, onSave, onDelete, saving }) {
  const [draft, setDraft] = useState(emptyPackage);
  const [editing, setEditing] = useState(false);
  const setField = (field, value) => setDraft((current) => ({ ...current, [field]: value }));
  const toggleService = (type) => {
    setDraft((current) => {
      const exists = current.services?.some((service) => service.type === type);
      return {
        ...current,
        services: exists
          ? current.services.filter((service) => service.type !== type)
          : [...(current.services || []), { type, name: type, nameAr: type, enabled: true }],
      };
    });
  };
  const submit = async () => {
    await onSave(draft);
    setDraft(emptyPackage);
    setEditing(false);
  };

  return (
    <div className="grid xl:grid-cols-[430px_1fr] gap-5">
      <section className="card p-5 h-fit space-y-4">
        <div>
          <h2 className="font-bold text-lg">{editing ? "تعديل باقة" : "إنشاء باقة"}</h2>
          <p className="text-sm text-dark-400 mt-1">حدد الخدمات والحدود لكل باقة أو إضافة.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="input-label">الاسم EN</label>
            <input className="input" value={draft.name} onChange={(event) => setField("name", event.target.value)} />
          </div>
          <div>
            <label className="input-label">الاسم AR</label>
            <input className="input" value={draft.nameAr} onChange={(event) => setField("nameAr", event.target.value)} />
          </div>
        </div>
        <div>
          <label className="input-label">الوصف</label>
          <textarea className="input resize-none" rows={2} value={draft.descriptionAr} onChange={(event) => {
            setField("descriptionAr", event.target.value);
            setField("description", event.target.value);
          }} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="input-label">النوع</label>
            <select className="input" value={draft.packageType} onChange={(event) => setField("packageType", event.target.value)}>
              <option value="base">Base</option>
              <option value="addon">Add-on</option>
            </select>
          </div>
          <div>
            <label className="input-label">السعر</label>
            <input type="number" className="input" value={draft.price} onChange={(event) => setField("price", event.target.value)} />
          </div>
          <div>
            <label className="input-label">الأيام</label>
            <input type="number" className="input" value={draft.duration} onChange={(event) => setField("duration", event.target.value)} />
          </div>
        </div>
        <div>
          <label className="input-label">الخدمات</label>
          <div className="flex flex-wrap gap-1.5">
            {SERVICE_OPTIONS.map((service) => {
              const active = draft.services?.some((item) => item.type === service);
              return (
                <button key={service} type="button" onClick={() => toggleService(service)} className={clsx("badge cursor-pointer", active ? "badge-green" : "badge-gray")}>
                  {service}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label className="input-label">الحدود</label>
          <div className="grid grid-cols-2 gap-2 max-h-[360px] overflow-y-auto pe-1">
            {LIMIT_INPUTS.map(([field, label]) => (
              <label key={field} className="text-xs">
                <span className="text-dark-400">{label}</span>
                <input type="number" className="input py-2 mt-1" value={draft[field] ?? 0} onChange={(event) => setField(field, event.target.value)} />
              </label>
            ))}
          </div>
          <p className="text-xs text-dark-400 mt-2">استخدم 0 للمنع، و -1 لغير محدود.</p>
        </div>
        <div className="flex gap-2">
          <button disabled={saving || !draft.name || !draft.nameAr} onClick={submit} className="btn-primary flex-1 justify-center">
            {saving ? <Spinner size="sm" /> : editing ? "تحديث الباقة" : "إنشاء الباقة"}
          </button>
          {editing && <button onClick={() => { setDraft(emptyPackage); setEditing(false); }} className="btn-secondary">إلغاء</button>}
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-4 h-fit">
        {packages.map((pkg) => (
          <div key={pkg._id} className="card p-5">
            <div className="flex justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold text-lg">{pkg.nameAr || pkg.name}</p>
                  <span className={clsx("badge", pkg.packageType === "addon" ? "badge-blue" : "badge-green")}>{pkg.packageType || "base"}</span>
                  {!pkg.isActive && <span className="badge-gray">معطلة</span>}
                </div>
                <p className="text-sm text-dark-400 mt-1">{pkg.descriptionAr || pkg.description}</p>
              </div>
              <p className="text-2xl font-black text-primary-500">{pkg.price}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {(pkg.services || []).filter((service) => service.enabled !== false).map((service) => (
                <span key={service.type} className="badge-gray">{service.type}</span>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <Mini label="موظفين" value={pkg.maxTeamMembers} />
              <Mini label="واتساب/شهر" value={pkg.maxWhatsappMessagesPerMonth} />
              <Mini label="OTP شهري" value={pkg.maxOtpPerMonth} />
              <Mini label="بوستات/شهر" value={pkg.maxPostsPerMonth} />
              <Mini label="AI شهري" value={pkg.maxAiRepliesPerMonth} />
              <Mini label="مصادر معرفة" value={pkg.maxKnowledgeSources} />
            </div>
            <div className="flex gap-2 mt-4">
              <button className="btn-secondary btn-sm flex-1" onClick={() => { setDraft({ ...emptyPackage, ...pkg }); setEditing(true); }}>تعديل</button>
              <button className="btn-danger btn-sm" onClick={() => onDelete(pkg._id)}>حذف</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

const PERMISSION_LABELS = {
  dashboard: "الإحصائيات",
  users: "المستخدمون",
  payments: "الشحن والمدفوعات",
  packages: "الباقات",
  subscriptions: "الاشتراكات",
  audit: "سجل التدقيق",
  sub_admins: "إدارة السب أدمن",
};

const emptySubAdmin = {
  username: "",
  email: "",
  password: "",
  adminPermissions: ["dashboard"],
  isBanned: false,
};

function SubAdminsManager({ subAdmins, permissions, onSave, onDelete }) {
  const [draft, setDraft] = useState(emptySubAdmin);
  const [editing, setEditing] = useState(false);
  const availablePermissions = permissions.length ? permissions : Object.keys(PERMISSION_LABELS);

  const setField = (field, value) => setDraft((current) => ({ ...current, [field]: value }));
  const togglePermission = (permission) => {
    setDraft((current) => {
      const exists = current.adminPermissions?.includes(permission);
      return {
        ...current,
        adminPermissions: exists
          ? current.adminPermissions.filter((item) => item !== permission)
          : [...(current.adminPermissions || []), permission],
      };
    });
  };

  const reset = () => {
    setDraft(emptySubAdmin);
    setEditing(false);
  };

  const submit = async () => {
    const payload = { ...draft };
    if (editing && !payload.password) delete payload.password;
    await onSave(payload);
    reset();
  };

  return (
    <div className="grid xl:grid-cols-[420px_1fr] gap-5">
      <section className="card p-5 h-fit space-y-4">
        <div>
          <h2 className="font-bold text-lg">{editing ? "تعديل سب أدمن" : "إنشاء سب أدمن"}</h2>
          <p className="text-sm text-dark-400 mt-1">حساب إداري بصلاحيات محددة لإدارة أجزاء من المنصة.</p>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-1 gap-3">
          <label>
            <span className="input-label">الاسم</span>
            <input className="input" value={draft.username} onChange={(event) => setField("username", event.target.value)} />
          </label>
          <label>
            <span className="input-label">البريد الإلكتروني</span>
            <input className="input" value={draft.email} onChange={(event) => setField("email", event.target.value)} />
          </label>
          <label>
            <span className="input-label">{editing ? "كلمة مرور جديدة، اختياري" : "كلمة المرور"}</span>
            <input
              type="password"
              className="input"
              value={draft.password}
              onChange={(event) => setField("password", event.target.value)}
            />
          </label>
        </div>
        <div>
          <label className="input-label">الصلاحيات</label>
          <div className="grid sm:grid-cols-2 gap-2">
            {availablePermissions.map((permission) => {
              const active = draft.adminPermissions?.includes(permission);
              return (
                <button
                  key={permission}
                  type="button"
                  onClick={() => togglePermission(permission)}
                  className={clsx(
                    "rounded-lg border px-3 py-2 text-sm flex items-center gap-2 text-start",
                    active
                      ? "border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-500/10"
                      : "border-dark-200 dark:border-dark-700 text-dark-500"
                  )}
                >
                  <KeyRound size={15} />
                  {PERMISSION_LABELS[permission] || permission}
                </button>
              );
            })}
          </div>
        </div>
        {editing && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={draft.isBanned}
              onChange={(event) => setField("isBanned", event.target.checked)}
            />
            تعطيل حساب السب أدمن
          </label>
        )}
        <div className="flex gap-2">
          <button
            disabled={!draft.username || !draft.email || (!editing && !draft.password) || !draft.adminPermissions?.length}
            onClick={submit}
            className="btn-primary flex-1 justify-center"
          >
            <Save size={15} /> {editing ? "حفظ التعديل" : "إنشاء الحساب"}
          </button>
          {editing && <button onClick={reset} className="btn-secondary">إلغاء</button>}
        </div>
      </section>

      <section className="card overflow-hidden">
        <TableHeader title="حسابات السب أدمن" subtitle="الأدمن الرئيسي فقط يستطيع إنشاء وتعديل وحذف حسابات السب أدمن." />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-dark-500 border-y border-dark-100 dark:border-dark-800">
              <tr>
                <th className="text-start p-4">الحساب</th>
                <th className="text-start p-4">الصلاحيات</th>
                <th className="text-start p-4">الحالة</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-100 dark:divide-dark-800">
              {subAdmins.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-dark-400">لا يوجد سب أدمن بعد</td></tr>}
              {subAdmins.map((item) => (
                <tr key={item._id}>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={item.username} size={34} />
                      <div>
                        <p className="font-medium">{item.username}</p>
                        <p className="text-xs text-dark-400">{item.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {(item.adminPermissions || []).map((permission) => (
                        <span key={permission} className="badge-gray">{PERMISSION_LABELS[permission] || permission}</span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={clsx("badge", item.isBanned ? "badge-red" : "badge-green")}>
                      {item.isBanned ? "معطل" : "نشط"}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2 justify-end">
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => {
                          setDraft({ ...emptySubAdmin, ...item, password: "" });
                          setEditing(true);
                        }}
                      >
                        تعديل
                      </button>
                      <button className="btn-danger btn-sm" onClick={() => onDelete(item._id)}>
                        <Trash2 size={14} /> حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function AdminRoadmap() {
  const items = [
    ["المراقبة التشغيلية", "حالة Redis، قاعدة البيانات، webhooks، أخطاء آخر 24 ساعة، وطابور الرسائل."],
    ["الفوترة المتقدمة", "فواتير، كوبونات، ضرائب، سجل تغييرات الاشتراك، وتنبيهات انتهاء الباقة."],
    ["الأمان", "2FA للأدمن، سجل جلسات، IP allowlist، وسياسة كلمات مرور للسب أدمن."],
    ["الدعم", "تذاكر دعم مرتبطة بالمستخدم، ملاحظات داخلية، وتصعيد لفريق الإدارة."],
    ["تقارير المنصة", "MRR، churn، الاستخدام حسب الخدمة، أعلى العملاء استهلاكاً، وتحويلات الحملات."],
    ["إدارة المحتوى والسياسات", "قوالب واتساب، رسائل نظام، حدود استخدام افتراضية، وصفحات إعدادات عامة."],
  ];

  return (
    <section className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
      {items.map(([title, body]) => (
        <div key={title} className="card p-5">
          <p className="font-bold">{title}</p>
          <p className="text-sm text-dark-400 mt-2 leading-6">{body}</p>
        </div>
      ))}
    </section>
  );
}

function AuditLog({ logs }) {
  return (
    <section className="card p-5">
      <h2 className="font-bold mb-4">سجل التدقيق</h2>
      <div className="space-y-2">
        {logs.length === 0 && <p className="text-sm text-dark-400">لا توجد سجلات بعد</p>}
        {logs.map((log) => (
          <div key={log._id} className="rounded-xl bg-dark-50 dark:bg-dark-800 p-3">
            <p className="font-medium text-sm">{log.action}</p>
            <p className="text-xs text-dark-400 mt-1">
              {log.actorId?.username || "system"} · {log.createdAt ? new Date(log.createdAt).toLocaleString("ar-SY") : ""}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function TableHeader({ title, subtitle }) {
  return <div className="p-4"><TableTitle title={title} subtitle={subtitle} /></div>;
}

function TableTitle({ title, subtitle }) {
  return (
    <div>
      <h2 className="font-bold">{title}</h2>
      <p className="text-sm text-dark-400 mt-1">{subtitle}</p>
    </div>
  );
}

function Mini({ label, value }) {
  return (
    <div className="rounded-xl bg-dark-50 dark:bg-dark-800 p-3">
      <p className="text-xs text-dark-400">{label}</p>
      <p className="font-bold mt-1">{value === -1 ? "غير محدود" : value}</p>
    </div>
  );
}
