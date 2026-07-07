import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import clsx from "clsx";
import { CalendarClock, DollarSign, Plus, RefreshCw, Search, Target, X } from "lucide-react";
import { dealsAPI, crmAPI } from "../services/api.js";
import { Avatar, Empty, Spinner } from "../components/ui/index.jsx";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export default function PipelinePage() {
  const { t } = useTranslation();
  const [stages, setStages] = useState([]);
  const [deals, setDeals] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    customerId: "",
    title: "",
    value: "",
    currency: "USD",
    stageId: "",
    nextFollowUpAt: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const [dealsRes, customersRes] = await Promise.all([
        dealsAPI.list({ limit: 100 }),
        crmAPI.list({ limit: 100 }),
      ]);
      setStages(dealsRes.data.data?.stages || []);
      setDeals(dealsRes.data.data?.deals || []);
      setCustomers(customersRes.data.data || []);
      dealsAPI.followUps().then((res) => setFollowUps(res.data.data || [])).catch(() => setFollowUps([]));
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredDeals = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return deals;
    return deals.filter((deal) =>
      deal.title?.toLowerCase().includes(q) ||
      deal.customerId?.displayName?.toLowerCase().includes(q) ||
      deal.customerId?.phoneNumber?.toLowerCase().includes(q)
    );
  }, [deals, query]);

  const totals = useMemo(() => {
    return filteredDeals.reduce(
      (acc, deal) => {
        acc.count += 1;
        if (deal.status === "open") acc.openValue += Number(deal.value || 0);
        if (deal.status === "won") acc.wonValue += Number(deal.value || 0);
        return acc;
      },
      { count: 0, openValue: 0, wonValue: 0 }
    );
  }, [filteredDeals]);

  const createDeal = async () => {
    if (!form.customerId || !form.title.trim() || saving) return;
    setSaving(true);
    try {
      const { data } = await dealsAPI.create({
        ...form,
        value: Number(form.value || 0),
        stageId: form.stageId || undefined,
        nextFollowUpAt: form.nextFollowUpAt || undefined,
      });
      setDeals((list) => [data.data, ...list]);
      setShowCreate(false);
      setForm({ customerId: "", title: "", value: "", currency: "USD", stageId: "", nextFollowUpAt: "" });
      toast.success("تم إنشاء الصفقة");
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setSaving(false);
    }
  };

  const moveDeal = async (dealId, stageId) => {
    try {
      const { data } = await dealsAPI.move(dealId, stageId);
      setDeals((list) => list.map((deal) => (deal._id === dealId ? data.data : deal)));
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.response?.data?.error || t("errorGeneric"));
    }
  };

  const completeFollowUp = async (dealId) => {
    try {
      await dealsAPI.followUp(dealId, null);
      setFollowUps((list) => list.filter((deal) => deal._id !== dealId));
      setDeals((list) => list.map((deal) => (deal._id === dealId ? { ...deal, nextFollowUpAt: null } : deal)));
      toast.success("تم إنهاء المتابعة");
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.response?.data?.error || t("errorGeneric"));
    }
  };

  return (
    <div className="space-y-5 animate-in">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold">Pipeline</h1>
          <p className="text-sm text-dark-400 mt-0.5">تابع الصفقات من أول رسالة حتى البيع.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn-secondary gap-1.5">
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            تحديث
          </button>
          <button onClick={() => setShowCreate(true)} className="btn-primary gap-1.5">
            <Plus size={15} />
            صفقة جديدة
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <Metric label="الصفقات" value={totals.count} icon={Target} />
        <Metric label="قيمة مفتوحة" value={currencyFormatter.format(totals.openValue)} icon={DollarSign} />
        <Metric label="مبيعات رابحة" value={currencyFormatter.format(totals.wonValue)} icon={DollarSign} />
      </div>

      <div className="card p-3 flex items-center gap-2">
        <Search size={15} className="text-dark-400" />
        <input
          className="input border-0 shadow-none bg-transparent p-0 focus:ring-0"
          placeholder={t("search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {followUps.length > 0 && (
        <section className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-semibold">المتابعات القادمة</h2>
              <p className="text-xs text-dark-400">صفقات تحتاج إجراء خلال الأيام القادمة.</p>
            </div>
            <span className="badge-blue">{followUps.length}</span>
          </div>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-2">
            {followUps.slice(0, 6).map((deal) => (
              <div key={deal._id} className="rounded-lg border border-dark-100 dark:border-dark-800 p-3 flex items-center gap-3">
                <CalendarClock size={16} className="text-amber-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{deal.title}</p>
                  <p className="text-xs text-dark-400 truncate">
                    {deal.customerId?.displayName || "عميل"} · {new Date(deal.nextFollowUpAt).toLocaleString("ar-SA")}
                  </p>
                </div>
                <button onClick={() => completeFollowUp(deal._id)} className="btn-secondary btn-sm shrink-0">
                  تم
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : stages.length === 0 ? (
        <Empty icon={Target} title="لا توجد مراحل بعد" />
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="grid gap-3 min-w-[980px]" style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(220px, 1fr))` }}>
            {stages.map((stage) => {
              const stageDeals = filteredDeals.filter((deal) => {
                const dealStageId = typeof deal.stageId === "string" ? deal.stageId : deal.stageId?._id;
                return dealStageId === stage._id;
              });
              return (
                <section key={stage._id} className="rounded-lg bg-dark-100/70 dark:bg-dark-900/70 min-h-[540px]">
                  <div className="p-3 border-b border-dark-200 dark:border-dark-800 flex items-center justify-between">
                    <div>
                      <h2 className="font-semibold text-sm">{stage.nameAr || stage.name}</h2>
                      <p className="text-xs text-dark-400">{stageDeals.length} صفقة</p>
                    </div>
                    <span className={clsx("badge", stage.isWonStage ? "badge-green" : stage.isLostStage ? "badge-gray" : "badge-blue")}>
                      {stage.sortOrder}
                    </span>
                  </div>
                  <div
                    className="p-2 space-y-2 min-h-[470px]"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      const dealId = e.dataTransfer.getData("dealId");
                      if (dealId) moveDeal(dealId, stage._id);
                    }}
                  >
                    {stageDeals.map((deal) => (
                      <DealCard key={deal._id} deal={deal} />
                    ))}
                    {stageDeals.length === 0 && (
                      <div className="text-xs text-dark-400 text-center py-10">اسحب صفقة إلى هنا</div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowCreate(false)} />
          <div className="relative z-10 card w-full max-w-lg p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-lg">إنشاء صفقة</h3>
              <button onClick={() => setShowCreate(false)} className="btn-ghost p-1.5"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="input-label">العميل</label>
                <select
                  className="input"
                  value={form.customerId}
                  onChange={(e) => {
                    const customer = customers.find((item) => item._id === e.target.value);
                    setForm((current) => ({
                      ...current,
                      customerId: e.target.value,
                      title: current.title || customer?.displayName || "",
                    }));
                  }}
                >
                  <option value="">اختر عميل</option>
                  {customers.map((customer) => (
                    <option key={customer._id} value={customer._id}>
                      {customer.displayName || customer.phoneNumber || customer.platformCustomerId}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="input-label">عنوان الصفقة</label>
                <input className="input" value={form.title} onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label">القيمة</label>
                  <input type="number" min="0" className="input" value={form.value} onChange={(e) => setForm((s) => ({ ...s, value: e.target.value }))} />
                </div>
                <div>
                  <label className="input-label">العملة</label>
                  <input className="input" value={form.currency} onChange={(e) => setForm((s) => ({ ...s, currency: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label">المرحلة</label>
                  <select className="input" value={form.stageId} onChange={(e) => setForm((s) => ({ ...s, stageId: e.target.value }))}>
                    <option value="">المرحلة الافتراضية</option>
                    {stages.map((stage) => (
                      <option key={stage._id} value={stage._id}>{stage.nameAr || stage.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">موعد المتابعة</label>
                  <input type="datetime-local" className="input" value={form.nextFollowUpAt} onChange={(e) => setForm((s) => ({ ...s, nextFollowUpAt: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-5 mt-5 border-t border-dark-100 dark:border-dark-800">
              <button onClick={() => setShowCreate(false)} className="btn-secondary">{t("cancel")}</button>
              <button onClick={createDeal} disabled={saving || !form.customerId || !form.title.trim()} className="btn-primary">
                {saving ? <Spinner size="sm" /> : "إنشاء"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, icon: Icon }) {
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600">
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs text-dark-400">{label}</p>
        <p className="font-bold">{value}</p>
      </div>
    </div>
  );
}

function DealCard({ deal }) {
  return (
    <article
      draggable
      onDragStart={(e) => e.dataTransfer.setData("dealId", deal._id)}
      className="bg-white dark:bg-dark-800 rounded-lg p-3 shadow-card dark:shadow-card-dark cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-sm leading-5">{deal.title}</h3>
        <span className={clsx("badge shrink-0", deal.status === "won" ? "badge-green" : deal.status === "lost" ? "badge-gray" : "badge-blue")}>
          {deal.status}
        </span>
      </div>
      <div className="flex items-center gap-2 mt-3">
        <Avatar name={deal.customerId?.displayName || "?"} size={28} />
        <div className="min-w-0">
          <p className="text-xs font-medium truncate">{deal.customerId?.displayName || "عميل"}</p>
          <p className="text-[11px] text-dark-400 truncate">{deal.customerId?.platform}</p>
        </div>
      </div>
      <div className="flex items-center justify-between mt-3 text-xs text-dark-500">
        <span className="font-semibold text-dark-800 dark:text-dark-100">
          {currencyFormatter.format(Number(deal.value || 0))}
        </span>
        {deal.nextFollowUpAt && (
          <span className="flex items-center gap-1">
            <CalendarClock size={12} />
            {new Date(deal.nextFollowUpAt).toLocaleDateString("ar-SA")}
          </span>
        )}
      </div>
    </article>
  );
}
