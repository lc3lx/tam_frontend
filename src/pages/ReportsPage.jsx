import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  BarChart3,
  Download,
  MessageSquare,
  Send,
  Target,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { reportsAPI } from "../services/api.js";
import { Spinner } from "../components/ui/index.jsx";

function Kpi({ icon: Icon, label, value, sub }) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-300 flex items-center justify-center">
          <Icon size={19} />
        </div>
      </div>
      <p className="text-2xl font-bold mt-4">{value ?? 0}</p>
      <p className="text-sm text-dark-500">{label}</p>
      {sub && <p className="text-xs text-dark-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function ReportsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    reportsAPI
      .overview({ days })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [days]);

  const downloadCsv = async () => {
    try {
      const res = await reportsAPI.exportCsv();
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "tam-report.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("فشل تصدير التقرير");
    }
  };

  if (loading && !data) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  const kpis = data?.kpis || {};
  const maxDaily = Math.max(...(data?.dailyMessages || []).map((item) => item.inbound + item.outbound), 1);

  return (
    <div className="space-y-5 animate-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-primary-500 font-semibold">التقارير والتحليلات</p>
          <h1 className="text-2xl font-bold">نظرة أداء شاملة</h1>
        </div>
        <div className="flex items-center gap-2">
          <select className="input py-2 w-32" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>7 أيام</option>
            <option value={30}>30 يوم</option>
            <option value={90}>90 يوم</option>
          </select>
          <button onClick={downloadCsv} className="btn-secondary gap-2">
            <Download size={16} />
            CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi icon={Users} label="العملاء" value={kpis.customers} sub={`${kpis.conversionRate || 0}% تحويل`} />
        <Kpi icon={MessageSquare} label="المحادثات" value={kpis.conversations} sub={`${kpis.unread || 0} غير مقروء`} />
        <Kpi icon={TrendingUp} label="معدل الرد" value={`${kpis.replyRate || 0}%`} sub={`${kpis.outbound || 0} رد خلال الفترة`} />
        <Kpi icon={Wallet} label="قيمة الصفقات" value={kpis.pipelineValue || 0} sub={`رابحة: ${kpis.wonRevenue || 0}`} />
        <Kpi icon={Send} label="منشورات" value={kpis.posts} sub={`${kpis.scheduled || 0} مجدول`} />
        <Kpi icon={Target} label="إعلانات" value={kpis.ads} />
        <Kpi icon={BarChart3} label="حملات" value={kpis.campaigns} />
        <Kpi icon={Users} label="حسابات مربوطة" value={kpis.accounts} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 card p-5">
          <h2 className="font-semibold mb-4">حركة الرسائل اليومية</h2>
          <div className="space-y-3">
            {(data?.dailyMessages || []).map((item) => {
              const total = item.inbound + item.outbound;
              return (
                <div key={item._id} className="grid grid-cols-[90px_1fr_70px] items-center gap-3 text-sm">
                  <span className="text-dark-500">{item._id}</span>
                  <div className="h-3 bg-dark-100 dark:bg-dark-800 rounded-full overflow-hidden">
                    <div className="h-full bg-primary-500 rounded-full" style={{ width: `${(total / maxDaily) * 100}%` }} />
                  </div>
                  <span className="text-end font-medium">{total}</span>
                </div>
              );
            })}
            {(data?.dailyMessages || []).length === 0 && (
              <p className="text-sm text-dark-400 py-8 text-center">لا توجد رسائل ضمن الفترة المختارة</p>
            )}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold mb-4">حسب المنصة</h2>
          <div className="space-y-3">
            {(data?.byPlatform || []).map((item) => (
              <div key={item._id} className="flex items-center justify-between border-b border-dark-100 dark:border-dark-800 pb-2">
                <span className="font-medium">{item._id}</span>
                <span className="text-sm text-dark-500">{item.total} محادثة</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
