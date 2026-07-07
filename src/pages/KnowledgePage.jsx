import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BookOpen, Plus, RefreshCw, Trash2 } from "lucide-react";
import { knowledgeAPI } from "../services/api.js";
import { Empty, Spinner } from "../components/ui/index.jsx";

export default function KnowledgePage() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", type: "manual", content: "" });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await knowledgeAPI.list({ limit: 100 });
      setSources(data.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || "تعذر تحميل قاعدة المعرفة");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async () => {
    if (!form.title.trim() || !form.content.trim() || saving) return;
    setSaving(true);
    try {
      const { data } = await knowledgeAPI.create(form);
      setSources((list) => [data.data, ...list]);
      setForm({ title: "", type: "manual", content: "" });
      toast.success("تمت إضافة المعرفة");
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || "تعذر حفظ المعرفة");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    try {
      await knowledgeAPI.remove(id);
      setSources((list) => list.filter((source) => source._id !== id));
      toast.success("تم الحذف");
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || "تعذر حذف المصدر");
    }
  };

  return (
    <div className="grid xl:grid-cols-[420px_1fr] gap-5 animate-in">
      <section className="card p-5 h-fit">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen size={18} className="text-primary-500" />
          <h1 className="font-bold text-lg">قاعدة المعرفة</h1>
        </div>
        <div className="space-y-3">
          <div>
            <label className="input-label">العنوان</label>
            <input className="input" value={form.title} onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))} />
          </div>
          <div>
            <label className="input-label">النوع</label>
            <select className="input" value={form.type} onChange={(e) => setForm((s) => ({ ...s, type: e.target.value }))}>
              <option value="manual">معلومة عامة</option>
              <option value="faq">سؤال شائع</option>
              <option value="product">منتج</option>
              <option value="policy">سياسة</option>
            </select>
          </div>
          <div>
            <label className="input-label">المحتوى</label>
            <textarea
              className="input min-h-[220px] resize-y"
              value={form.content}
              onChange={(e) => setForm((s) => ({ ...s, content: e.target.value }))}
              placeholder="أضف أسعار المنتجات، سياسة التوصيل، الأسئلة الشائعة، أو أي معلومة يجب أن يعتمد عليها الذكاء الاصطناعي."
            />
          </div>
          <button onClick={create} disabled={saving || !form.title.trim() || !form.content.trim()} className="btn-primary w-full justify-center gap-1.5">
            {saving ? <Spinner size="sm" /> : <Plus size={15} />}
            إضافة للمعرفة
          </button>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="p-4 border-b border-dark-100 dark:border-dark-800 flex items-center justify-between">
          <div>
            <h2 className="font-semibold">مصادر المعرفة</h2>
            <p className="text-xs text-dark-400">يستخدمها AI عند اقتراح الردود.</p>
          </div>
          <button onClick={load} className="btn-secondary btn-sm gap-1.5">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            تحديث
          </button>
        </div>
        {loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : sources.length === 0 ? (
          <Empty icon={BookOpen} title="لا توجد مصادر معرفة" description="ابدأ بإضافة المنتجات والأسعار والسياسات والأسئلة الشائعة." />
        ) : (
          <div className="divide-y divide-dark-100 dark:divide-dark-800">
            {sources.map((source) => (
              <article key={source._id} className="p-4 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600">
                  <BookOpen size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold truncate">{source.title}</h3>
                    <span className="badge-gray">{source.type}</span>
                    {!source.isActive && <span className="badge-gray">معطل</span>}
                  </div>
                  <p className="text-xs text-dark-400 mt-1">{source.chunks?.length || 0} قطعة معرفة</p>
                  <p className="text-sm text-dark-500 mt-2 line-clamp-2">{source.chunks?.[0]?.text}</p>
                </div>
                <button onClick={() => remove(source._id)} className="btn-ghost p-2 text-red-500">
                  <Trash2 size={15} />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
