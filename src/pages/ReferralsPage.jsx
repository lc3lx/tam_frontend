import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Copy, Gift, Users, Trophy, WalletCards } from "lucide-react";
import { referralAPI } from "../services/api.js";
import { Spinner } from "../components/ui/index.jsx";

export default function ReferralsPage() {
  const [data, setData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      referralAPI.me().then((res) => setData(res.data)),
      referralAPI.leaderboard().then((res) => setLeaderboard(res.data.leaderboard || [])).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(data?.referralLink || "");
      toast.success("تم نسخ رابط الإحالة");
    } catch {
      toast.error("تعذر نسخ الرابط");
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-5 animate-in">
      <section className="card p-6 bg-gradient-to-br from-primary-500 to-accent-500 text-white border-0 overflow-hidden relative">
        <div className="absolute -top-10 -end-10 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative">
          <p className="text-white/75 text-sm">برنامج الإحالات</p>
          <h1 className="text-3xl font-black mt-2">اكسب عمولة من أول شحن مؤكد</h1>
          <p className="text-white/75 mt-2 max-w-2xl">
            العمولة لا تُحتسب إلا بعد أن يوافق الأدمن يدوياً على أول طلب شحن للمستخدم المُحال.
          </p>
        </div>
      </section>

      <div className="grid sm:grid-cols-3 gap-4">
        <Stat icon={Users} label="إجمالي الإحالات" value={data?.stats?.total || 0} />
        <Stat icon={Gift} label="إحالات مؤهلة" value={data?.stats?.completed || 0} />
        <Stat icon={WalletCards} label="العمولات" value={`${data?.stats?.totalCommissionEarned || 0}$`} />
      </div>

      <section className="card p-5">
        <h2 className="font-bold mb-3">رابطك الخاص</h2>
        <div className="flex flex-col md:flex-row gap-2">
          <input className="input font-mono text-sm" readOnly value={data?.referralLink || ""} />
          <button onClick={copyLink} className="btn-primary md:w-auto">
            <Copy size={16} />
            نسخ الرابط
          </button>
        </div>
        <p className="text-sm text-dark-400 mt-3">كود الإحالة: <span className="font-mono text-dark-700 dark:text-dark-200">{data?.referralCode}</span></p>
      </section>

      <div className="grid lg:grid-cols-[1.2fr_.8fr] gap-5">
        <section className="card p-5">
          <h2 className="font-bold mb-4">إحالاتك</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-dark-500 border-b border-dark-100 dark:border-dark-800">
                  <th className="text-start p-3">المستخدم</th>
                  <th className="text-start p-3">الحالة</th>
                  <th className="text-start p-3">أول شحن</th>
                  <th className="text-start p-3">العمولة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-100 dark:divide-dark-800">
                {(data?.referrals || []).length === 0 && (
                  <tr><td colSpan={4} className="p-6 text-center text-dark-400">لا توجد إحالات بعد</td></tr>
                )}
                {(data?.referrals || []).map((referral) => (
                  <tr key={referral._id}>
                    <td className="p-3">
                      <p className="font-medium">{referral.referredUserId?.username || "مستخدم"}</p>
                      <p className="text-xs text-dark-400">{referral.referredUserId?.email}</p>
                    </td>
                    <td className="p-3"><Status status={referral.status} /></td>
                    <td className="p-3">{referral.firstRechargeAmount || 0}</td>
                    <td className="p-3">{referral.commissionAmount || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Trophy size={19} className="text-amber-500" />
            <h2 className="font-bold">أفضل المحيلين</h2>
          </div>
          <div className="space-y-2">
            {leaderboard.length === 0 && <p className="text-sm text-dark-400">لا توجد بيانات كافية بعد</p>}
            {leaderboard.map((user, index) => (
              <div key={user._id} className="flex items-center gap-3 rounded-xl bg-dark-50 dark:bg-dark-800 p-3">
                <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-bold">
                  {index + 1}
                </span>
                <div className="flex-1">
                  <p className="font-medium text-sm">{user.username}</p>
                  <p className="text-xs text-dark-400">{user.totalReferrals} إحالة</p>
                </div>
                <span className="text-sm font-bold">{user.totalCommissionEarned || 0}$</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="card p-5">
      <Icon size={22} className="text-primary-500" />
      <p className="text-3xl font-black mt-4">{value}</p>
      <p className="text-sm text-dark-400 mt-1">{label}</p>
    </div>
  );
}

function Status({ status }) {
  const map = {
    pending: "badge-yellow",
    completed: "badge-green",
    paid: "badge-blue",
  };
  const labels = {
    pending: "بانتظار أول شحن",
    completed: "مؤهلة",
    paid: "مدفوعة",
  };

  return <span className={`badge ${map[status] || "badge-gray"}`}>{labels[status] || status}</span>;
}
