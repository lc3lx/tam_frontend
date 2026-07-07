import { useState } from "react";
import toast from "react-hot-toast";
import clsx from "clsx";
import {
  Send,
  UploadCloud,
  Image as ImageIcon,
  Video,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { postAPI, uploadAPI } from "../services/api.js";
import { PlatformIcon, Spinner } from "../components/ui/index.jsx";

const PLATFORMS = ["Twitter", "Facebook", "Instagram", "TikTok", "LinkedIn", "YouTube"];

export default function PublishingPage() {
  const [content, setContent] = useState("");
  const [platforms, setPlatforms] = useState(["Facebook"]);
  const [media, setMedia] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [results, setResults] = useState(null);

  const togglePlatform = (platform) => {
    setPlatforms((current) =>
      current.includes(platform)
        ? current.filter((item) => item !== platform)
        : [...current, platform]
    );
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("media", file);
    setUploading(true);

    try {
      const { data } = await uploadAPI.media(formData);
      setMedia({
        url: data.mediaUrl,
        type: data.type,
        name: data.originalName,
      });
      toast.success("تم رفع الملف بنجاح");
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل رفع الملف");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handlePublish = async () => {
    if (!content.trim()) return toast.error("اكتب محتوى المنشور أولاً");
    if (platforms.length === 0) return toast.error("اختر منصة واحدة على الأقل");

    setPublishing(true);
    setResults(null);

    try {
      const payload = {
        content,
        platforms,
        imageUrl: media?.type === "image" ? media.url : undefined,
        videoUrl: media?.type === "video" ? media.url : undefined,
      };
      const { data } = await postAPI.publish(payload);
      setResults(data);
      toast.success("تم إرسال طلب النشر");
    } catch (error) {
      toast.error(error?.response?.data?.error || "فشل النشر");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="grid xl:grid-cols-[1.1fr_.9fr] gap-5 animate-in">
      <section className="card p-5 space-y-5">
        <div>
          <p className="text-sm text-primary-500 font-semibold">مركز النشر</p>
          <h1 className="text-2xl font-bold mt-1">أنشئ منشوراً متعدد المنصات</h1>
          <p className="text-sm text-dark-500 mt-1">
            ارفع الوسائط من حسابك فقط، ثم اختر المنصات. هذا يمنع الروابط الخارجية غير الآمنة ويحافظ على جودة النشر.
          </p>
        </div>

        <div>
          <label className="input-label">محتوى المنشور</label>
          <textarea
            className="input min-h-[180px] resize-none text-base leading-8"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="اكتب الفكرة، العرض، أو الرسالة التي تريد نشرها..."
          />
          <div className="flex justify-between text-xs text-dark-400 mt-2">
            <span>{content.length} حرف</span>
            <span>يفضل إبقاء النص مختصراً لتوافق أفضل بين المنصات</span>
          </div>
        </div>

        <div>
          <label className="input-label">المنصات</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PLATFORMS.map((platform) => (
              <button
                key={platform}
                onClick={() => togglePlatform(platform)}
                className={clsx(
                  "border rounded-xl px-3 py-3 flex items-center gap-2 text-sm transition-all",
                  platforms.includes(platform)
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                    : "border-dark-200 dark:border-dark-700 hover:bg-dark-50 dark:hover:bg-dark-800"
                )}
              >
                <PlatformIcon platform={platform} size={17} />
                <span>{platform}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="border border-dashed border-dark-200 dark:border-dark-700 rounded-2xl p-4">
          <label className="flex flex-col sm:flex-row sm:items-center gap-3 cursor-pointer">
            <div className="w-12 h-12 rounded-xl bg-dark-100 dark:bg-dark-800 flex items-center justify-center">
              {uploading ? <Spinner /> : <UploadCloud size={22} className="text-primary-500" />}
            </div>
            <div className="flex-1">
              <p className="font-semibold">ارفع صورة أو فيديو</p>
              <p className="text-sm text-dark-400">الملفات تحفظ داخل مساحة المستخدم وتستخدم كرابط آمن للنشر.</p>
            </div>
            <span className="btn-secondary btn-sm">اختيار ملف</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={handleUpload}
            />
          </label>

          {media && (
            <div className="mt-4 flex items-center gap-3 bg-dark-50 dark:bg-dark-800 rounded-xl p-3">
              {media.type === "image" ? <ImageIcon size={18} /> : <Video size={18} />}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{media.name}</p>
                <p className="text-xs text-dark-400 truncate">{media.url}</p>
              </div>
              <CheckCircle size={18} className="text-green-500" />
            </div>
          )}
        </div>

        <button onClick={handlePublish} disabled={publishing} className="btn-primary btn-lg w-full">
          {publishing ? <Spinner size="sm" /> : <Send size={18} />}
          نشر الآن
        </button>
      </section>

      <aside className="space-y-5">
        <div className="card p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-amber-500 shrink-0" size={22} />
            <div>
              <h2 className="font-semibold">قواعد جودة قبل النشر</h2>
              <p className="text-sm text-dark-500 mt-2 leading-7">
                اربط الحسابات من الإعدادات، تأكد من وجود اشتراك نشط، واستخدم وسائط مرفوعة من النظام. إنستغرام وتيك توك قد يحتاجان صورة أو فيديو حسب سياسة المنصة.
              </p>
            </div>
          </div>
        </div>

        {results && (
          <div className="card p-5">
            <h2 className="font-semibold mb-3">نتيجة النشر</h2>
            <div className="space-y-2">
              {Object.entries(results).map(([platform, result]) => (
                <div key={platform} className="flex items-start gap-3 rounded-xl bg-dark-50 dark:bg-dark-800 p-3">
                  <PlatformIcon platform={platform} size={17} />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{platform}</p>
                    <p className={clsx("text-xs mt-1", result.error ? "text-red-500" : "text-green-600")}>
                      {result.error || result.message || "تمت المعالجة"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
