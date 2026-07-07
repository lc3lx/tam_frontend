import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, Circle, Rocket, X } from "lucide-react";
import { onboardingAPI } from "../services/api.js";
import { Spinner } from "./ui/index.jsx";

export default function OnboardingPanel() {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    onboardingAPI
      .get()
      .then((res) => setState(res.data))
      .finally(() => setLoading(false));
  }, []);

  const dismiss = async () => {
    await onboardingAPI.update({ dismissed: true });
    setState((current) => ({ ...current, dismissed: true }));
  };

  if (loading) {
    return (
      <div className="card p-4 flex items-center gap-3">
        <Spinner size="sm" />
        <span className="text-sm text-dark-500">جاري تجهيز خطوات البداية...</span>
      </div>
    );
  }

  if (!state || state.dismissed || state.complete) return null;

  const completed = state.steps.filter((step) => step.completed).length;
  const percent = Math.round((completed / state.steps.length) * 100);

  return (
    <section className="card p-5 border-primary-200 dark:border-primary-900">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-300 flex items-center justify-center shrink-0">
          <Rocket size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">إعداد النظام لأول مرة</h2>
              <p className="text-sm text-dark-500 mt-1">
                أكمل هذه الخطوات حتى يعمل CRM، الذكاء الاصطناعي، والفريق بأفضل شكل.
              </p>
            </div>
            <button onClick={dismiss} className="btn-ghost p-1.5 text-dark-400">
              <X size={16} />
            </button>
          </div>

          <div className="mt-4 h-2 bg-dark-100 dark:bg-dark-800 rounded-full overflow-hidden">
            <div className="h-full bg-primary-500 rounded-full" style={{ width: `${percent}%` }} />
          </div>

          <div className="grid md:grid-cols-5 gap-2 mt-4">
            {state.steps.map((step) => (
              <Link
                key={step.key}
                to={step.link}
                className="rounded-xl border border-dark-100 dark:border-dark-800 p-3 hover:bg-dark-50 dark:hover:bg-dark-800 transition-colors"
              >
                <div className="flex items-center gap-2">
                  {step.completed ? (
                    <CheckCircle size={16} className="text-green-500" />
                  ) : (
                    <Circle size={16} className="text-dark-300" />
                  )}
                  <span className="text-sm font-medium truncate">{step.title}</span>
                </div>
                <p className="text-xs text-dark-400 mt-2 leading-5">{step.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
