// src/pages/RegisterPage.jsx
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Eye, EyeOff, Zap, UserPlus } from "lucide-react";
import { authAPI } from "../services/api.js";
import { useUIStore } from "../store/index.js";
import { Spinner } from "../components/ui/index.jsx";

export default function RegisterPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { theme, lang, toggleTheme, toggleLang } = useUIStore();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    i18n.changeLanguage(lang);
  }, [theme, lang, i18n]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) return toast.error("كلمات المرور غير متطابقة");
    if (form.password.length < 8) return toast.error("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
    setLoading(true);
    try {
      await authAPI.register({ username: form.name, email: form.email, password: form.password });
      toast.success("تم إنشاء الحساب بنجاح!");
      navigate("/login");
    } catch (err) {
      toast.error(err?.response?.data?.error || "فشل إنشاء الحساب");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-dark-50 to-dark-100 dark:from-dark-950 dark:to-dark-900 p-4">
      {/* Top actions */}
      <div className="absolute top-4 end-4 flex gap-2">
        <button onClick={toggleLang} className="btn-ghost p-2 text-dark-400 text-xs font-bold">{lang === "ar" ? "EN" : "عربي"}</button>
        <button onClick={toggleTheme} className="btn-ghost p-2 text-dark-400">{theme === "dark" ? "☀️" : "🌙"}</button>
      </div>

      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-glow">
            <Zap size={22} className="text-white" />
          </div>
          <div>
            <p className="text-2xl font-black text-gradient">TAM</p>
            <p className="text-xs text-dark-400">AI-Focal CRM</p>
          </div>
        </div>

        <div className="card p-8 space-y-5">
          <div>
            <h1 className="text-xl font-bold">{t("register")}</h1>
            <p className="text-dark-400 text-sm mt-1">
              {t("haveAccount")}
              <Link to="/login" className="text-primary-500 hover:underline ms-1 font-medium">
                {t("loginHere")}
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="input-label">{t("name")}</label>
              <input
                type="text"
                className="input"
                placeholder="محمد أحمد"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="input-label">{t("email")}</label>
              <input
                type="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="input-label">{t("password")}</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  className="input pe-10"
                  placeholder="8+ أحرف"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-dark-400"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="input-label">{t("confirmPassword")}</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={form.confirmPassword}
                onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                required
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full btn-lg gap-2 mt-2">
              {loading ? <Spinner size="sm" /> : <UserPlus size={18} />}
              {t("register")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
