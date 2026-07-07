// src/pages/LoginPage.jsx
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Eye, EyeOff, Zap, LogIn } from "lucide-react";
import { authAPI } from "../services/api.js";
import { useAuthStore, useUIStore } from "../store/index.js";
import { Spinner } from "../components/ui/index.jsx";

export default function LoginPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { setAuth, isAuthenticated, hasHydrated } = useAuthStore();
  const { theme, lang, toggleTheme, toggleLang } = useUIStore();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    i18n.changeLanguage(lang);
  }, [theme, lang, i18n]);

  useEffect(() => {
    if (hasHydrated && isAuthenticated) navigate("/dashboard");
  }, [hasHydrated, isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error("يرجى ملء جميع الحقول");
    setLoading(true);
    try {
      const { data } = await authAPI.login(form);
      setAuth(
        {
          email: data.email,
          username: data.username,
          name: data.username,
          role: data.role,
          adminPermissions: data.adminPermissions || [],
        },
        data.token
      );
      toast.success("مرحباً بك!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.error || "بيانات الدخول غير صحيحة");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-dark-950 via-dark-900 to-dark-800">
      {/* Left: visual */}
      <div className="hidden lg:flex flex-1 flex-col items-center justify-center p-12 relative overflow-hidden">
        {/* Glowing blobs */}
        <div className="absolute w-64 h-64 bg-primary-500/20 rounded-full blur-3xl top-32 left-20 animate-pulse" />
        <div className="absolute w-48 h-48 bg-accent-500/20 rounded-full blur-3xl bottom-32 right-16 animate-pulse" style={{ animationDelay: "1s" }} />
        <div className="relative z-10 text-center space-y-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center mx-auto shadow-glow">
            <Zap size={36} className="text-white" />
          </div>
          <div>
            <p className="text-4xl font-black text-white">TAM</p>
            <p className="text-primary-400 font-medium mt-1">AI-Focal CRM</p>
          </div>
          <p className="text-dark-300 max-w-xs text-center text-sm leading-relaxed">
            منصة CRM اجتماعية متكاملة تدير رسائلك من واتساب وفيسبوك وإنستغرام في مكان واحد بالذكاء الاصطناعي
          </p>
          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 justify-center">
            {["WhatsApp", "Facebook", "Instagram", "AI Replies", "CRM"].map((f) => (
              <span key={f} className="badge bg-dark-800/80 text-dark-200 border border-dark-700 px-3 py-1">
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex-1 lg:max-w-md flex flex-col justify-center p-8 bg-white dark:bg-dark-900 relative">
        {/* Top actions */}
        <div className="absolute top-4 end-4 flex gap-2">
          <button onClick={toggleLang} className="btn-ghost p-2 text-dark-400 text-xs font-bold">
            {lang === "ar" ? "EN" : "عربي"}
          </button>
          <button onClick={toggleTheme} className="btn-ghost p-2 text-dark-400">
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>

        <div className="max-w-sm mx-auto w-full space-y-6">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
              <Zap size={18} className="text-white" />
            </div>
            <p className="text-xl font-black text-gradient">TAM</p>
          </div>

          <div>
            <h1 className="text-2xl font-bold">{t("login")}</h1>
            <p className="text-dark-400 text-sm mt-1">
              {t("noAccount")}
              <Link to="/register" className="text-primary-500 hover:underline ms-1 font-medium">
                {t("registerHere")}
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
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
              <div className="flex justify-between mb-1.5">
                <label className="input-label mb-0">{t("password")}</label>
                <Link to="/forgot-password" className="text-xs text-primary-500 hover:underline">{t("forgotPassword")}</Link>
              </div>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  className="input pe-10"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-600"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full btn-lg gap-2">
              {loading ? <Spinner size="sm" /> : <LogIn size={18} />}
              {t("login")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
