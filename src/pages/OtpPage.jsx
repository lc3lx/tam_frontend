import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import clsx from "clsx";
import {
  CheckCircle,
  Code2,
  Copy,
  KeyRound,
  MessageCircle,
  Phone,
  Send,
  Server,
  Shield,
  Trash2,
  XCircle,
} from "lucide-react";
import { otpAPI } from "../services/api.js";
import { Spinner } from "../components/ui/index.jsx";

const PURPOSES = [
  { value: "verification", label: "تحقق من الهوية" },
  { value: "login", label: "تسجيل دخول" },
  { value: "password_reset", label: "استعادة كلمة المرور" },
  { value: "custom", label: "استخدام مخصص" },
];

const LANGUAGES = [
  { id: "javascript", label: "JavaScript", file: "otp-client.js" },
  { id: "php", label: "PHP", file: "otp-client.php" },
  { id: "python", label: "Python", file: "otp_client.py" },
];

function CopyButton({ value, label = "نسخ" }) {
  const copyText = async () => {
    await navigator.clipboard.writeText(value);
    toast.success("تم النسخ");
  };

  return (
    <button onClick={copyText} className="btn-secondary btn-sm gap-1.5 shrink-0">
      <Copy size={14} />
      {label}
    </button>
  );
}

function CodeEditor({ code, language }) {
  const lines = code.split("\n");

  return (
    <div className="rounded-xl border border-[#263245] overflow-hidden bg-[#0d1117] shadow-lg">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#111827] border-b border-[#263245]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
            <span className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
            <span className="w-3 h-3 rounded-full bg-[#28c840]" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <Code2 size={15} className="text-sky-300 shrink-0" />
            <span className="text-xs text-slate-300 font-mono truncate">{language.file}</span>
          </div>
        </div>
        <CopyButton value={code} label="نسخ الكود" />
      </div>
      <div dir="ltr" className="max-h-[560px] overflow-auto text-left">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, index) => (
              <tr key={`${index}-${line}`} className="align-top">
                <td className="select-none w-12 ps-3 pe-3 py-0.5 text-right text-[11px] leading-6 text-slate-500 bg-[#0b1220] border-e border-[#1f2937]">
                  {index + 1}
                </td>
                <td className="px-4 py-0.5 text-[12px] leading-6 text-slate-100 font-mono whitespace-pre min-w-[620px]">
                  {line || " "}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Step({ number, icon: Icon, title, text }) {
  return (
    <div className="flex gap-3">
      <div className="relative">
        <div className="w-9 h-9 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-300 flex items-center justify-center">
          <Icon size={17} />
        </div>
        <span className="absolute -top-1 -end-1 w-4 h-4 rounded-full bg-dark-900 dark:bg-white text-white dark:text-dark-900 text-[10px] flex items-center justify-center">
          {number}
        </span>
      </div>
      <div className="min-w-0">
        <p className="font-semibold text-sm">{title}</p>
        <p className="text-sm text-dark-500 dark:text-dark-400 mt-1 leading-6">{text}</p>
      </div>
    </div>
  );
}

function buildExamples(apiBaseUrl) {
  return {
    javascript: `// otp-client.js
// Install: npm install axios
// Keep TAM_OTP_API_KEY on your server only. Do not expose it in browser code.

import axios from "axios";

const TAM_API_URL = "${apiBaseUrl}";
const TAM_OTP_API_KEY = process.env.TAM_OTP_API_KEY;

const tamOtp = axios.create({
  baseURL: TAM_API_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": TAM_OTP_API_KEY,
  },
});

export async function sendOtp(phone, externalId) {
  const { data } = await tamOtp.post("/otp/api/send", {
    phone,
    purpose: "login",
    externalId,
  });

  return data;
}

export async function verifyOtp(phone, code) {
  const { data } = await tamOtp.post("/otp/api/verify", {
    phone,
    code,
  });

  return data.valid === true;
}

// Example
await sendOtp("9639XXXXXXXX", "user_123");
const isValid = await verifyOtp("9639XXXXXXXX", "123456");
console.log({ isValid });`,

    php: `<?php
// otp-client.php
// Keep TAM_OTP_API_KEY on your server only. Do not print it or send it to the browser.

$tamApiUrl = "${apiBaseUrl}";
$tamOtpApiKey = getenv("TAM_OTP_API_KEY");

function tamOtpRequest(string $path, array $payload): array
{
    global $tamApiUrl, $tamOtpApiKey;

    $ch = curl_init($tamApiUrl . $path);

    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json",
            "X-API-Key: " . $tamOtpApiKey,
        ],
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_TIMEOUT => 15,
    ]);

    $response = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    $data = json_decode($response ?: "{}", true);

    if ($status >= 400) {
        throw new Exception($data["error"] ?? "OTP request failed");
    }

    return $data;
}

function sendOtp(string $phone, string $externalId): array
{
    return tamOtpRequest("/otp/api/send", [
        "phone" => $phone,
        "purpose" => "login",
        "externalId" => $externalId,
    ]);
}

function verifyOtp(string $phone, string $code): bool
{
    $data = tamOtpRequest("/otp/api/verify", [
        "phone" => $phone,
        "code" => $code,
    ]);

    return ($data["valid"] ?? false) === true;
}

sendOtp("9639XXXXXXXX", "user_123");
$isValid = verifyOtp("9639XXXXXXXX", "123456");`,

    python: `# otp_client.py
# Install: pip install requests
# Keep TAM_OTP_API_KEY on your server only. Do not expose it in frontend apps.

import os
import requests

TAM_API_URL = "${apiBaseUrl}"
TAM_OTP_API_KEY = os.environ["TAM_OTP_API_KEY"]

session = requests.Session()
session.headers.update({
    "Content-Type": "application/json",
    "X-API-Key": TAM_OTP_API_KEY,
})


def tam_otp_request(path: str, payload: dict) -> dict:
    response = session.post(
        f"{TAM_API_URL}{path}",
        json=payload,
        timeout=15,
    )
    response.raise_for_status()
    return response.json()


def send_otp(phone: str, external_id: str) -> dict:
    return tam_otp_request("/otp/api/send", {
        "phone": phone,
        "purpose": "login",
        "externalId": external_id,
    })


def verify_otp(phone: str, code: str) -> bool:
    data = tam_otp_request("/otp/api/verify", {
        "phone": phone,
        "code": code,
    })
    return data.get("valid") is True


send_otp("9639XXXXXXXX", "user_123")
is_valid = verify_otp("9639XXXXXXXX", "123456")
print({"is_valid": is_valid})`,
  };
}

export default function OtpPage() {
  const [tab, setTab] = useState("send");
  const [activeLanguage, setActiveLanguage] = useState("javascript");
  const [sendForm, setSendForm] = useState({ phone: "", purpose: "verification" });
  const [verifyForm, setVerifyForm] = useState({ phone: "", code: "" });
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);
  const [sendResult, setSendResult] = useState(null);
  const [apiKeys, setApiKeys] = useState([]);
  const [newKey, setNewKey] = useState(null);
  const [keyLoading, setKeyLoading] = useState(false);
  const [keyError, setKeyError] = useState("");

  const apiBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  const examples = useMemo(() => buildExamples(apiBaseUrl), [apiBaseUrl]);
  const selectedLanguage = LANGUAGES.find((item) => item.id === activeLanguage) || LANGUAGES[0];
  const selectedCode = examples[selectedLanguage.id];

  const loadKeys = async () => {
    try {
      const { data } = await otpAPI.keys();
      setApiKeys(data.keys || []);
      setKeyError("");
    } catch (err) {
      setApiKeys([]);
      setKeyError(err?.response?.data?.error || "تعذر تحميل مفاتيح API");
    }
  };

  useEffect(() => {
    loadKeys();
  }, []);

  const handleSend = async () => {
    if (!sendForm.phone) return toast.error("أدخل رقم الهاتف أولاً");
    setSending(true);
    try {
      const { data } = await otpAPI.send(sendForm);
      setSendResult(data);
      toast.success("تم إرسال رمز التحقق");
    } catch (err) {
      toast.error(err?.response?.data?.error || "تعذر إرسال الرمز");
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async () => {
    if (!verifyForm.phone || !verifyForm.code) {
      return toast.error("رقم الهاتف والرمز مطلوبان");
    }
    setVerifying(true);
    try {
      const { data } = await otpAPI.verify(verifyForm);
      setResult(data);
    } catch (err) {
      toast.error(err?.response?.data?.error || "تعذر التحقق من الرمز");
    } finally {
      setVerifying(false);
    }
  };

  const handleCreateKey = async () => {
    setKeyLoading(true);
    try {
      const { data } = await otpAPI.createKey({ name: "تكامل التطبيق" });
      setNewKey(data.key);
      await loadKeys();
      toast.success("تم إنشاء مفتاح API");
    } catch (err) {
      toast.error(err?.response?.data?.error || "تعذر إنشاء مفتاح API");
    } finally {
      setKeyLoading(false);
    }
  };

  const handleRevokeKey = async (id) => {
    try {
      await otpAPI.revokeKey(id);
      await loadKeys();
      toast.success("تم إلغاء المفتاح");
    } catch (err) {
      toast.error(err?.response?.data?.error || "تعذر إلغاء المفتاح");
    }
  };

  return (
    <div className="animate-in space-y-6 max-w-6xl">
      <section className="rounded-2xl border border-dark-100 dark:border-dark-800 bg-white dark:bg-dark-900 overflow-hidden">
        <div className="grid lg:grid-cols-[1.35fr_.9fr]">
          <div className="p-6 lg:p-8">
            <div className="inline-flex items-center gap-2 badge badge-green mb-4">
              <Shield size={13} />
              WhatsApp Business OTP
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold leading-tight">
              واجهة API لإرسال رموز التحقق عبر واتساب الزبون
            </h1>
            <p className="text-sm lg:text-base text-dark-500 dark:text-dark-400 mt-3 leading-7 max-w-2xl">
              الزبون يربط حساب WhatsApp Business الخاص به داخل المنصة، ثم يولد مفتاح API خاص بتطبيقه.
              مطور التطبيق يستخدم المفتاح من السيرفر لإرسال رمز OTP والتحقق منه، والإرسال يتم من رقم واتساب المرتبط بالزبون نفسه.
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              <Link to="/dashboard/settings" className="btn-primary gap-2">
                <MessageCircle size={16} />
                إعداد واتساب بزنس
              </Link>
              <button onClick={handleCreateKey} disabled={keyLoading} className="btn-secondary gap-2">
                {keyLoading ? <Spinner size="sm" /> : <KeyRound size={16} />}
                توليد API key
              </button>
            </div>
          </div>
          <div className="bg-dark-50 dark:bg-dark-950 p-6 lg:p-8 border-t lg:border-t-0 lg:border-s border-dark-100 dark:border-dark-800">
            <div className="space-y-5">
              <Step
                number="1"
                icon={MessageCircle}
                title="ربط WhatsApp Business"
                text="أدخل Phone Number ID و Access Token وقالب OTP المعتمد من Meta."
              />
              <Step
                number="2"
                icon={KeyRound}
                title="توليد مفتاح الربط"
                text="كل زبون يملك مفتاح API مستقل. المفتاح يظهر مرة واحدة فقط ولا نخزنه كنص صريح."
              />
              <Step
                number="3"
                icon={Server}
                title="استدعاء API من تطبيق الزبون"
                text="تطبيق الزبون يستدعي الإرسال والتحقق من السيرفر الخاص به باستخدام X-API-Key."
              />
            </div>
          </div>
        </div>
      </section>

      <section className="grid lg:grid-cols-[.9fr_1.1fr] gap-4">
        <div className="card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold flex items-center gap-2">
                <KeyRound size={17} className="text-primary-500" />
                مفاتيح API
              </h2>
              <p className="text-sm text-dark-400 mt-1 leading-6">
                المفتاح يستخدم من backend التطبيق فقط. لا تضعه داخل JavaScript في المتصفح ولا داخل تطبيق الموبايل.
              </p>
            </div>
            <button onClick={handleCreateKey} disabled={keyLoading} className="btn-primary btn-sm gap-2">
              {keyLoading ? <Spinner size="sm" /> : <KeyRound size={14} />}
              مفتاح جديد
            </button>
          </div>

          {newKey && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-3">
              <p className="text-sm font-medium text-amber-700 dark:text-amber-300 mb-2">
                انسخ المفتاح الآن. لن يظهر مرة ثانية بعد مغادرة الصفحة.
              </p>
              <div className="flex gap-2">
                <code dir="ltr" className="flex-1 overflow-x-auto rounded-lg bg-white dark:bg-dark-900 p-2 text-xs text-left">
                  {newKey}
                </code>
                <CopyButton value={newKey} />
              </div>
            </div>
          )}

          {keyError && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-3 text-sm text-amber-700 dark:text-amber-300">
              {keyError}
            </div>
          )}

          <div className="space-y-2">
            {apiKeys.length === 0 ? (
              <div className="rounded-xl border border-dashed border-dark-200 dark:border-dark-700 p-5 text-center">
                <KeyRound className="mx-auto text-dark-300" size={30} />
                <p className="text-sm font-medium mt-2">لا يوجد مفاتيح بعد</p>
                <p className="text-xs text-dark-400 mt-1">أنشئ مفتاحاً وشاركه مع مطور التطبيق مرة واحدة فقط.</p>
              </div>
            ) : (
              apiKeys.map((key) => (
                <div key={key._id} className="flex items-center justify-between gap-3 rounded-xl border border-dark-100 dark:border-dark-800 p-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{key.name}</p>
                    <p className="text-xs text-dark-400 mt-1">
                      {key.keyPrefix}... | أنشئ {new Date(key.createdAt).toLocaleDateString("ar-SY")}
                      {key.lastUsedAt ? ` | آخر استخدام ${new Date(key.lastUsedAt).toLocaleDateString("ar-SY")}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => handleRevokeKey(key._id)}
                    className="btn-ghost p-2 text-red-500"
                    title="إلغاء المفتاح"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-semibold flex items-center gap-2">
                <Code2 size={17} className="text-blue-500" />
                شرح الربط للمطور
              </h2>
              <p className="text-sm text-dark-400 mt-1 leading-6 max-w-2xl">
                اختر لغة التطبيق، ثم انسخ الملف كما هو. الكود يحتوي دالتين واضحتين:
                واحدة لإرسال الرمز، والثانية للتحقق منه. ضع المفتاح في متغير بيئة باسم
                <span dir="ltr" className="font-mono mx-1 text-dark-600 dark:text-dark-200">TAM_OTP_API_KEY</span>
                داخل السيرفر.
              </p>
            </div>
            <div className="flex gap-1 bg-dark-100 dark:bg-dark-800 p-1 rounded-xl">
              {LANGUAGES.map((language) => (
                <button
                  key={language.id}
                  onClick={() => setActiveLanguage(language.id)}
                  className={clsx(
                    "px-3 py-2 rounded-lg text-xs font-semibold transition-all",
                    activeLanguage === language.id
                      ? "bg-white dark:bg-dark-700 shadow-sm text-dark-900 dark:text-dark-100"
                      : "text-dark-500 hover:text-dark-700 dark:hover:text-dark-200"
                  )}
                >
                  {language.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-2">
            <div className="rounded-xl bg-dark-50 dark:bg-dark-800/60 p-3">
              <p className="text-xs font-semibold">1. احفظ المفتاح</p>
              <p className="text-xs text-dark-400 mt-1 leading-5">لا ترسله للمتصفح. خزنه في environment variable.</p>
            </div>
            <div className="rounded-xl bg-dark-50 dark:bg-dark-800/60 p-3">
              <p className="text-xs font-semibold">2. أرسل الرمز</p>
              <p className="text-xs text-dark-400 mt-1 leading-5">استدع send endpoint عند طلب تسجيل الدخول أو التحقق.</p>
            </div>
            <div className="rounded-xl bg-dark-50 dark:bg-dark-800/60 p-3">
              <p className="text-xs font-semibold">3. تحقق من الرمز</p>
              <p className="text-xs text-dark-400 mt-1 leading-5">استدع verify endpoint بعد إدخال المستخدم للرمز.</p>
            </div>
          </div>

          <CodeEditor code={selectedCode} language={selectedLanguage} />
        </div>
      </section>

      <section className="card p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="font-semibold">اختبار سريع من لوحة التحكم</h2>
            <p className="text-sm text-dark-400 mt-1">
              هذا الاختبار يستخدم حسابك الحالي للتأكد من أن واتساب والقالب والإرسال يعملون قبل إعطاء المفتاح للمطور.
            </p>
          </div>
          <div className="flex gap-1 bg-dark-100 dark:bg-dark-800 p-1 rounded-xl">
            {[
              { k: "send", label: "إرسال" },
              { k: "verify", label: "تحقق" },
            ].map(({ k, label }) => (
              <button
                key={k}
                onClick={() => {
                  setTab(k);
                  setResult(null);
                  setSendResult(null);
                }}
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
        </div>

        {tab === "send" ? (
          <div className="grid md:grid-cols-[1fr_220px_auto] gap-3 items-end">
            <div>
              <label className="input-label">رقم الهاتف</label>
              <div className="relative">
                <Phone size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-dark-400" />
                <input
                  className="input ps-8"
                  placeholder="9639XXXXXXXX"
                  value={sendForm.phone}
                  onChange={(e) => setSendForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="input-label">الغرض</label>
              <select
                className="input"
                value={sendForm.purpose}
                onChange={(e) => setSendForm((f) => ({ ...f, purpose: e.target.value }))}
              >
                {PURPOSES.map((purpose) => (
                  <option key={purpose.value} value={purpose.value}>
                    {purpose.label}
                  </option>
                ))}
              </select>
            </div>
            <button onClick={handleSend} disabled={sending} className="btn-primary gap-2 h-[42px]">
              {sending ? <Spinner size="sm" /> : <Send size={15} />}
              إرسال الرمز
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-[1fr_180px_auto] gap-3 items-end">
            <div>
              <label className="input-label">رقم الهاتف</label>
              <input
                className="input"
                placeholder="9639XXXXXXXX"
                value={verifyForm.phone}
                onChange={(e) => setVerifyForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="input-label">رمز OTP</label>
              <input
                className="input text-center font-mono text-lg"
                placeholder="123456"
                maxLength={6}
                value={verifyForm.code}
                onChange={(e) => setVerifyForm((f) => ({ ...f, code: e.target.value.replace(/\D/g, "") }))}
              />
            </div>
            <button onClick={handleVerify} disabled={verifying} className="btn-primary gap-2 h-[42px]">
              {verifying ? <Spinner size="sm" /> : <CheckCircle size={15} />}
              تحقق
            </button>
          </div>
        )}

        {sendResult && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-3 text-sm text-green-700 dark:text-green-300">
            <div className="flex items-center gap-2 font-medium mb-1">
              <CheckCircle size={15} />
              تم الإرسال بنجاح
            </div>
            <p>ينتهي الرمز عند: {new Date(sendResult.expiresAt).toLocaleTimeString("ar-SY")}</p>
          </div>
        )}

        {result && (
          <div
            className={clsx(
              "rounded-xl p-3 text-sm flex items-start gap-2",
              result.valid
                ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300"
                : "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
            )}
          >
            {result.valid ? <CheckCircle size={15} className="mt-0.5 shrink-0" /> : <XCircle size={15} className="mt-0.5 shrink-0" />}
            <div>
              <p className="font-medium">{result.valid ? "الرمز صحيح" : "الرمز غير صحيح"}</p>
              {result.reason && <p className="mt-0.5">{result.reason}</p>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
