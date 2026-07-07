import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import clsx from "clsx";
import {
  Wallet,
  Receipt,
  UploadCloud,
  CheckCircle,
  Clock,
  XCircle,
  CreditCard,
  Package,
} from "lucide-react";
import { packageAPI, uploadAPI, walletAPI } from "../services/api.js";
import { Spinner } from "../components/ui/index.jsx";

const METHODS = [
  { value: "cash", label: "دفع نقدي" },
  { value: "sham_cash", label: "شام كاش" },
  { value: "bank_transfer", label: "تحويل بنكي" },
  { value: "usdt", label: "USDT يدوي" },
  { value: "manual", label: "طريقة يحددها الأدمن" },
];

export default function BillingPage() {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [packages, setPackages] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    method: "cash",
    amount: "",
    currency: "SYP",
    reference: "",
    proofUrl: "",
    notes: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const [walletRes, txRes, reqRes, pkgRes, subRes] = await Promise.all([
        walletAPI.get(),
        walletAPI.transactions({ limit: 10 }),
        walletAPI.rechargeRequests(),
        packageAPI.list(),
        packageAPI.mySub().catch(() => ({ data: { subscription: null } })),
      ]);

      setWallet(walletRes.data.wallet);
      setTransactions(txRes.data.transactions || []);
      setRequests(reqRes.data.requests || reqRes.data.rechargeRequests || []);
      setPackages(pkgRes.data.packages || []);
      setSubscription(subRes.data.subscription || null);
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل تحميل بيانات المحفظة");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleProofUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("media", file);
    setUploading(true);

    try {
      const { data } = await uploadAPI.media(formData);
      setForm((current) => ({ ...current, proofUrl: data.mediaUrl }));
      toast.success("تم رفع إثبات الدفع");
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل رفع الإثبات");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const submitRecharge = async () => {
    if (!form.amount || Number(form.amount) <= 0) {
      return toast.error("أدخل مبلغاً صحيحاً");
    }

    setSubmitting(true);
    try {
      await walletAPI.recharge({
        ...form,
        amount: Number(form.amount),
      });
      toast.success("تم إرسال طلب الشحن للمراجعة");
      setForm({
        method: "cash",
        amount: "",
        currency: "SYP",
        reference: "",
        proofUrl: "",
        notes: "",
      });
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل إرسال طلب الشحن");
    } finally {
      setSubmitting(false);
    }
  };

  const buyPackage = async (packageId) => {
    try {
      await packageAPI.buy({ packageId });
      toast.success("تم تفعيل الاشتراك من رصيد المحفظة");
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.error || "تعذر تفعيل الباقة");
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-5 animate-in">
      <div className="grid lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 card p-5 bg-gradient-to-br from-dark-900 to-dark-800 text-white border-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-white/60 text-sm">رصيد المحفظة</p>
              <p className="text-4xl font-black mt-2">
                {Number(wallet?.balance || 0).toLocaleString()} {wallet?.currency || "USD"}
              </p>
              <p className="text-white/60 text-sm mt-3">
                الدفع في سوريا يدوي. الرصيد لا يضاف إلا بعد مراجعة الأدمن لإثبات الدفع.
              </p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center">
              <Wallet size={28} />
            </div>
          </div>
        </section>

        <section className="card p-5">
          <p className="text-sm text-dark-400">الاشتراك الحالي</p>
          {subscription ? (
            <>
              <p className="text-2xl font-bold text-primary-500 mt-2">{subscription.packageId?.nameAr || subscription.packageId?.name}</p>
              <p className="text-sm text-dark-500 mt-1">
                ينتهي في {new Date(subscription.endDate).toLocaleDateString("ar-SY")}
              </p>
              <span className="badge badge-green mt-4">نشط</span>
            </>
          ) : (
            <div className="mt-4 flex items-start gap-3 text-amber-600">
              <Clock size={18} />
              <p className="text-sm">لا يوجد اشتراك نشط حالياً</p>
            </div>
          )}
        </section>
      </div>

      <div className="grid xl:grid-cols-[.9fr_1.1fr] gap-5">
        <section className="card p-5 space-y-4">
          <div>
            <p className="text-sm text-primary-500 font-semibold">طلب شحن يدوي</p>
            <h2 className="text-xl font-bold mt-1">أرسل إثبات الدفع للمراجعة</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="input-label">طريقة الدفع</label>
              <select
                className="input"
                value={form.method}
                onChange={(event) => setForm((current) => ({ ...current, method: event.target.value }))}
              >
                {METHODS.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">العملة</label>
              <select
                className="input"
                value={form.currency}
                onChange={(event) => setForm((current) => ({ ...current, currency: event.target.value }))}
              >
                {["SYP", "USD", "EUR", "SAR"].map((currency) => <option key={currency}>{currency}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="input-label">المبلغ</label>
            <input
              type="number"
              min="1"
              className="input"
              value={form.amount}
              onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
              placeholder="مثال: 250000"
            />
          </div>

          <div>
            <label className="input-label">رقم العملية أو ملاحظة المرجع</label>
            <input
              className="input"
              value={form.reference}
              onChange={(event) => setForm((current) => ({ ...current, reference: event.target.value }))}
              placeholder="رقم الإيصال، اسم المرسل، أو أي مرجع"
            />
          </div>

          <div>
            <label className="input-label">إثبات الدفع</label>
            <label className="border border-dashed border-dark-200 dark:border-dark-700 rounded-xl p-4 flex items-center gap-3 cursor-pointer">
              {uploading ? <Spinner /> : <UploadCloud size={20} className="text-primary-500" />}
              <span className="text-sm flex-1 truncate">
                {form.proofUrl || "ارفع صورة الإيصال أو لقطة التحويل"}
              </span>
              <input type="file" className="hidden" accept="image/*" onChange={handleProofUpload} />
            </label>
          </div>

          <div>
            <label className="input-label">ملاحظات إضافية</label>
            <textarea
              className="input resize-none"
              rows={3}
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              placeholder="أي تفاصيل تساعد الأدمن على التأكد من الدفع"
            />
          </div>

          <button onClick={submitRecharge} disabled={submitting} className="btn-primary w-full">
            {submitting ? <Spinner size="sm" /> : <Receipt size={17} />}
            إرسال طلب الشحن
          </button>
        </section>

        <section className="space-y-5">
          <div className="card p-5">
            <h2 className="font-bold mb-4">طلبات الشحن الأخيرة</h2>
            <div className="space-y-2">
              {requests.length === 0 && <p className="text-sm text-dark-400">لا توجد طلبات شحن بعد</p>}
              {requests.slice(0, 6).map((request) => (
                <div key={request._id} className="flex items-center gap-3 rounded-xl bg-dark-50 dark:bg-dark-800 p-3">
                  <StatusIcon status={request.status} />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{request.amount} {request.currency}</p>
                    <p className="text-xs text-dark-400">{request.method} · {new Date(request.createdAt).toLocaleDateString("ar-SY")}</p>
                  </div>
                  <span className={clsx("badge", badgeFor(request.status))}>{labelFor(request.status)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-bold mb-4">آخر الحركات</h2>
            <div className="space-y-2">
              {transactions.length === 0 && <p className="text-sm text-dark-400">لا توجد حركات بعد</p>}
              {transactions.map((tx) => (
                <div key={tx.transactionId || tx._id} className="flex items-center justify-between rounded-xl bg-dark-50 dark:bg-dark-800 p-3">
                  <div>
                    <p className="font-medium text-sm">{tx.description}</p>
                    <p className="text-xs text-dark-400">{tx.paymentMethod} · {tx.status}</p>
                  </div>
                  <p className={clsx("font-bold", tx.type === "payment" || tx.type === "gift_sent" ? "text-red-500" : "text-green-600")}>
                    {tx.type === "payment" || tx.type === "gift_sent" ? "-" : "+"}{tx.amount}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Package size={20} className="text-primary-500" />
          <h2 className="text-xl font-bold">الباقات</h2>
        </div>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {packages.map((pkg) => {
            const current = subscription?.packageId?._id === pkg._id;
            return (
              <div key={pkg._id} className={clsx("border rounded-2xl p-4 flex flex-col", current ? "border-primary-500" : "border-dark-200 dark:border-dark-700")}>
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="font-bold text-lg">{pkg.nameAr || pkg.name}</p>
                    <p className="text-sm text-dark-400 mt-1">{pkg.descriptionAr || pkg.description}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-2xl font-black text-primary-500">{pkg.price}</p>
                    <p className="text-xs text-dark-400">{pkg.currency}</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-sm text-dark-500 flex-1">
                  <Feature label={`${pkg.maxAccounts} حسابات`} />
                  <Feature label={`${pkg.maxCustomers} عميل`} />
                  <Feature label={`${pkg.maxAiRepliesPerMonth === -1 ? "غير محدود" : pkg.maxAiRepliesPerMonth} رد ذكي شهرياً`} />
                </div>
                <button
                  disabled={current}
                  onClick={() => buyPackage(pkg._id)}
                  className={clsx("mt-4 w-full", current ? "btn-secondary" : "btn-primary")}
                >
                  {current ? "الباقة الحالية" : "تفعيل من رصيد المحفظة"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Feature({ label }) {
  return (
    <div className="flex items-center gap-2">
      <CheckCircle size={14} className="text-primary-500" />
      <span>{label}</span>
    </div>
  );
}

function StatusIcon({ status }) {
  if (status === "approved") return <CheckCircle className="text-green-500" size={19} />;
  if (status === "rejected") return <XCircle className="text-red-500" size={19} />;
  return <Clock className="text-amber-500" size={19} />;
}

function badgeFor(status) {
  return status === "approved" ? "badge-green" : status === "rejected" ? "badge-red" : "badge-yellow";
}

function labelFor(status) {
  return status === "approved" ? "مقبول" : status === "rejected" ? "مرفوض" : "بانتظار المراجعة";
}
