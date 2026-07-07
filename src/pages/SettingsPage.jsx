// src/pages/SettingsPage.jsx
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import clsx from "clsx";
import {
  CheckCircle, XCircle, RefreshCw, Plus, ExternalLink,
  Smartphone, AlertTriangle,
} from "lucide-react";
import { accountsAPI, packageAPI } from "../services/api.js";
import { Spinner, Modal, PlatformIcon } from "../components/ui/index.jsx";
import { useAuthStore } from "../store/index.js";

export default function SettingsPage() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const [tab, setTab] = useState("accounts");
  const [accounts, setAccounts]  = useState([]);
  const [limit, setLimit]        = useState(null);
  const [packages, setPackages]  = useState([]);
  const [mySub, setMySub]        = useState(null);
  const [loading, setLoading]    = useState(true);
  const [waModal, setWaModal]    = useState(false);
  const [waForm, setWaForm]      = useState({ phoneNumberId: "", accessToken: "", verifyToken: "", businessId: "" });
  const [waLoading, setWaLoading] = useState(false);
  const [disconnecting, setDisconnecting] = useState(null);

  useEffect(() => {
    Promise.all([
      accountsAPI.list().then((r) => setAccounts(r.data)),
      accountsAPI.limit().then((r) => setLimit(r.data)),
      packageAPI.list().then((r) => setPackages(r.data.packages || [])),
      packageAPI.mySub().then((r) => setMySub(r.data.subscription)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const handleWaSetup = async () => {
    if (!waForm.phoneNumberId || !waForm.accessToken || !waForm.verifyToken) {
      return toast.error("يرجى ملء جميع الحقول المطلوبة");
    }
    setWaLoading(true);
    try {
      const { data } = await accountsAPI.waSetup(waForm);
      toast.success(data.message || "تم الربط بنجاح");
      setWaModal(false);
      const r = await accountsAPI.list();
      setAccounts(r.data);
    } catch (err) {
      toast.error(err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setWaLoading(false);
    }
  };

  const handleDisconnect = async (platform) => {
    if (!confirm(`هل أنت متأكد من إلغاء ربط ${platform}؟`)) return;
    setDisconnecting(platform);
    try {
      await accountsAPI.disconnect(platform);
      setAccounts((prev) => prev.filter((a) => a.platform !== platform));
      toast.success(`تم إلغاء ربط ${platform}`);
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setDisconnecting(null);
    }
  };

  const openOAuth = (platform) => {
    const map = {
      Facebook: accountsAPI.fbAuth,
      Instagram: accountsAPI.igAuth,
      YouTube: accountsAPI.youtubeAuth,
      LinkedIn: accountsAPI.linkedinAuth,
      TikTok: accountsAPI.tiktokAuth,
      Telegram: accountsAPI.telegramAuth,
    };
    const fetchUrl = map[platform]?.();
    if (!fetchUrl) return;
    fetchUrl.then(({ data }) => {
      if (data.url) window.open(data.url, "_blank", "width=600,height=700");
    }).catch(() => toast.error("فشل فتح نافذة ربط الحساب"));
  };

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  return (
    <div className="max-w-3xl space-y-5 animate-in">
      <h1 className="text-xl font-bold">{t("settings")}</h1>

      {/* Tabs */}
      <div className="flex gap-1 bg-dark-100 dark:bg-dark-800 p-1 rounded-xl w-fit">
        {[
          { k: "accounts", label: "الحسابات المرتبطة" },
          { k: "plans",    label: "الباقات" },
        ].map(({ k, label }) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={clsx(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              tab === k
                ? "bg-white dark:bg-dark-700 shadow-sm text-dark-900 dark:text-dark-100"
                : "text-dark-500 hover:text-dark-700"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Accounts Tab ────────────────────────────────────────────── */}
      {tab === "accounts" && (
        <div className="space-y-3">
          {limit && (
            <div className="card p-3 flex items-center gap-2 text-sm text-dark-500">
              <div className="flex-1">
                <span className="text-dark-700 dark:text-dark-300 font-medium">{limit.connected}</span>
                <span> / </span>
                <span>{limit.maxAccounts}</span>
                <span className="ms-1">حسابات مرتبطة</span>
              </div>
              {!limit.canConnect && (
                <span className="badge-yellow gap-1">
                  <AlertTriangle size={12} /> وصلت للحد الأقصى
                </span>
              )}
            </div>
          )}

          {/* WhatsApp */}
          <PlatformCard
            platform="WhatsApp"
            account={accounts.find((a) => a.platform === "WhatsApp")}
            onConnect={() => setWaModal(true)}
            onDisconnect={handleDisconnect}
            disconnecting={disconnecting}
            canConnect={limit?.canConnect}
          />

          {/* Facebook */}
          <PlatformCard
            platform="Facebook"
            account={accounts.find((a) => a.platform === "Facebook")}
            onConnect={() => openOAuth("Facebook")}
            onDisconnect={handleDisconnect}
            disconnecting={disconnecting}
            canConnect={limit?.canConnect}
          />

          {/* Instagram */}
          <PlatformCard
            platform="Instagram"
            account={accounts.find((a) => a.platform === "Instagram")}
            onConnect={() => openOAuth("Instagram")}
            onDisconnect={handleDisconnect}
            disconnecting={disconnecting}
            canConnect={limit?.canConnect}
          />

          {["YouTube", "LinkedIn", "TikTok", "Telegram"].map((platform) => (
            <PlatformCard
              key={platform}
              platform={platform}
              account={accounts.find((a) => a.platform === platform)}
              onConnect={() => openOAuth(platform)}
              onDisconnect={handleDisconnect}
              disconnecting={disconnecting}
              canConnect={limit?.canConnect}
            />
          ))}

          {/* WhatsApp Setup Modal */}
          <Modal
            open={waModal}
            onClose={() => setWaModal(false)}
            title="ربط WhatsApp Business"
            footer={
              <>
                <button onClick={() => setWaModal(false)} className="btn-secondary btn-sm">إلغاء</button>
                <button onClick={handleWaSetup} className="btn-primary btn-sm" disabled={waLoading}>
                  {waLoading ? <Spinner size="sm" /> : "ربط"}
                </button>
              </>
            }
          >
            <div className="space-y-3 text-sm">
              <div className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 p-3 rounded-xl text-xs">
                💡 تحتاج إلى حساب Meta Developer وتطبيق WhatsApp Business API
              </div>
              {[
                { key: "phoneNumberId", label: "Phone Number ID *", placeholder: "1234567890..." },
                { key: "accessToken", label: "Access Token *", placeholder: "EAABs..." },
                { key: "verifyToken", label: "Verify Token *", placeholder: "my-secret-verify..." },
                { key: "businessId", label: "Business Account ID (WABA ID)", placeholder: "اختياري — لإدارة القوالب" },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="input-label">{label}</label>
                  <input
                    className="input"
                    value={waForm[key]}
                    onChange={(e) => setWaForm((f) => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    type={key === "accessToken" ? "password" : "text"}
                  />
                </div>
              ))}
            </div>
          </Modal>
        </div>
      )}

      {/* ── Plans Tab ────────────────────────────────────────────────── */}
      {tab === "plans" && (
        <div className="space-y-4">
          {mySub && (
            <div className="card p-4 border-2 border-primary-500">
              <p className="text-xs text-primary-500 font-semibold mb-1">باقتك الحالية</p>
              <p className="text-xl font-bold">{mySub.packageId?.name}</p>
              <p className="text-sm text-dark-400 mt-1">
                تنتهي في {new Date(mySub.endDate).toLocaleDateString("ar-SA")}
              </p>
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {packages.map((pkg) => (
              <div
                key={pkg._id}
                className={clsx(
                  "card p-5 flex flex-col gap-3 transition-all hover:shadow-lg",
                  mySub?.packageId?._id === pkg._id && "border-2 border-primary-400 dark:border-primary-600"
                )}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-lg">{pkg.name}</p>
                    <p className="text-sm text-dark-400">{pkg.nameAr}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-2xl font-bold text-primary-500">{pkg.price}</p>
                    <p className="text-xs text-dark-400">{pkg.currency} / شهر</p>
                  </div>
                </div>
                <ul className="space-y-1.5 text-sm text-dark-500 flex-1">
                  {(pkg.services || []).map((s) => (
                    <li key={s.type} className="flex items-center gap-2">
                      <CheckCircle size={13} className="text-primary-500 shrink-0" />
                      {s.nameAr || s.name}
                    </li>
                  ))}
                  <li className="flex items-center gap-2">
                    <CheckCircle size={13} className="text-primary-500 shrink-0" />
                    {pkg.maxAccounts} حسابات
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={13} className="text-primary-500 shrink-0" />
                    {pkg.maxAiRepliesPerMonth === -1 ? "∞" : pkg.maxAiRepliesPerMonth} رد AI/شهر
                  </li>
                </ul>
                {mySub?.packageId?._id === pkg._id ? (
                  <span className="badge-green w-fit">باقتك الحالية</span>
                ) : (
                  <button className="btn-primary w-full">اشترك الآن</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PlatformCard({ platform, account, onConnect, onDisconnect, disconnecting, canConnect }) {
  const isConnected = !!account;
  const isLoading   = disconnecting === platform;

  return (
    <div className="card p-4 flex items-center gap-4">
      <div className={clsx(
        "w-11 h-11 rounded-xl flex items-center justify-center",
        platform === "WhatsApp" ? "bg-green-100 dark:bg-green-900/20" :
        platform === "Facebook" ? "bg-blue-100 dark:bg-blue-900/20" :
        "bg-pink-100 dark:bg-pink-900/20"
      )}>
        <PlatformIcon platform={platform} size={22} />
      </div>
      <div className="flex-1">
        <p className="font-medium">{platform}</p>
        {isConnected ? (
          <p className="text-sm text-dark-400">{account.displayName || "مرتبط"}</p>
        ) : (
          <p className="text-sm text-dark-400">غير مرتبط</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {isConnected ? (
          <>
            <CheckCircle size={16} className="text-green-500" />
            <button
              onClick={() => onDisconnect(platform)}
              disabled={isLoading}
              className="btn-secondary btn-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10"
            >
              {isLoading ? <Spinner size="sm" /> : "إلغاء الربط"}
            </button>
          </>
        ) : (
          <button
            onClick={onConnect}
            disabled={!canConnect}
            className="btn-primary btn-sm gap-1.5"
          >
            <Plus size={13} />
            ربط
          </button>
        )}
      </div>
    </div>
  );
}
