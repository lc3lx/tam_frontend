// src/pages/AutomationPage.jsx
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import clsx from "clsx";
import { Bot, Plus, Trash2, ToggleLeft, ToggleRight, Wand2, Save, Loader } from "lucide-react";
import { aiAPI } from "../services/api.js";
import { Spinner, Modal } from "../components/ui/index.jsx";

const TONES   = ["professional", "friendly", "formal", "casual"];
const TONES_AR = { professional: "احترافي", friendly: "ودّي", formal: "رسمي", casual: "غير رسمي" };
const LANGS   = ["ar", "en", "auto"];
const LANGS_AR = { ar: "عربي", en: "English", auto: "تلقائي" };

export default function AutomationPage() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [tab, setTab]           = useState("ai");  // "ai" | "rules"
  const [newRule, setNewRule]   = useState({ keywords: "", response: "", priority: 1 });
  const [addingRule, setAddingRule] = useState(false);
  const [showAddRule, setShowAddRule] = useState(false);

  useEffect(() => {
    aiAPI.get()
      .then((r) => setSettings(r.data.data || {}))
      .catch(() => toast.error(t("errorGeneric")))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await aiAPI.save(settings);
      toast.success(t("savedSuccess"));
    } catch (err) {
      toast.error(err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRule = async (ruleId) => {
    try {
      await aiAPI.deleteRule(ruleId);
      setSettings((s) => ({ ...s, rules: s.rules?.filter((r) => r._id !== ruleId) }));
      toast.success("تم حذف القاعدة");
    } catch {
      toast.error(t("errorGeneric"));
    }
  };

  const handleAddRule = async () => {
    if (!newRule.keywords || !newRule.response) return;
    setAddingRule(true);
    try {
      const { data } = await aiAPI.addRule({
        keywords: newRule.keywords.split(",").map((k) => k.trim()).filter(Boolean),
        response: newRule.response,
        priority: Number(newRule.priority) || 1,
      });
      setSettings(data.data || settings);
      setNewRule({ keywords: "", response: "", priority: 1 });
      setShowAddRule(false);
      toast.success("تمت إضافة القاعدة");
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setAddingRule(false);
    }
  };

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  return (
    <div className="max-w-3xl space-y-5 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{t("automation")}</h1>
          <p className="text-sm text-dark-400 mt-0.5">إعدادات الرد التلقائي والذكاء الاصطناعي</p>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn-primary gap-2">
          {saving ? <Spinner size="sm" /> : <Save size={15} />}
          {t("save")}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-dark-100 dark:bg-dark-800 p-1 rounded-xl w-fit">
        {[{ k: "ai", label: "الذكاء الاصطناعي" }, { k: "rules", label: "قواعد الرد" }].map(({ k, label }) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={clsx(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              tab === k
                ? "bg-white dark:bg-dark-700 shadow-sm text-dark-900 dark:text-dark-100"
                : "text-dark-500 hover:text-dark-700 dark:hover:text-dark-300"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── AI Tab ────────────────────────────────────────────────── */}
      {tab === "ai" && (
        <div className="card p-5 space-y-5">
          {/* AI Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">تفعيل الذكاء الاصطناعي</p>
              <p className="text-sm text-dark-400">يرد AI تلقائياً على الرسائل الواردة</p>
            </div>
            <button
              onClick={() => setSettings((s) => ({ ...s, aiEnabled: !s.aiEnabled }))}
              className={clsx("transition-colors", settings?.aiEnabled ? "text-primary-500" : "text-dark-300")}
            >
              {settings?.aiEnabled ? <ToggleRight size={36} /> : <ToggleLeft size={36} />}
            </button>
          </div>

          <hr className="border-dark-100 dark:border-dark-800" />

          {/* Business info */}
          <div>
            <label className="input-label">اسم الأعمال</label>
            <input
              className="input"
              value={settings?.businessName || ""}
              onChange={(e) => setSettings((s) => ({ ...s, businessName: e.target.value }))}
              placeholder="متجر الإلكترونيات..."
            />
          </div>
          <div>
            <label className="input-label">معلومات تجارية (للـ AI)</label>
            <textarea
              className="input resize-none"
              rows={3}
              value={settings?.businessInfo || ""}
              onChange={(e) => setSettings((s) => ({ ...s, businessInfo: e.target.value }))}
              placeholder="وصف مختصر عن شركتك، منتجاتك، أوقات العمل..."
            />
          </div>

          {/* Tone */}
          <div>
            <label className="input-label">نبرة الرد</label>
            <div className="flex gap-2 flex-wrap">
              {TONES.map((tone) => (
                <button
                  key={tone}
                  onClick={() => setSettings((s) => ({ ...s, tone }))}
                  className={clsx(
                    "badge cursor-pointer transition-all px-3 py-1.5",
                    settings?.tone === tone ? "badge-green" : "badge-gray"
                  )}
                >
                  {TONES_AR[tone]}
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div>
            <label className="input-label">لغة الرد</label>
            <div className="flex gap-2">
              {LANGS.map((lng) => (
                <button
                  key={lng}
                  onClick={() => setSettings((s) => ({ ...s, language: lng }))}
                  className={clsx(
                    "badge cursor-pointer transition-all px-3 py-1.5",
                    settings?.language === lng ? "badge-blue" : "badge-gray"
                  )}
                >
                  {LANGS_AR[lng]}
                </button>
              ))}
            </div>
          </div>

          {/* Custom instructions */}
          <div>
            <label className="input-label">تعليمات مخصصة</label>
            <textarea
              className="input resize-none"
              rows={2}
              value={settings?.customInstructions || ""}
              onChange={(e) => setSettings((s) => ({ ...s, customInstructions: e.target.value }))}
              placeholder="لا ترد على أسئلة السياسة... دائماً قدّم نفسك بـ..."
            />
          </div>
        </div>
      )}

      {/* ── Rules Tab ──────────────────────────────────────────────── */}
      {tab === "rules" && (
        <div className="space-y-3">
          <button
            onClick={() => setShowAddRule(true)}
            className="btn-primary gap-2"
          >
            <Plus size={15} />
            إضافة قاعدة
          </button>

          {(!settings?.rules || settings.rules.length === 0) && (
            <div className="card p-8 text-center text-dark-400">
              <Bot size={36} className="mx-auto mb-3 opacity-30" />
              <p>لا توجد قواعد. أضف قاعدة لتفعيل الرد التلقائي.</p>
            </div>
          )}

          {(settings?.rules || []).map((rule, i) => (
            <div key={rule._id || i} className="card p-4 flex gap-4 items-start">
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="badge-blue">أولوية {rule.priority}</span>
                  <div className="flex flex-wrap gap-1">
                    {(rule.keywords || []).map((kw) => (
                      <span key={kw} className="badge-gray">{kw}</span>
                    ))}
                  </div>
                </div>
                <p className="text-sm text-dark-600 dark:text-dark-300">{rule.response}</p>
              </div>
              <button
                onClick={() => handleDeleteRule(rule._id)}
                className="btn-ghost p-1.5 text-red-400 hover:text-red-600"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}

          {/* Add rule modal */}
          <Modal
            open={showAddRule}
            onClose={() => setShowAddRule(false)}
            title="إضافة قاعدة رد تلقائي"
            footer={
              <>
                <button onClick={() => setShowAddRule(false)} className="btn-secondary btn-sm">إلغاء</button>
                <button onClick={handleAddRule} className="btn-primary btn-sm" disabled={addingRule}>
                  {addingRule ? <Spinner size="sm" /> : <Plus size={13} />} إضافة
                </button>
              </>
            }
          >
            <div className="space-y-3">
              <div>
                <label className="input-label">كلمات مفتاحية (مفصولة بفواصل)</label>
                <input
                  className="input"
                  value={newRule.keywords}
                  onChange={(e) => setNewRule((d) => ({ ...d, keywords: e.target.value }))}
                  placeholder="سعر, كم ثمن, المبلغ"
                />
              </div>
              <div>
                <label className="input-label">نص الرد التلقائي</label>
                <textarea
                  className="input resize-none"
                  rows={3}
                  value={newRule.response}
                  onChange={(e) => setNewRule((d) => ({ ...d, response: e.target.value }))}
                  placeholder="أسعارنا تبدأ من..."
                />
              </div>
              <div>
                <label className="input-label">الأولوية</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="input"
                  value={newRule.priority}
                  onChange={(e) => setNewRule((d) => ({ ...d, priority: e.target.value }))}
                />
              </div>
            </div>
          </Modal>
        </div>
      )}
    </div>
  );
}
