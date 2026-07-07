// src/pages/CrmPage.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import clsx from "clsx";
import { format } from "date-fns";
import {
  Search, ChevronLeft, ChevronRight,
  Phone, Edit2, Lock, Clock3,
} from "lucide-react";
import { crmAPI } from "../services/api.js";
import { useCrmStore } from "../store/index.js";
import { Avatar, PlatformIcon, StatusBadge, Spinner, Empty, Modal } from "../components/ui/index.jsx";

const PLATFORMS = ["", "WhatsApp", "Facebook", "Instagram"];
const STATUSES  = ["", "active", "inactive", "converted"];
const PAGE_SIZE = 20;

export default function CrmPage() {
  const { t } = useTranslation();
  const {
    customers, total, stats, page, loading, filter,
    setCustomers, setStats, setPage, setLoading, setFilter, updateCustomer,
  } = useCrmStore();
  const [selected, setSelected] = useState(null);  // customer for detail/edit
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({});
  const [saving, setSaving]     = useState(false);
  const [blocked, setBlocked]   = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  // ── Fetch customers ───────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = { page, limit: PAGE_SIZE };
        if (filter.platform) params.platform = filter.platform;
        if (filter.status)   params.status   = filter.status;
        if (filter.search)   params.search   = filter.search;
        if (filter.tag)      params.tag      = filter.tag;
        const { data } = await crmAPI.list(params);
        setCustomers(data.data || [], data.pagination?.total || 0);
      } catch (err) {
        if (err?.response?.status === 403) {
          setBlocked(err.response.data || {});
          setCustomers([], 0);
        } else {
          toast.error(t("errorGeneric"));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filter, page]);

  // ── Fetch stats once ──────────────────────────────────────────────
  useEffect(() => {
    crmAPI.stats().then((r) => setStats(r.data.data)).catch((err) => {
      if (err?.response?.status === 403) setBlocked(err.response.data || {});
    });
  }, []);

  useEffect(() => {
    if (!selected?._id) return;
    setTimelineLoading(true);
    crmAPI.timeline(selected._id)
      .then((r) => setTimeline(r.data.data || []))
      .catch(() => setTimeline([]))
      .finally(() => setTimelineLoading(false));
  }, [selected?._id]);

  // ── Save edit ─────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!selected || saving) return;
    setSaving(true);
    try {
      await crmAPI.update(selected._id, editData);
      updateCustomer(selected._id, editData);
      setSelected({ ...selected, ...editData });
      setEditMode(false);
      toast.success(t("savedSuccess"));
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (blocked) {
    return (
      <div className="card p-8 text-center max-w-xl mx-auto mt-10">
        <Lock className="mx-auto text-amber-500 mb-4" size={42} />
        <h1 className="text-xl font-bold mb-2">الميزة غير متاحة في باقتك</h1>
        <p className="text-sm text-dark-500 mb-5">
          {blocked.error || "تحتاج باقة تحتوي على خدمة CRM للوصول إلى هذه الصفحة."}
        </p>
        <Link to="/dashboard/billing" className="btn-primary inline-flex">
          عرض الباقات
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-in">
      {/* Stats row */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "إجمالي العملاء", val: stats.total,             color: "text-primary-500" },
            { label: "نشط",            val: stats.active,   color: "text-green-500" },
            { label: "تحوّل",          val: stats.converted, color: "text-amber-500" },
            { label: "معدل التحويل",    val: `${stats.conversionRate || 0}%`, color: "text-blue-500" },
          ].map((s) => (
            <div key={s.label} className="card p-4 text-center">
              <p className={clsx("text-2xl font-bold", s.color)}>{s.val ?? 0}</p>
              <p className="text-xs text-dark-400 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div className="card p-3 flex flex-wrap gap-2 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-dark-400" />
          <input
            className="input ps-8 py-2 text-sm"
            placeholder={t("search")}
            value={filter.search}
            onChange={(e) => setFilter({ search: e.target.value })}
          />
        </div>
        {/* Platform filter */}
        <div className="flex gap-1">
          {PLATFORMS.map((p) => (
            <button
              key={p}
              onClick={() => setFilter({ platform: p })}
              className={clsx("badge cursor-pointer", filter.platform === p ? "badge-green" : "badge-gray")}
            >
              {p || "الكل"}
            </button>
          ))}
        </div>
        {/* Status filter */}
        <select
          value={filter.status}
          onChange={(e) => setFilter({ status: e.target.value })}
          className="input py-2 w-auto text-sm"
        >
          <option value="">كل الحالات</option>
          {STATUSES.filter(Boolean).map((s) => (
            <option key={s} value={s}>{t(s)}</option>
          ))}
        </select>
        <span className="text-sm text-dark-400 ms-auto">{total} عميل</span>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-dark-100 dark:border-dark-800 text-dark-500 text-xs">
                <th className="text-start p-4 font-medium">العميل</th>
                <th className="text-start p-4 font-medium">المنصة</th>
                <th className="text-start p-4 font-medium">رقم الهاتف</th>
                <th className="text-start p-4 font-medium">الحالة</th>
                <th className="text-start p-4 font-medium">التصنيفات</th>
                <th className="text-start p-4 font-medium">آخر تواصل</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-100 dark:divide-dark-800">
              {loading && (
                <tr>
                  <td colSpan={7} className="py-10 text-center">
                    <Spinner className="mx-auto" />
                  </td>
                </tr>
              )}
              {!loading && customers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-dark-400">
                    {t("noData")}
                  </td>
                </tr>
              )}
              {customers.map((c) => (
                <tr
                  key={c._id}
                  className="hover:bg-dark-50 dark:hover:bg-dark-800/40 transition-colors cursor-pointer"
                  onClick={() => { setSelected(c); setEditData({ tags: c.tags, notes: c.notes, status: c.status }); setEditMode(false); }}
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={c.displayName || c.phoneNumber || "?"} size={34} />
                      <div>
                        <p className="font-medium">{c.displayName || "—"}</p>
                        <p className="text-xs text-dark-400">{c.email || ""}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <PlatformIcon platform={c.platform} size={15} />
                  </td>
                  <td className="p-4 text-dark-500 font-mono text-xs">{c.phoneNumber || "—"}</td>
                  <td className="p-4"><StatusBadge status={c.status} /></td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {(c.tags || []).slice(0, 3).map((tag) => (
                        <span key={tag} className="badge-gray">{tag}</span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4 text-dark-400 text-xs">
                    {c.lastContactAt ? format(new Date(c.lastContactAt), "dd/MM/yyyy") : "—"}
                  </td>
                  <td className="p-4">
                    <button className="btn-ghost p-1.5">
                      <Edit2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 p-4 border-t border-dark-100 dark:border-dark-800">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="btn-ghost p-2 disabled:opacity-30"
            >
              <ChevronRight size={16} />
            </button>
            <span className="text-sm text-dark-500">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="btn-ghost p-2 disabled:opacity-30"
            >
              <ChevronLeft size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Customer detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.displayName || "تفاصيل العميل"}
        footer={
          editMode ? (
            <>
              <button onClick={() => setEditMode(false)} className="btn-secondary btn-sm">إلغاء</button>
              <button onClick={handleSave} className="btn-primary btn-sm" disabled={saving}>
                {saving ? <Spinner size="sm" /> : t("save")}
              </button>
            </>
          ) : (
            <button onClick={() => setEditMode(true)} className="btn-secondary btn-sm gap-1.5">
              <Edit2 size={13} /> تعديل
            </button>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={selected.displayName || "?"} size={50} />
              <div>
                <p className="font-semibold">{selected.displayName}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <PlatformIcon platform={selected.platform} size={13} />
                  <span className="text-xs text-dark-400">{selected.platform}</span>
                </div>
              </div>
            </div>
            {selected.phoneNumber && (
              <InfoRow icon={Phone} label="الهاتف" value={selected.phoneNumber} />
            )}
            {/* Status */}
            <div>
              <label className="input-label">الحالة</label>
              {editMode ? (
                <select
                  value={editData.status || ""}
                  onChange={(e) => setEditData((d) => ({ ...d, status: e.target.value }))}
                  className="input py-2 text-sm"
                >
                  {["active", "inactive", "converted"].map((s) => (
                    <option key={s} value={s}>{t(s)}</option>
                  ))}
                </select>
              ) : (
                <StatusBadge status={selected.status} />
              )}
            </div>
            {/* Tags */}
            <div>
              <label className="input-label">التصنيفات</label>
              {editMode ? (
                <input
                  className="input"
                  value={(editData.tags || []).join(", ")}
                  onChange={(e) =>
                    setEditData((d) => ({ ...d, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) }))
                  }
                  placeholder="VIP, مهم, عميل قديم"
                />
              ) : (
                <div className="flex flex-wrap gap-1">
                  {(selected.tags || []).map((tag) => (
                    <span key={tag} className="badge-gray">{tag}</span>
                  ))}
                  {!selected.tags?.length && <span className="text-dark-400 text-sm">—</span>}
                </div>
              )}
            </div>
            {/* Notes */}
            <div>
              <label className="input-label">ملاحظات</label>
              {editMode ? (
                <textarea
                  className="input resize-none"
                  rows={3}
                  value={editData.notes || ""}
                  onChange={(e) => setEditData((d) => ({ ...d, notes: e.target.value }))}
                />
              ) : (
                <p className="text-sm text-dark-600 dark:text-dark-400">{selected.notes || "—"}</p>
              )}
            </div>
            <div>
              <label className="input-label">سجل النشاط</label>
              <div className="space-y-2 max-h-56 overflow-y-auto rounded-xl border border-dark-100 dark:border-dark-800 p-2">
                {timelineLoading ? (
                  <div className="flex justify-center py-6"><Spinner /></div>
                ) : timeline.length === 0 ? (
                  <p className="text-sm text-dark-400 text-center py-4">لا يوجد نشاط بعد</p>
                ) : timeline.slice(0, 12).map((event, index) => (
                  <div key={`${event.type}-${event.at}-${index}`} className="flex gap-2 rounded-lg p-2 bg-dark-50 dark:bg-dark-800/60">
                    <Clock3 size={14} className="text-primary-500 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{event.title}</p>
                      {event.body && <p className="text-xs text-dark-500 mt-1 truncate">{event.body}</p>}
                      <p className="text-[11px] text-dark-400 mt-1">
                        {event.at ? new Date(event.at).toLocaleString("ar-SY") : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Icon size={14} className="text-dark-400 shrink-0" />
      <span className="text-dark-400">{label}:</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
