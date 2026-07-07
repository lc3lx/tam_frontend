import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import clsx from "clsx";
import { format } from "date-fns";
import {
  Megaphone, Plus, Send, Clock, CheckCircle, XCircle,
  ArrowLeft, Upload, FileText, Users, Target,
  Calendar, Eye, Trash2, X, RefreshCw, ChevronRight,
  MessageSquare, AlertCircle, Loader2,
} from "lucide-react";
import { campaignAPI, broadcastAPI, whatsappAPI, uploadAPI } from "../services/api.js";
import { Spinner, Empty, Modal } from "../components/ui/index.jsx";

const STATUS_MAP = {
  draft:     { label: "مسودة", color: "badge-gray", icon: FileText },
  scheduled: { label: "مجدولة", color: "badge-blue", icon: Clock },
  sending:   { label: "جاري الإرسال", color: "badge-yellow", icon: Loader2 },
  completed: { label: "مكتملة", color: "badge-green", icon: CheckCircle },
  failed:    { label: "فشلت", color: "badge-red", icon: XCircle },
  cancelled: { label: "ملغية", color: "badge-gray", icon: X },
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [view, setView] = useState("list"); // list | create | detail
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const { data } = await campaignAPI.list(params);
      setCampaigns(data.data || []);
    } catch {
      toast.error("فشل في جلب الحملات");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { loadCampaigns(); }, [loadCampaigns]);

  const openDetail = async (id) => {
    try {
      const { data } = await campaignAPI.get(id);
      setSelectedCampaign(data.data);
      setView("detail");
    } catch {
      toast.error("فشل في جلب التفاصيل");
    }
  };

  if (view === "create") {
    return <CreateCampaignWizard onBack={() => { setView("list"); loadCampaigns(); }} />;
  }

  if (view === "detail" && selectedCampaign) {
    return (
      <CampaignDetail
        campaign={selectedCampaign}
        onBack={() => { setView("list"); loadCampaigns(); }}
        onRefresh={async () => {
          const { data } = await campaignAPI.get(selectedCampaign._id);
          setSelectedCampaign(data.data);
        }}
      />
    );
  }

  return (
    <div className="space-y-5 animate-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-primary-500 font-semibold">حملات واتساب</p>
          <h1 className="text-2xl font-bold mt-1">الحملات الإعلانية</h1>
        </div>
        <button onClick={() => setView("create")} className="btn-primary gap-1.5">
          <Plus size={16} />
          حملة جديدة
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {["", "draft", "scheduled", "sending", "completed", "failed"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={clsx(
              "badge cursor-pointer transition-colors",
              statusFilter === s ? "badge-green" : "badge-gray"
            )}
          >
            {s ? STATUS_MAP[s]?.label : "الكل"}
          </button>
        ))}
      </div>

      {/* Campaigns list */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : campaigns.length === 0 ? (
          <Empty icon={Megaphone} title="لا توجد حملات" description="أنشئ أول حملة واتساب لبدء الإرسال الجماعي" />
        ) : (
          <div className="divide-y divide-dark-100 dark:divide-dark-800">
            {campaigns.map((c) => {
              const st = STATUS_MAP[c.status] || STATUS_MAP.draft;
              const StIcon = st.icon;
              return (
                <div
                  key={c._id}
                  onClick={() => openDetail(c._id)}
                  className="flex items-center gap-4 p-4 hover:bg-dark-50 dark:hover:bg-dark-800/60 cursor-pointer transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center">
                    <Megaphone size={18} className="text-primary-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{c.name}</p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-dark-400">
                      <span>{c.type === "template" ? "قالب Meta" : "رسالة نصية"}</span>
                      <span>•</span>
                      <span>{c.stats?.total || 0} مستلم</span>
                    </div>
                  </div>
                  <div className="text-end shrink-0 space-y-1">
                    <span className={clsx("badge gap-1", st.color)}>
                      <StIcon size={11} className={c.status === "sending" ? "animate-spin" : ""} />
                      {st.label}
                    </span>
                    <p className="text-[10px] text-dark-400">
                      {c.createdAt ? format(new Date(c.createdAt), "yyyy/MM/dd") : ""}
                    </p>
                  </div>
                  {c.status === "completed" && (
                    <div className="flex gap-3 text-xs text-dark-400 shrink-0">
                      <span className="text-green-500">{c.stats?.sent || 0} ✓</span>
                      <span className="text-red-500">{c.stats?.failed || 0} ✗</span>
                    </div>
                  )}
                  <ChevronRight size={16} className="text-dark-300" />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════
// Create Campaign Wizard
// ════════════════════════════════════════════════════════════════════════

function CreateCampaignWizard({ onBack }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    type: "text",
    message: "",
    templateName: "",
    templateLang: "ar",
    templateParams: [],
    templatePreview: null,
    mediaUrl: "",
    mediaType: null,
    targetType: "all_customers",
    targetPhones: "",
    targetTags: [],
    targetPlatform: "WhatsApp",
    scheduleType: "immediate",
    scheduledAt: "",
  });
  const [templates, setTemplates] = useState([]);
  const [loadingTpl, setLoadingTpl] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [stats, setStats] = useState(null);

  // Load broadcast stats (daily limit)
  useEffect(() => {
    broadcastAPI.stats().then(({ data }) => setStats(data.data)).catch(() => {});
  }, []);

  // Load WhatsApp templates when type=template
  useEffect(() => {
    if (form.type === "template" && templates.length === 0) {
      setLoadingTpl(true);
      whatsappAPI.templates()
        .then(({ data }) => setTemplates(data.data || []))
        .catch(() => toast.error("فشل في جلب القوالب"))
        .finally(() => setLoadingTpl(false));
    }
  }, [form.type]);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const uploadTemplateMedia = async (file) => {
    if (!file) return;
    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append("media", file);
      const { data } = await uploadAPI.media(formData);
      update("mediaUrl", data.mediaUrl || data.imageUrl);
      toast.success("تم رفع الوسيط");
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل رفع الوسيط");
    } finally {
      setUploadingMedia(false);
    }
  };

  const selectTemplate = (tpl) => {
    const bodyComp = tpl.components?.find((c) => c.type === "BODY");
    const headerComp = tpl.components?.find((c) => c.type === "HEADER");
    const footerComp = tpl.components?.find((c) => c.type === "FOOTER");
    const buttonsComp = tpl.components?.find((c) => c.type === "BUTTONS");

    // Count body parameters
    const bodyText = bodyComp?.text || "";
    const paramCount = (bodyText.match(/\{\{(\d+)\}\}/g) || []).length;

    update("templateName", tpl.name);
    update("templateLang", tpl.language || "ar");
    update("templateParams", new Array(paramCount).fill(""));
    update("templatePreview", {
      headerText: headerComp?.text || null,
      bodyText,
      footerText: footerComp?.text || null,
      buttons: buttonsComp?.buttons?.map((b) => ({ text: b.text, type: b.type })) || [],
    });
    if (headerComp?.format === "IMAGE") update("mediaType", "image");
    else if (headerComp?.format === "VIDEO") update("mediaType", "video");
    else if (headerComp?.format === "DOCUMENT") update("mediaType", "document");
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        targetPhones: form.targetType === "manual"
          ? form.targetPhones.split(/[\n,;]+/).map((p) => p.trim()).filter(Boolean)
          : [],
      };
      const { data } = await campaignAPI.create(payload);
      const id = data.data._id;

      // Auto-send
      await campaignAPI.send(id);
      toast.success("تم بدء الحملة بنجاح! 🚀");
      onBack();
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل في إنشاء الحملة");
    } finally {
      setSubmitting(false);
    }
  };

  const saveDraft = async () => {
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        targetPhones: form.targetType === "manual"
          ? form.targetPhones.split(/[\n,;]+/).map((p) => p.trim()).filter(Boolean)
          : [],
      };
      await campaignAPI.create(payload);
      toast.success("تم حفظ المسودة");
      onBack();
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل في الحفظ");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-in">
      {/* Header */}
      <button onClick={onBack} className="btn-ghost gap-1.5 text-dark-400 text-sm">
        <ArrowLeft size={16} />
        العودة للحملات
      </button>

      <h1 className="text-2xl font-bold">حملة واتساب جديدة</h1>

      {/* Steps indicator */}
      <div className="flex gap-2">
        {[
          { n: 1, label: "الرسالة", icon: MessageSquare },
          { n: 2, label: "الجمهور", icon: Users },
          { n: 3, label: "الجدولة", icon: Calendar },
          { n: 4, label: "المراجعة", icon: Eye },
        ].map(({ n, label, icon: Icon }) => (
          <button
            key={n}
            onClick={() => n <= step && setStep(n)}
            className={clsx(
              "flex-1 p-3 rounded-xl border transition-all flex items-center gap-2",
              step === n
                ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300"
                : step > n
                ? "border-green-400 bg-green-50 dark:bg-green-900/20 text-green-600"
                : "border-dark-200 dark:border-dark-700 text-dark-400"
            )}
          >
            <Icon size={16} />
            <span className="text-sm font-medium hidden sm:inline">{label}</span>
            <span className="text-xs font-bold sm:hidden">{n}</span>
          </button>
        ))}
      </div>

      {/* Step content */}
      <div className="card p-6 space-y-5">
        {step === 1 && (
          <>
            <div>
              <label className="input-label">اسم الحملة</label>
              <input className="input" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="مثال: حملة عروض الصيف" />
            </div>

            <div>
              <label className="input-label">نوع الرسالة</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { val: "text", label: "رسالة نصية", desc: "رسالة عادية بدون قالب", icon: MessageSquare },
                  { val: "template", label: "قالب Meta", desc: "قالب معتمد من واتساب", icon: FileText },
                ].map(({ val, label, desc, icon: Icon }) => (
                  <button
                    key={val}
                    onClick={() => update("type", val)}
                    className={clsx(
                      "border rounded-xl p-4 text-start transition-all",
                      form.type === val
                        ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                        : "border-dark-200 dark:border-dark-700 hover:bg-dark-50 dark:hover:bg-dark-800"
                    )}
                  >
                    <Icon size={20} className="text-primary-500 mb-2" />
                    <p className="font-semibold text-sm">{label}</p>
                    <p className="text-xs text-dark-400 mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {form.type === "text" ? (
              <div>
                <label className="input-label">نص الرسالة</label>
                <textarea
                  className="input min-h-[120px] resize-none"
                  value={form.message}
                  onChange={(e) => update("message", e.target.value)}
                  placeholder="اكتب رسالتك هنا..."
                />
                <p className="text-xs text-dark-400 mt-1">{form.message.length} حرف</p>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="input-label">اختر القالب</label>
                {loadingTpl ? (
                  <div className="flex justify-center py-6"><Spinner /></div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {templates.filter((t) => t.status === "APPROVED").map((tpl) => (
                      <button
                        key={`${tpl.name}-${tpl.language}`}
                        onClick={() => selectTemplate(tpl)}
                        className={clsx(
                          "w-full text-start p-3 rounded-lg border transition-all",
                          form.templateName === tpl.name
                            ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                            : "border-dark-200 dark:border-dark-700 hover:bg-dark-50 dark:hover:bg-dark-800"
                        )}
                      >
                        <p className="font-medium text-sm">{tpl.name}</p>
                        <p className="text-xs text-dark-400 mt-0.5">{tpl.language} • {tpl.status}</p>
                      </button>
                    ))}
                    {templates.filter((t) => t.status === "APPROVED").length === 0 && (
                      <p className="text-sm text-dark-400 text-center py-4">لا توجد قوالب معتمدة</p>
                    )}
                  </div>
                )}

                {/* Template preview + params */}
                {form.templatePreview && (
                  <div className="bg-dark-50 dark:bg-dark-800 rounded-xl p-4 space-y-2">
                    <p className="text-xs text-primary-500 font-semibold">معاينة القالب</p>
                    {form.templatePreview.headerText && (
                      <p className="font-bold text-sm">{form.templatePreview.headerText}</p>
                    )}
                    <p className="text-sm whitespace-pre-wrap">{form.templatePreview.bodyText}</p>
                    {form.templatePreview.footerText && (
                      <p className="text-xs text-dark-400">{form.templatePreview.footerText}</p>
                    )}
                    {form.templatePreview.buttons?.length > 0 && (
                      <div className="flex gap-2 pt-1">
                        {form.templatePreview.buttons.map((b, i) => (
                          <span key={i} className="badge badge-blue text-xs">{b.text}</span>
                        ))}
                      </div>
                    )}

                    {/* Parameters */}
                    {form.templateParams.length > 0 && (
                      <div className="pt-2 border-t border-dark-200 dark:border-dark-700 space-y-2">
                        <p className="text-xs text-dark-400 font-semibold">المتغيرات ({form.templateParams.length})</p>
                        {form.templateParams.map((p, i) => (
                          <input
                            key={i}
                            className="input"
                            placeholder={`{{${i + 1}}} — مثال: اسم العميل`}
                            value={p}
                            onChange={(e) => {
                              const params = [...form.templateParams];
                              params[i] = e.target.value;
                              update("templateParams", params);
                            }}
                          />
                        ))}
                      </div>
                    )}

                    {form.mediaType && (
                      <div className="pt-2 border-t border-dark-200 dark:border-dark-700 space-y-2">
                        <p className="text-xs text-dark-400 font-semibold">وسيط رأس القالب ({form.mediaType})</p>
                        <div className="flex gap-2">
                          <input
                            className="input"
                            value={form.mediaUrl}
                            onChange={(e) => update("mediaUrl", e.target.value)}
                            placeholder="https://example.com/media"
                            dir="ltr"
                          />
                          <label className="btn-secondary px-3 shrink-0">
                            {uploadingMedia ? <Spinner size="sm" /> : <Upload size={14} />}
                            <input
                              type="file"
                              className="hidden"
                              accept={form.mediaType === "image" ? "image/*" : form.mediaType === "video" ? "video/*" : "*/*"}
                              onChange={(e) => uploadTemplateMedia(e.target.files?.[0])}
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={() => setStep(2)}
                disabled={!form.name || (form.type === "text" ? !form.message : !form.templateName)}
                className="btn-primary gap-1.5"
              >
                التالي <ChevronRight size={16} />
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <label className="input-label">الجمهور المستهدف</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { val: "all_customers", label: "جميع العملاء", icon: Users },
                { val: "active_customers", label: "العملاء النشطين", icon: Target },
                { val: "by_tags", label: "حسب التصنيف", icon: FileText },
                { val: "by_platform", label: "حسب المنصة", icon: MessageSquare },
                { val: "manual", label: "أرقام يدوية", icon: Upload },
              ].map(({ val, label, icon: Icon }) => (
                <button
                  key={val}
                  onClick={() => update("targetType", val)}
                  className={clsx(
                    "border rounded-xl p-4 text-start flex items-center gap-3 transition-all",
                    form.targetType === val
                      ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                      : "border-dark-200 dark:border-dark-700 hover:bg-dark-50 dark:hover:bg-dark-800"
                  )}
                >
                  <Icon size={18} className="text-primary-500" />
                  <span className="font-medium text-sm">{label}</span>
                </button>
              ))}
            </div>

            {form.targetType === "manual" && (
              <div>
                <label className="input-label">الأرقام (رقم بكل سطر أو مفصولة بفواصل)</label>
                <textarea
                  className="input min-h-[120px] resize-none font-mono text-sm"
                  value={form.targetPhones}
                  onChange={(e) => update("targetPhones", e.target.value)}
                  placeholder={"966501234567\n961701234567\n961381234567"}
                  dir="ltr"
                />
                <p className="text-xs text-dark-400 mt-1">
                  {form.targetPhones.split(/[\n,;]+/).filter((p) => p.trim()).length} أرقام
                </p>
              </div>
            )}

            {form.targetType === "by_tags" && (
              <div>
                <label className="input-label">التصنيفات (مفصولة بفواصل)</label>
                <input
                  className="input"
                  value={form.targetTags.join(", ")}
                  onChange={(e) => update("targetTags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))}
                  placeholder="VIP, عميل جديد, دعم تقني"
                />
              </div>
            )}

            {form.targetType === "by_platform" && (
              <div>
                <label className="input-label">المنصة</label>
                <select
                  className="input"
                  value={form.targetPlatform || "WhatsApp"}
                  onChange={(e) => update("targetPlatform", e.target.value)}
                >
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Facebook">Facebook</option>
                  <option value="Instagram">Instagram</option>
                </select>
              </div>
            )}

            <div className="flex justify-between">
              <button onClick={() => setStep(1)} className="btn-secondary gap-1.5">
                <ArrowLeft size={16} /> السابق
              </button>
              <button onClick={() => setStep(3)} className="btn-primary gap-1.5">
                التالي <ChevronRight size={16} />
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <label className="input-label">توقيت الإرسال</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => update("scheduleType", "immediate")}
                className={clsx(
                  "border rounded-xl p-4 text-start flex items-center gap-3 transition-all",
                  form.scheduleType === "immediate"
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                    : "border-dark-200 dark:border-dark-700"
                )}
              >
                <Send size={18} className="text-primary-500" />
                <div>
                  <p className="font-semibold text-sm">إرسال فوري</p>
                  <p className="text-xs text-dark-400">ابدأ الإرسال الآن</p>
                </div>
              </button>
              <button
                onClick={() => update("scheduleType", "scheduled")}
                className={clsx(
                  "border rounded-xl p-4 text-start flex items-center gap-3 transition-all",
                  form.scheduleType === "scheduled"
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                    : "border-dark-200 dark:border-dark-700"
                )}
              >
                <Calendar size={18} className="text-primary-500" />
                <div>
                  <p className="font-semibold text-sm">جدولة</p>
                  <p className="text-xs text-dark-400">اختر تاريخ ووقت</p>
                </div>
              </button>
            </div>

            {form.scheduleType === "scheduled" && (
              <div>
                <label className="input-label">تاريخ ووقت الإرسال</label>
                <input
                  type="datetime-local"
                  className="input"
                  value={form.scheduledAt}
                  onChange={(e) => update("scheduledAt", e.target.value)}
                />
              </div>
            )}

            {stats && (
              <div className="bg-dark-50 dark:bg-dark-800 rounded-xl p-4 flex items-center gap-3">
                <AlertCircle size={18} className="text-amber-500 shrink-0" />
                <div>
                  <p className="text-sm font-medium">الحد اليومي</p>
                  <p className="text-xs text-dark-400">
                    أرسلت اليوم: {stats.sentToday} / {stats.limit} — المتبقي: {stats.remaining}
                  </p>
                </div>
              </div>
            )}

            <div className="flex justify-between">
              <button onClick={() => setStep(2)} className="btn-secondary gap-1.5">
                <ArrowLeft size={16} /> السابق
              </button>
              <button onClick={() => setStep(4)} className="btn-primary gap-1.5">
                التالي <ChevronRight size={16} />
              </button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h3 className="font-bold text-lg">مراجعة الحملة</h3>

            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b border-dark-100 dark:border-dark-800">
                <span className="text-sm text-dark-400">اسم الحملة</span>
                <span className="text-sm font-medium">{form.name}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-dark-100 dark:border-dark-800">
                <span className="text-sm text-dark-400">النوع</span>
                <span className="text-sm font-medium">{form.type === "template" ? `قالب: ${form.templateName}` : "رسالة نصية"}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-dark-100 dark:border-dark-800">
                <span className="text-sm text-dark-400">الجمهور</span>
                <span className="text-sm font-medium">
                  {form.targetType === "all_customers" ? "جميع العملاء" :
                   form.targetType === "active_customers" ? "العملاء النشطين" :
                   form.targetType === "by_tags" ? `تصنيفات: ${form.targetTags.join(", ")}` :
                   form.targetType === "by_platform" ? `منصة: ${form.targetPlatform || "WhatsApp"}` :
                   `${form.targetPhones.split(/[\n,;]+/).filter((p) => p.trim()).length} رقم يدوي`}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-dark-100 dark:border-dark-800">
                <span className="text-sm text-dark-400">التوقيت</span>
                <span className="text-sm font-medium">
                  {form.scheduleType === "immediate" ? "فوري" : `مجدول: ${form.scheduledAt}`}
                </span>
              </div>
            </div>

            {/* Message preview */}
            {form.type === "text" && (
              <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4">
                <p className="text-xs text-green-600 font-semibold mb-2">معاينة الرسالة</p>
                <p className="text-sm whitespace-pre-wrap">{form.message}</p>
              </div>
            )}

            <div className="flex justify-between">
              <button onClick={() => setStep(3)} className="btn-secondary gap-1.5">
                <ArrowLeft size={16} /> السابق
              </button>
              <div className="flex gap-2">
                <button onClick={saveDraft} disabled={submitting} className="btn-secondary gap-1.5">
                  <FileText size={14} />
                  حفظ كمسودة
                </button>
                <button onClick={handleSubmit} disabled={submitting} className="btn-primary gap-1.5">
                  {submitting ? <Spinner size="sm" /> : <Send size={14} />}
                  ابدأ الحملة
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════
// Campaign Detail
// ════════════════════════════════════════════════════════════════════════

function CampaignDetail({ campaign, onBack, onRefresh }) {
  const [deleting, setDeleting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const st = STATUS_MAP[campaign.status] || STATUS_MAP.draft;

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await campaignAPI.cancel(campaign._id);
      toast.success("تم إلغاء الحملة");
      onBack();
    } catch {
      toast.error("فشل في الإلغاء");
    } finally {
      setCancelling(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("هل تريد حذف هذه الحملة؟")) return;
    setDeleting(true);
    try {
      await campaignAPI.remove(campaign._id);
      toast.success("تم حذف الحملة");
      onBack();
    } catch {
      toast.error("فشل في الحذف");
    } finally {
      setDeleting(false);
    }
  };

  const totalSent = campaign.stats?.sent || 0;
  const totalFailed = campaign.stats?.failed || 0;
  const totalPending = campaign.stats?.pending || 0;
  const total = campaign.stats?.total || 1;
  const progress = Math.round(((totalSent + totalFailed) / total) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-in">
      <button onClick={onBack} className="btn-ghost gap-1.5 text-dark-400 text-sm">
        <ArrowLeft size={16} />
        العودة
      </button>

      {/* Header */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold">{campaign.name}</h1>
          <span className={clsx("badge gap-1", st.color)}>
            <st.icon size={11} />
            {st.label}
          </span>
        </div>

        {/* Progress bar */}
        {(campaign.status === "sending" || campaign.status === "completed") && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-dark-400">
              <span>{progress}% مكتمل</span>
              <span>{totalSent + totalFailed} / {total}</span>
            </div>
            <div className="w-full h-2 bg-dark-100 dark:bg-dark-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary-500 to-green-500 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "الإجمالي", value: total, color: "text-dark-600 dark:text-dark-300" },
          { label: "أُرسلت", value: totalSent, color: "text-green-500" },
          { label: "فشلت", value: totalFailed, color: "text-red-500" },
          { label: "بالانتظار", value: totalPending, color: "text-amber-500" },
        ].map(({ label, value, color }) => (
          <div key={label} className="card p-4 text-center">
            <p className={clsx("text-2xl font-bold", color)}>{value}</p>
            <p className="text-xs text-dark-400 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Info */}
      <div className="card p-5 space-y-3">
        <h3 className="font-semibold">تفاصيل الحملة</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-dark-400">النوع:</span> {campaign.type === "template" ? `قالب: ${campaign.templateName}` : "نص"}</div>
          <div><span className="text-dark-400">الجمهور:</span> {campaign.targetType}</div>
          <div><span className="text-dark-400">أُنشئت:</span> {campaign.createdAt ? format(new Date(campaign.createdAt), "yyyy/MM/dd HH:mm") : "-"}</div>
          <div><span className="text-dark-400">بدأت:</span> {campaign.startedAt ? format(new Date(campaign.startedAt), "yyyy/MM/dd HH:mm") : "-"}</div>
        </div>

        {campaign.type === "text" && campaign.message && (
          <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3 mt-3">
            <p className="text-xs text-green-600 font-semibold mb-1">الرسالة</p>
            <p className="text-sm whitespace-pre-wrap">{campaign.message}</p>
          </div>
        )}
      </div>

      {campaign.recipients?.length > 0 && (
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-dark-100 dark:border-dark-800 flex items-center justify-between">
            <h3 className="font-semibold">المستلمون</h3>
            <span className="text-xs text-dark-400">{campaign.recipients.length} رقم</span>
          </div>
          <div className="max-h-80 overflow-auto divide-y divide-dark-100 dark:divide-dark-800">
            {campaign.recipients.slice(0, 100).map((recipient, index) => (
              <div key={`${recipient.phone}-${index}`} className="grid grid-cols-[minmax(0,1fr)_110px] gap-3 p-3 text-sm">
                <span className="font-mono truncate" dir="ltr">{recipient.phone}</span>
                <span className={clsx(
                  "badge justify-center",
                  recipient.status === "failed" ? "badge-red" :
                  recipient.status === "sent" ? "badge-green" :
                  recipient.status === "delivered" ? "badge-blue" :
                  recipient.status === "read" ? "badge-green" :
                  "badge-gray"
                )}>
                  {recipient.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 justify-end">
        {campaign.status === "sending" && (
          <button onClick={onRefresh} className="btn-secondary gap-1.5">
            <RefreshCw size={14} />
            تحديث
          </button>
        )}
        {(campaign.status === "scheduled" || campaign.status === "sending") && (
          <button onClick={handleCancel} disabled={cancelling} className="btn-secondary gap-1.5 text-red-500">
            {cancelling ? <Spinner size="sm" /> : <X size={14} />}
            إلغاء
          </button>
        )}
        {campaign.status === "draft" && (
          <button onClick={handleDelete} disabled={deleting} className="btn-secondary gap-1.5 text-red-500">
            {deleting ? <Spinner size="sm" /> : <Trash2 size={14} />}
            حذف
          </button>
        )}
      </div>
    </div>
  );
}
