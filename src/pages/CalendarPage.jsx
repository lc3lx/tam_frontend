import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { CalendarDays, Clock, Plus } from "lucide-react";
import { postAPI } from "../services/api.js";
import { PlatformIcon, Spinner } from "../components/ui/index.jsx";

const PLATFORMS = ["Facebook", "Instagram", "Twitter", "LinkedIn", "TikTok", "YouTube"];

export default function CalendarPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    content: "",
    platforms: ["Facebook"],
    scheduledAt: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
  });

  const grouped = useMemo(() => {
    return items.reduce((acc, item) => {
      const key = new Date(item.scheduledAt).toLocaleDateString("ar-SY");
      acc[key] = acc[key] || [];
      acc[key].push(item);
      return acc;
    }, {});
  }, [items]);

  const load = () => {
    setLoading(true);
    postAPI.scheduled().then((res) => setItems(res.data || [])).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const togglePlatform = (platform) => {
    setForm((current) => ({
      ...current,
      platforms: current.platforms.includes(platform)
        ? current.platforms.filter((item) => item !== platform)
        : [...current.platforms, platform],
    }));
  };

  const submit = async () => {
    if (!form.content.trim()) return toast.error("اكتب محتوى المنشور");
    if (!form.platforms.length) return toast.error("اختر منصة واحدة على الأقل");
    setSaving(true);
    try {
      await postAPI.schedule(form);
      toast.success("تمت جدولة المنشور");
      setForm((current) => ({ ...current, content: "" }));
      load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل جدولة المنشور");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid xl:grid-cols-[420px_1fr] gap-5 animate-in">
      <section className="card p-5 space-y-4">
        <div>
          <p className="text-sm text-primary-500 font-semibold">تقويم المحتوى</p>
          <h1 className="text-2xl font-bold">جدولة منشور جديد</h1>
        </div>

        <div>
          <label className="input-label">المحتوى</label>
          <textarea
            className="input min-h-[150px] resize-none"
            value={form.content}
            onChange={(e) => setForm((current) => ({ ...current, content: e.target.value }))}
            placeholder="اكتب المنشور..."
          />
        </div>

        <div>
          <label className="input-label">وقت النشر</label>
          <input
            className="input"
            type="datetime-local"
            value={form.scheduledAt}
            onChange={(e) => setForm((current) => ({ ...current, scheduledAt: e.target.value }))}
          />
        </div>

        <div>
          <label className="input-label">المنصات</label>
          <div className="grid grid-cols-2 gap-2">
            {PLATFORMS.map((platform) => (
              <button
                key={platform}
                onClick={() => togglePlatform(platform)}
                className={`border rounded-xl px-3 py-2 flex items-center gap-2 text-sm ${
                  form.platforms.includes(platform)
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                    : "border-dark-200 dark:border-dark-700"
                }`}
              >
                <PlatformIcon platform={platform} size={16} />
                {platform}
              </button>
            ))}
          </div>
        </div>

        <button onClick={submit} disabled={saving} className="btn-primary w-full gap-2">
          {saving ? <Spinner size="sm" /> : <Plus size={16} />}
          جدولة
        </button>
      </section>

      <section className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <CalendarDays size={20} className="text-primary-500" />
          <h2 className="font-semibold">المنشورات المجدولة</h2>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : Object.keys(grouped).length === 0 ? (
          <p className="text-sm text-dark-400 text-center py-16">لا توجد منشورات مجدولة</p>
        ) : (
          <div className="space-y-5">
            {Object.entries(grouped).map(([date, posts]) => (
              <div key={date}>
                <h3 className="text-sm font-semibold text-dark-500 mb-2">{date}</h3>
                <div className="space-y-2">
                  {posts.map((post) => (
                    <div key={post._id} className="rounded-xl border border-dark-100 dark:border-dark-800 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm text-dark-500">
                          <Clock size={14} />
                          {new Date(post.scheduledAt).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" })}
                        </div>
                        <span className="badge badge-blue">{post.status}</span>
                      </div>
                      <p className="mt-2 text-sm leading-6">{post.content}</p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        {(post.platforms || []).map((platform) => (
                          <span key={platform} className="badge badge-gray gap-1">
                            <PlatformIcon platform={platform} size={12} />
                            {platform}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
