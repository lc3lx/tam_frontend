import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CreditCard,
  Package,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
} from "lucide-react";
import { Empty, Spinner } from "../components/ui/index.jsx";
import { knowledgeAPI } from "../services/api.js";

const blankProduct = {
  name: "",
  price: "",
  sku: "",
  category: "",
  availability: "available",
  description: "",
  shipping: "",
  payment: "",
};

const blankPolicy = { shipping: "", payment: "" };

function apiError(err, fallback) {
  const error = err?.response?.data?.error;
  return error?.message || error || fallback;
}

function buildProductContent(product) {
  const availability = {
    available: "متوفر",
    preorder: "طلب مسبق",
    out_of_stock: "غير متوفر حالياً",
  }[product.availability] || product.availability;

  return [
    `اسم المنتج: ${product.name}`,
    product.price && `السعر: ${product.price}`,
    product.sku && `الكود: ${product.sku}`,
    product.category && `التصنيف: ${product.category}`,
    `الحالة: ${availability}`,
    product.description && `الوصف: ${product.description}`,
    product.shipping && `ملاحظات الشحن: ${product.shipping}`,
    product.payment && `ملاحظات الدفع: ${product.payment}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export default function ProductsPage() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(null);
  const [product, setProduct] = useState(blankProduct);
  const [policy, setPolicy] = useState(blankPolicy);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await knowledgeAPI.list({ limit: 100 });
      setSources(data.data || []);
    } catch (err) {
      toast.error(apiError(err, "تعذر تحميل بيانات المنتجات"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const productSources = useMemo(
    () => sources.filter((source) => source.type === "product"),
    [sources]
  );
  const policySources = useMemo(
    () => sources.filter((source) => source.type === "policy"),
    [sources]
  );

  const createProduct = async () => {
    if (!product.name.trim() || savingProduct) return;
    setSavingProduct(true);
    try {
      const payload = {
        title: `منتج: ${product.name.trim()}`,
        type: "product",
        content: buildProductContent(product),
      };
      const { data } = await knowledgeAPI.create(payload);
      setSources((items) => [data.data, ...items]);
      setProduct(blankProduct);
      toast.success("تمت إضافة المنتج لقاعدة الذكاء");
    } catch (err) {
      toast.error(apiError(err, "تعذر حفظ المنتج"));
    } finally {
      setSavingProduct(false);
    }
  };

  const createPolicy = async (kind) => {
    const content = policy[kind]?.trim();
    if (!content || savingPolicy) return;
    setSavingPolicy(kind);
    try {
      const title = kind === "shipping" ? "سياسة الشحن والتوصيل" : "طرق الدفع المعتمدة";
      const { data } = await knowledgeAPI.create({
        title,
        type: "policy",
        content,
      });
      setSources((items) => [data.data, ...items]);
      setPolicy((state) => ({ ...state, [kind]: "" }));
      toast.success("تم حفظ السياسة لردود الذكاء");
    } catch (err) {
      toast.error(apiError(err, "تعذر حفظ السياسة"));
    } finally {
      setSavingPolicy(null);
    }
  };

  const remove = async (id) => {
    try {
      await knowledgeAPI.remove(id);
      setSources((items) => items.filter((source) => source._id !== id));
      toast.success("تم الحذف");
    } catch (err) {
      toast.error(apiError(err, "تعذر حذف العنصر"));
    }
  };

  return (
    <div className="grid xl:grid-cols-[460px_1fr] gap-5 animate-in">
      <div className="space-y-5">
        <section className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Package size={18} className="text-primary-500" />
            <h1 className="font-bold text-lg">المنتجات</h1>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="input-label">اسم المنتج</label>
              <input
                className="input"
                value={product.name}
                onChange={(e) => setProduct((state) => ({ ...state, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="input-label">السعر</label>
              <input
                className="input"
                value={product.price}
                onChange={(e) => setProduct((state) => ({ ...state, price: e.target.value }))}
              />
            </div>
            <div>
              <label className="input-label">الكود</label>
              <input
                className="input"
                value={product.sku}
                onChange={(e) => setProduct((state) => ({ ...state, sku: e.target.value }))}
              />
            </div>
            <div>
              <label className="input-label">التصنيف</label>
              <input
                className="input"
                value={product.category}
                onChange={(e) => setProduct((state) => ({ ...state, category: e.target.value }))}
              />
            </div>
            <div>
              <label className="input-label">الحالة</label>
              <select
                className="input"
                value={product.availability}
                onChange={(e) => setProduct((state) => ({ ...state, availability: e.target.value }))}
              >
                <option value="available">متوفر</option>
                <option value="preorder">طلب مسبق</option>
                <option value="out_of_stock">غير متوفر</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="input-label">الوصف</label>
              <textarea
                className="input min-h-[96px] resize-y"
                value={product.description}
                onChange={(e) => setProduct((state) => ({ ...state, description: e.target.value }))}
              />
            </div>
            <div>
              <label className="input-label">ملاحظات الشحن</label>
              <textarea
                className="input min-h-[84px] resize-y"
                value={product.shipping}
                onChange={(e) => setProduct((state) => ({ ...state, shipping: e.target.value }))}
              />
            </div>
            <div>
              <label className="input-label">ملاحظات الدفع</label>
              <textarea
                className="input min-h-[84px] resize-y"
                value={product.payment}
                onChange={(e) => setProduct((state) => ({ ...state, payment: e.target.value }))}
              />
            </div>
          </div>
          <button
            onClick={createProduct}
            disabled={savingProduct || !product.name.trim()}
            className="btn-primary w-full mt-4 gap-1.5"
          >
            {savingProduct ? <Spinner size="sm" /> : <Plus size={15} />}
            إضافة المنتج
          </button>
        </section>

        <section className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Truck size={18} className="text-blue-500" />
            <h2 className="font-bold text-lg">الشحن والدفع</h2>
          </div>
          <div className="space-y-3">
            <div>
              <label className="input-label">سياسة الشحن والتوصيل</label>
              <textarea
                className="input min-h-[96px] resize-y"
                value={policy.shipping}
                onChange={(e) => setPolicy((state) => ({ ...state, shipping: e.target.value }))}
              />
              <button
                onClick={() => createPolicy("shipping")}
                disabled={Boolean(savingPolicy) || !policy.shipping.trim()}
                className="btn-secondary btn-sm mt-2 gap-1.5"
              >
                {savingPolicy === "shipping" ? <Spinner size="sm" /> : <Truck size={14} />}
                حفظ الشحن
              </button>
            </div>
            <div>
              <label className="input-label">طرق الدفع</label>
              <textarea
                className="input min-h-[96px] resize-y"
                value={policy.payment}
                onChange={(e) => setPolicy((state) => ({ ...state, payment: e.target.value }))}
              />
              <button
                onClick={() => createPolicy("payment")}
                disabled={Boolean(savingPolicy) || !policy.payment.trim()}
                className="btn-secondary btn-sm mt-2 gap-1.5"
              >
                {savingPolicy === "payment" ? <Spinner size="sm" /> : <CreditCard size={14} />}
                حفظ الدفع
              </button>
            </div>
          </div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="p-4 border-b border-dark-100 dark:border-dark-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">بيانات يستخدمها موظف الذكاء</h2>
            <p className="text-xs text-dark-400 mt-1">المنتجات والسياسات هنا تدخل في ردود واتساب وفيسبوك وإنستغرام.</p>
          </div>
          <button onClick={load} className="btn-secondary btn-sm gap-1.5">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            تحديث
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : productSources.length === 0 && policySources.length === 0 ? (
          <Empty
            icon={Package}
            title="لا توجد منتجات بعد"
            description="أضف المنتجات وسياسات الشحن والدفع حتى يستطيع الذكاء الرد بثقة."
          />
        ) : (
          <div className="divide-y divide-dark-100 dark:divide-dark-800">
            {[...productSources, ...policySources].map((source) => (
              <article key={source._id} className="p-4 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600">
                  {source.type === "product" ? <Package size={16} /> : <CreditCard size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold truncate">{source.title}</h3>
                    <span className="badge-gray">{source.type === "product" ? "منتج" : "سياسة"}</span>
                    {!source.isActive && <span className="badge-gray">معطل</span>}
                  </div>
                  <p className="text-xs text-dark-400 mt-1">{source.chunks?.length || 0} مقطع معرفة</p>
                  <p className="text-sm text-dark-500 mt-2 line-clamp-3 whitespace-pre-line">{source.chunks?.[0]?.text}</p>
                </div>
                <button onClick={() => remove(source._id)} className="btn-ghost p-2 text-red-500">
                  <Trash2 size={15} />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
