import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import clsx from "clsx";
import { format } from "date-fns";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Calendar,
  CheckCircle,
  ChevronRight,
  Eye,
  Globe2,
  Image,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Target,
  Trash2,
  UploadCloud,
  Video,
  Wallet,
  XCircle,
} from "lucide-react";
import { adsAPI, uploadAPI } from "../services/api.js";
import { Empty, Spinner } from "../components/ui/index.jsx";

const API_ROOT = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

const STATUS_MAP = {
  draft: { label: "مسودة", color: "badge-gray", icon: Target },
  pending_review: { label: "قيد المراجعة", color: "badge-yellow", icon: Loader2 },
  active: { label: "نشط", color: "badge-green", icon: CheckCircle },
  paused: { label: "متوقف", color: "badge-blue", icon: Pause },
  completed: { label: "مكتمل", color: "badge-gray", icon: CheckCircle },
  rejected: { label: "مرفوض", color: "badge-red", icon: XCircle },
  error: { label: "خطأ", color: "badge-red", icon: XCircle },
};

const OBJECTIVES = [
  { value: "VIDEO_VIEWS", label: "مشاهدات فيديو" },
  { value: "REACH", label: "وصول" },
  { value: "ENGAGEMENT", label: "تفاعل" },
  { value: "TRAFFIC", label: "زيارات" },
];

const CTA_OPTIONS = [
  { value: "", label: "بدون زر" },
  { value: "LEARN_MORE", label: "اعرف المزيد" },
  { value: "SHOP_NOW", label: "تسوق الآن" },
  { value: "WATCH_MORE", label: "شاهد المزيد" },
  { value: "CONTACT_US", label: "تواصل معنا" },
];

const FALLBACK_COUNTRIES = [
  { code: "SA", name: "Saudi Arabia" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "LB", name: "Lebanon" },
  { code: "SY", name: "Syria" },
  { code: "EG", name: "Egypt" },
  { code: "JO", name: "Jordan" },
];

function mediaUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_ROOT}${url}`;
}

export default function AdsPage() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [view, setView] = useState("list");
  const [selectedAd, setSelectedAd] = useState(null);

  const loadAds = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const { data } = await adsAPI.list(params);
      const rows = data.data || [];
      setAds(platformFilter ? rows.filter((ad) => ad.platform === platformFilter) : rows);
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل في جلب الإعلانات");
    } finally {
      setLoading(false);
    }
  }, [platformFilter, statusFilter]);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const openDetail = async (id) => {
    try {
      const { data } = await adsAPI.get(id);
      setSelectedAd(data.data);
      setView("detail");
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل في جلب تفاصيل الإعلان");
    }
  };

  if (view === "create") {
    return <CreateAdWizard onBack={() => { setView("list"); loadAds(); }} />;
  }

  if (view === "detail" && selectedAd) {
    return (
      <AdDetail
        ad={selectedAd}
        onBack={() => { setView("list"); loadAds(); }}
        onRefresh={async () => {
          const { data } = await adsAPI.get(selectedAd._id);
          setSelectedAd(data.data);
        }}
      />
    );
  }

  return (
    <div className="space-y-5 animate-in">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-primary-500 font-semibold">Facebook / Instagram Ads</p>
          <h1 className="text-2xl font-bold mt-1">إعلانات الفيديو</h1>
        </div>
        <button onClick={() => setView("create")} className="btn-primary gap-1.5">
          <Plus size={16} />
          إعلان جديد
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["", "draft", "pending_review", "active", "paused", "rejected"].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={clsx("badge cursor-pointer", statusFilter === status ? "badge-green" : "badge-gray")}
          >
            {status ? STATUS_MAP[status]?.label : "كل الحالات"}
          </button>
        ))}
        {["", "Facebook", "Instagram", "Both"].map((platform) => (
          <button
            key={platform}
            onClick={() => setPlatformFilter(platform)}
            className={clsx("badge cursor-pointer", platformFilter === platform ? "badge-blue" : "badge-gray")}
          >
            {platform || "كل المنصات"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-14"><Spinner /></div>
      ) : ads.length === 0 ? (
        <div className="card">
          <Empty
            icon={Target}
            title="لا توجد إعلانات"
            description="أنشئ إعلان فيديو جديد واربطه بحسابك الإعلاني على Meta"
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ads.map((ad) => {
            const status = STATUS_MAP[ad.status] || STATUS_MAP.draft;
            const StatusIcon = status.icon;
            return (
              <button
                key={ad._id}
                onClick={() => openDetail(ad._id)}
                className="card overflow-hidden text-start hover:-translate-y-0.5 transition-transform"
              >
                <div className="aspect-video bg-dark-100 dark:bg-dark-900 relative">
                  {ad.thumbnailUrl ? (
                    <img src={mediaUrl(ad.thumbnailUrl)} alt="" className="w-full h-full object-cover" />
                  ) : ad.videoUrl ? (
                    <video src={mediaUrl(ad.videoUrl)} className="w-full h-full object-cover" muted />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Video size={36} className="text-dark-300" />
                    </div>
                  )}
                  <span className={clsx("badge gap-1 absolute top-3 end-3", status.color)}>
                    <StatusIcon size={11} className={ad.status === "pending_review" ? "animate-spin" : ""} />
                    {status.label}
                  </span>
                </div>
                <div className="p-4 space-y-3">
                  <div>
                    <p className="font-semibold truncate">{ad.name}</p>
                    <p className="text-xs text-dark-400 mt-1">
                      {ad.platform} · {OBJECTIVES.find((o) => o.value === ad.objective)?.label || ad.objective}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <Metric label="وصول" value={ad.insights?.reach || 0} />
                    <Metric label="مشاهدات" value={ad.insights?.videoViews || 0} />
                    <Metric label="صرف" value={`$${ad.insights?.spend || 0}`} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-dark-400">
                    <span>{ad.budgetType === "daily" ? "يومي" : "إجمالي"} · {ad.budgetAmount} {ad.currency}</span>
                    <span>{ad.createdAt ? format(new Date(ad.createdAt), "yyyy/MM/dd") : ""}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CreateAdWizard({ onBack }) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [countries, setCountries] = useState(FALLBACK_COUNTRIES);
  const [adAccounts, setAdAccounts] = useState([]);
  const [interestQuery, setInterestQuery] = useState("");
  const [interestResults, setInterestResults] = useState([]);
  const [form, setForm] = useState({
    name: "",
    platform: "Both",
    objective: "VIDEO_VIEWS",
    videoUrl: "",
    thumbnailUrl: "",
    caption: "",
    callToAction: "",
    websiteUrl: "",
    adAccountId: "",
    targeting: {
      countries: ["SA"],
      ageMin: 18,
      ageMax: 65,
      genders: [0],
      interests: [],
      locales: [],
    },
    budgetType: "daily",
    budgetAmount: 10,
    currency: "USD",
    startDate: new Date().toISOString().slice(0, 16),
    endDate: "",
  });

  useEffect(() => {
    adsAPI.countries()
      .then(({ data }) => {
        if (data.data?.length) setCountries(data.data);
      })
      .catch(() => {});
    adsAPI.adAccounts()
      .then(({ data }) => setAdAccounts(data.data || []))
      .catch(() => {});
  }, []);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateTargeting = (key, value) =>
    setForm((current) => ({ ...current, targeting: { ...current.targeting, [key]: value } }));

  const selectedCountries = useMemo(
    () => countries.filter((country) => form.targeting.countries.includes(country.code)),
    [countries, form.targeting.countries]
  );

  const uploadMedia = async (file, field) => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("media", file);
      const { data } = await uploadAPI.media(formData);
      update(field, data.mediaUrl || data.imageUrl);
      toast.success("تم رفع الملف");
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل رفع الملف");
    } finally {
      setUploading(false);
    }
  };

  const searchInterests = async () => {
    if (!interestQuery.trim()) return;
    try {
      const { data } = await adsAPI.interests(interestQuery.trim());
      setInterestResults(data.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل البحث عن الاهتمامات");
    }
  };

  const buildPayload = () => ({
    ...form,
    callToAction: form.callToAction || null,
    endDate: form.endDate || null,
  });

  const saveDraft = async () => {
    setSaving(true);
    try {
      await adsAPI.create(buildPayload());
      toast.success("تم حفظ مسودة الإعلان");
      onBack();
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل حفظ الإعلان");
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    setPublishing(true);
    try {
      const { data } = await adsAPI.create(buildPayload());
      await adsAPI.publish(data.data._id);
      toast.success("تم إرسال الإعلان إلى Meta للمراجعة");
      onBack();
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل نشر الإعلان");
    } finally {
      setPublishing(false);
    }
  };

  const canContinue =
    step === 1 ? form.name.trim() && form.platform && form.objective :
    step === 2 ? form.videoUrl :
    step === 3 ? form.targeting.countries.length > 0 :
    step === 4 ? Number(form.budgetAmount) > 0 && form.startDate :
    true;

  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-in">
      <button onClick={onBack} className="btn-ghost gap-1.5 text-dark-400 text-sm">
        <ArrowLeft size={16} />
        العودة للإعلانات
      </button>

      <div>
        <p className="text-sm text-primary-500 font-semibold">إعلان فيديو جديد</p>
        <h1 className="text-2xl font-bold mt-1">ترويج على فيسبوك وإنستغرام</h1>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {[
          { n: 1, label: "الهدف", icon: Target },
          { n: 2, label: "المحتوى", icon: Video },
          { n: 3, label: "الاستهداف", icon: Globe2 },
          { n: 4, label: "الميزانية", icon: Wallet },
          { n: 5, label: "المراجعة", icon: Eye },
        ].map(({ n, label, icon: Icon }) => (
          <button
            key={n}
            onClick={() => n <= step && setStep(n)}
            className={clsx(
              "min-h-[56px] rounded-xl border px-3 flex items-center justify-center gap-2 transition-colors",
              step === n
                ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300"
                : step > n
                ? "border-green-400 bg-green-50 dark:bg-green-900/20 text-green-600"
                : "border-dark-200 dark:border-dark-700 text-dark-400"
            )}
          >
            <Icon size={16} />
            <span className="hidden sm:inline text-sm font-medium">{label}</span>
            <span className="sm:hidden text-xs font-bold">{n}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="card p-5 space-y-5">
          {step === 1 && (
            <>
              <Field label="اسم الحملة">
                <input
                  className="input"
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  placeholder="مثال: ترويج فيديو العيد"
                />
              </Field>

              <Field label="المنصة">
                <div className="grid sm:grid-cols-3 gap-3">
                  {["Facebook", "Instagram", "Both"].map((platform) => (
                    <ChoiceButton
                      key={platform}
                      active={form.platform === platform}
                      onClick={() => update("platform", platform)}
                      icon={Target}
                      title={platform === "Both" ? "كلاهما" : platform}
                    />
                  ))}
                </div>
              </Field>

              <Field label="الهدف الإعلاني">
                <div className="grid sm:grid-cols-4 gap-3">
                  {OBJECTIVES.map((objective) => (
                    <ChoiceButton
                      key={objective.value}
                      active={form.objective === objective.value}
                      onClick={() => update("objective", objective.value)}
                      icon={Activity}
                      title={objective.label}
                    />
                  ))}
                </div>
              </Field>

              <Field label="حساب الإعلانات">
                <select className="input" value={form.adAccountId} onChange={(event) => update("adAccountId", event.target.value)}>
                  <option value="">الحساب المربوط افتراضياً</option>
                  {adAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name || account.id} · {account.currency || ""}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              <Field label="الفيديو">
                <label className="border border-dashed border-dark-300 dark:border-dark-700 rounded-xl p-5 flex flex-col items-center justify-center gap-3 cursor-pointer hover:bg-dark-50 dark:hover:bg-dark-800 transition-colors">
                  <UploadCloud size={28} className="text-primary-500" />
                  <span className="text-sm font-medium">{form.videoUrl ? "تغيير الفيديو" : "رفع فيديو"}</span>
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(event) => uploadMedia(event.target.files?.[0], "videoUrl")}
                  />
                </label>
                {form.videoUrl && (
                  <video src={mediaUrl(form.videoUrl)} className="mt-3 rounded-xl w-full max-h-72 object-cover bg-black" controls />
                )}
              </Field>

              <Field label="صورة مصغرة اختيارية">
                <label className="btn-secondary gap-1.5 w-fit">
                  <Image size={16} />
                  رفع صورة
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => uploadMedia(event.target.files?.[0], "thumbnailUrl")}
                  />
                </label>
              </Field>

              <Field label="النص المرافق">
                <textarea
                  className="input min-h-[120px] resize-none"
                  value={form.caption}
                  onChange={(event) => update("caption", event.target.value)}
                  placeholder="اكتب نص الإعلان هنا..."
                />
              </Field>

              <div className="grid md:grid-cols-2 gap-3">
                <Field label="زر الدعوة لاتخاذ إجراء">
                  <select className="input" value={form.callToAction} onChange={(event) => update("callToAction", event.target.value)}>
                    {CTA_OPTIONS.map((cta) => <option key={cta.value} value={cta.value}>{cta.label}</option>)}
                  </select>
                </Field>
                <Field label="رابط الزر">
                  <input
                    className="input"
                    value={form.websiteUrl}
                    onChange={(event) => update("websiteUrl", event.target.value)}
                    placeholder="https://example.com"
                    dir="ltr"
                  />
                </Field>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <Field label="الدول">
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-auto pe-1">
                  {countries.map((country) => {
                    const active = form.targeting.countries.includes(country.code);
                    return (
                      <button
                        key={country.code}
                        onClick={() => updateTargeting(
                          "countries",
                          active
                            ? form.targeting.countries.filter((code) => code !== country.code)
                            : [...form.targeting.countries, country.code]
                        )}
                        className={clsx(
                          "border rounded-lg px-3 py-2 text-sm text-start",
                          active ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20" : "border-dark-200 dark:border-dark-700"
                        )}
                      >
                        {country.name} <span className="text-xs text-dark-400">({country.code})</span>
                      </button>
                    );
                  })}
                </div>
              </Field>

              <div className="grid md:grid-cols-2 gap-3">
                <Field label={`العمر الأدنى: ${form.targeting.ageMin}`}>
                  <input type="range" min="18" max="65" value={form.targeting.ageMin} onChange={(e) => updateTargeting("ageMin", Number(e.target.value))} className="w-full" />
                </Field>
                <Field label={`العمر الأعلى: ${form.targeting.ageMax}`}>
                  <input type="range" min="18" max="65" value={form.targeting.ageMax} onChange={(e) => updateTargeting("ageMax", Number(e.target.value))} className="w-full" />
                </Field>
              </div>

              <Field label="الجنس">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 0, label: "الكل" },
                    { value: 1, label: "ذكور" },
                    { value: 2, label: "إناث" },
                  ].map((gender) => (
                    <ChoiceButton
                      key={gender.value}
                      active={form.targeting.genders.includes(gender.value)}
                      onClick={() => updateTargeting("genders", [gender.value])}
                      icon={UsersIcon}
                      title={gender.label}
                    />
                  ))}
                </div>
              </Field>

              <Field label="الاهتمامات">
                <div className="flex gap-2">
                  <input className="input" value={interestQuery} onChange={(e) => setInterestQuery(e.target.value)} placeholder="بحث: مطاعم، موضة، سفر..." />
                  <button onClick={searchInterests} className="btn-secondary px-3" title="بحث">
                    <Search size={16} />
                  </button>
                </div>
                {interestResults.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {interestResults.map((interest) => (
                      <button
                        key={interest.id}
                        onClick={() => {
                          if (!form.targeting.interests.some((item) => item.id === interest.id)) {
                            updateTargeting("interests", [...form.targeting.interests, { id: interest.id, name: interest.name }]);
                          }
                        }}
                        className="badge badge-gray cursor-pointer"
                      >
                        + {interest.name}
                      </button>
                    ))}
                  </div>
                )}
                {form.targeting.interests.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {form.targeting.interests.map((interest) => (
                      <button
                        key={interest.id}
                        onClick={() => updateTargeting("interests", form.targeting.interests.filter((item) => item.id !== interest.id))}
                        className="badge badge-blue cursor-pointer"
                      >
                        {interest.name} ×
                      </button>
                    ))}
                  </div>
                )}
              </Field>
            </>
          )}

          {step === 4 && (
            <>
              <Field label="نوع الميزانية">
                <div className="grid grid-cols-2 gap-3">
                  <ChoiceButton active={form.budgetType === "daily"} onClick={() => update("budgetType", "daily")} icon={Wallet} title="ميزانية يومية" />
                  <ChoiceButton active={form.budgetType === "lifetime"} onClick={() => update("budgetType", "lifetime")} icon={Wallet} title="ميزانية إجمالية" />
                </div>
              </Field>

              <div className="grid md:grid-cols-2 gap-3">
                <Field label="المبلغ">
                  <input type="number" min="1" className="input" value={form.budgetAmount} onChange={(e) => update("budgetAmount", Number(e.target.value))} />
                </Field>
                <Field label="العملة">
                  <select className="input" value={form.currency} onChange={(e) => update("currency", e.target.value)}>
                    <option value="USD">USD</option>
                    <option value="SAR">SAR</option>
                    <option value="AED">AED</option>
                    <option value="LBP">LBP</option>
                  </select>
                </Field>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <Field label="تاريخ البدء">
                  <input type="datetime-local" className="input" value={form.startDate} onChange={(e) => update("startDate", e.target.value)} />
                </Field>
                <Field label="تاريخ الانتهاء">
                  <input type="datetime-local" className="input" value={form.endDate} onChange={(e) => update("endDate", e.target.value)} />
                </Field>
              </div>
            </>
          )}

          {step === 5 && (
            <Review form={form} selectedCountries={selectedCountries} />
          )}

          <div className="flex justify-between pt-3 border-t border-dark-100 dark:border-dark-800">
            <button onClick={() => step === 1 ? onBack() : setStep(step - 1)} className="btn-secondary gap-1.5">
              <ArrowLeft size={16} />
              السابق
            </button>
            {step < 5 ? (
              <button disabled={!canContinue || uploading} onClick={() => setStep(step + 1)} className="btn-primary gap-1.5">
                التالي
                <ChevronRight size={16} />
              </button>
            ) : (
              <div className="flex gap-2">
                <button onClick={saveDraft} disabled={saving || publishing} className="btn-secondary gap-1.5">
                  {saving ? <Spinner size="sm" /> : <Target size={14} />}
                  حفظ مسودة
                </button>
                <button onClick={publish} disabled={saving || publishing} className="btn-primary gap-1.5">
                  {publishing ? <Spinner size="sm" /> : <Play size={14} />}
                  نشر الإعلان
                </button>
              </div>
            )}
          </div>
        </div>

        <AdPreview form={form} uploading={uploading} />
      </div>
    </div>
  );
}

function AdPreview({ form, uploading }) {
  return (
    <aside className="card p-4 h-fit sticky top-20 space-y-3">
      <p className="text-sm font-semibold">معاينة الإعلان</p>
      <div className="rounded-xl overflow-hidden bg-dark-100 dark:bg-dark-900 aspect-video flex items-center justify-center">
        {uploading ? (
          <Spinner />
        ) : form.thumbnailUrl ? (
          <img src={mediaUrl(form.thumbnailUrl)} alt="" className="w-full h-full object-cover" />
        ) : form.videoUrl ? (
          <video src={mediaUrl(form.videoUrl)} className="w-full h-full object-cover" muted />
        ) : (
          <Video size={34} className="text-dark-300" />
        )}
      </div>
      <div>
        <p className="font-semibold text-sm truncate">{form.name || "اسم الحملة"}</p>
        <p className="text-xs text-dark-400 mt-1">{form.platform} · {form.objective}</p>
      </div>
      <p className="text-sm whitespace-pre-wrap min-h-[56px]">{form.caption || "نص الإعلان يظهر هنا"}</p>
      {form.callToAction && (
        <div className="btn-secondary w-full text-center">{CTA_OPTIONS.find((cta) => cta.value === form.callToAction)?.label}</div>
      )}
    </aside>
  );
}

function AdDetail({ ad, onBack, onRefresh }) {
  const [busy, setBusy] = useState(false);
  const status = STATUS_MAP[ad.status] || STATUS_MAP.draft;
  const StatusIcon = status.icon;

  const runAction = async (action, successMessage) => {
    setBusy(true);
    try {
      await action();
      toast.success(successMessage);
      onRefresh();
    } catch (err) {
      toast.error(err?.response?.data?.error || "تعذر تنفيذ العملية");
    } finally {
      setBusy(false);
    }
  };

  const deleteAd = async () => {
    if (!confirm("هل تريد حذف هذا الإعلان؟")) return;
    setBusy(true);
    try {
      await adsAPI.remove(ad._id);
      toast.success("تم حذف الإعلان");
      onBack();
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل حذف الإعلان");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-in">
      <button onClick={onBack} className="btn-ghost gap-1.5 text-dark-400 text-sm">
        <ArrowLeft size={16} />
        العودة
      </button>

      <div className="card overflow-hidden">
        <div className="aspect-video bg-dark-100 dark:bg-dark-900">
          {ad.videoUrl ? <video src={mediaUrl(ad.videoUrl)} className="w-full h-full object-cover" controls /> : null}
        </div>
        <div className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">{ad.name}</h1>
            <p className="text-sm text-dark-400 mt-1">{ad.platform} · {ad.objective}</p>
          </div>
          <span className={clsx("badge gap-1 w-fit", status.color)}>
            <StatusIcon size={12} className={ad.status === "pending_review" ? "animate-spin" : ""} />
            {status.label}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="الظهور" value={ad.insights?.impressions || 0} />
        <StatCard label="الوصول" value={ad.insights?.reach || 0} />
        <StatCard label="المشاهدات" value={ad.insights?.videoViews || 0} />
        <StatCard label="الصرف" value={`$${ad.insights?.spend || 0}`} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card p-5 space-y-3">
          <h3 className="font-semibold">تفاصيل الإعلان</h3>
          <Info label="الميزانية" value={`${ad.budgetAmount} ${ad.currency} · ${ad.budgetType === "daily" ? "يومي" : "إجمالي"}`} />
          <Info label="البدء" value={ad.startDate ? format(new Date(ad.startDate), "yyyy/MM/dd HH:mm") : "-"} />
          <Info label="الانتهاء" value={ad.endDate ? format(new Date(ad.endDate), "yyyy/MM/dd HH:mm") : "-"} />
          <Info label="Ad Account" value={ad.adAccountId || "-"} />
        </div>

        <div className="card p-5 space-y-3">
          <h3 className="font-semibold">المؤشرات</h3>
          <Info label="النقرات" value={ad.insights?.clicks || 0} />
          <Info label="CPM" value={ad.insights?.cpm || 0} />
          <Info label="CPC" value={ad.insights?.cpc || 0} />
          <Info label="CTR" value={`${ad.insights?.ctr || 0}%`} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 justify-end">
        {ad.fbAdId && (
          <button
            disabled={busy}
            onClick={() => runAction(() => adsAPI.syncInsights(ad._id), "تم تحديث الإحصائيات")}
            className="btn-secondary gap-1.5"
          >
            <RefreshCw size={14} />
            تحديث الإحصائيات
          </button>
        )}
        {["active", "pending_review"].includes(ad.status) && (
          <button disabled={busy} onClick={() => runAction(() => adsAPI.pause(ad._id), "تم إيقاف الإعلان")} className="btn-secondary gap-1.5">
            <Pause size={14} />
            إيقاف
          </button>
        )}
        {ad.status === "paused" && (
          <button disabled={busy} onClick={() => runAction(() => adsAPI.resume(ad._id), "تم استئناف الإعلان")} className="btn-primary gap-1.5">
            <Play size={14} />
            استئناف
          </button>
        )}
        <button disabled={busy} onClick={deleteAd} className="btn-secondary gap-1.5 text-red-500">
          <Trash2 size={14} />
          حذف
        </button>
      </div>
    </div>
  );
}

function Review({ form, selectedCountries }) {
  return (
    <div className="space-y-4">
      <h3 className="font-bold text-lg">مراجعة الإعلان</h3>
      <div className="grid sm:grid-cols-2 gap-3">
        <Info label="اسم الحملة" value={form.name} />
        <Info label="المنصة" value={form.platform} />
        <Info label="الهدف" value={OBJECTIVES.find((o) => o.value === form.objective)?.label || form.objective} />
        <Info label="الميزانية" value={`${form.budgetAmount} ${form.currency} · ${form.budgetType === "daily" ? "يومي" : "إجمالي"}`} />
        <Info label="الدول" value={selectedCountries.map((country) => country.name).join(", ") || "-"} />
        <Info label="العمر" value={`${form.targeting.ageMin} - ${form.targeting.ageMax}`} />
      </div>
      {form.caption && (
        <div className="bg-dark-50 dark:bg-dark-800 rounded-xl p-4">
          <p className="text-xs text-dark-400 font-semibold mb-2">النص</p>
          <p className="text-sm whitespace-pre-wrap">{form.caption}</p>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="input-label">{label}</label>
      {children}
    </div>
  );
}

function ChoiceButton({ active, onClick, icon: Icon, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "min-h-[64px] border rounded-xl p-3 text-start flex items-center gap-3 transition-colors",
        active ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20" : "border-dark-200 dark:border-dark-700 hover:bg-dark-50 dark:hover:bg-dark-800"
      )}
    >
      <Icon size={18} className="text-primary-500 shrink-0" />
      <span className="font-medium text-sm">{title}</span>
    </button>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-lg bg-dark-50 dark:bg-dark-800 px-2 py-2">
      <p className="font-bold text-sm truncate">{value}</p>
      <p className="text-[10px] text-dark-400 mt-0.5">{label}</p>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="card p-4">
      <BarChart3 size={18} className="text-primary-500 mb-3" />
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-dark-400 mt-1">{label}</p>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-dark-100 dark:border-dark-800 last:border-0">
      <span className="text-sm text-dark-400">{label}</span>
      <span className="text-sm font-medium text-end break-words">{value || "-"}</span>
    </div>
  );
}

function UsersIcon(props) {
  return <Target {...props} />;
}
