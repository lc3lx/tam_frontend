// src/components/ui/PlatformIcon.jsx
import { MessageCircle } from "lucide-react";
import clsx from "clsx";

export function PlatformIcon({ platform, size = 16, className }) {
  const cls = clsx("shrink-0", className);
  const s = size;
  if (platform === "WhatsApp")
    return <MessageCircle size={s} className={clsx(cls, "text-green-500")} />;
  if (platform === "Facebook")
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" className={clsx(cls, "text-blue-500")}>
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>
    );
  if (platform === "Instagram")
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" className={clsx(cls, "text-pink-500")}>
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
      </svg>
    );
  const genericColors = {
    Twitter: "text-sky-500",
    TikTok: "text-dark-900 dark:text-white",
    LinkedIn: "text-blue-700",
    YouTube: "text-red-600",
    Telegram: "text-sky-500",
  };
  return <MessageCircle size={s} className={clsx(cls, genericColors[platform] || "text-dark-400")} />;
}

// Status badge component
export function StatusBadge({ status }) {
  const map = {
    new:     "badge-blue",
    replied: "badge-green",
    closed:  "badge-gray",
    active:  "badge-green",
    inactive:"badge-gray",
    converted:"badge-yellow",
  };
  const labels = {
    new: "جديد", replied: "تم الرد", closed: "مغلق",
    active: "نشط", inactive: "غير نشط", converted: "تحوّل",
  };
  return <span className={clsx("badge", map[status] || "badge-gray")}>{labels[status] || status}</span>;
}

// Loading spinner
export function Spinner({ size = "md", className }) {
  const sizes = { sm: "w-4 h-4 border-2", md: "w-6 h-6 border-2", lg: "w-10 h-10 border-3" };
  return (
    <div
      className={clsx(
        "rounded-full border-current border-t-transparent animate-spin text-primary-500",
        sizes[size], className
      )}
    />
  );
}

// Empty state
export function Empty({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
      {Icon && <Icon className="text-dark-300 dark:text-dark-600" size={48} strokeWidth={1.5} />}
      <p className="font-semibold text-dark-700 dark:text-dark-300">{title}</p>
      {description && <p className="text-sm text-dark-500 max-w-xs">{description}</p>}
      {action}
    </div>
  );
}

// Avatar with initials fallback
export function Avatar({ name = "", src, size = 36, className }) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  const colors = [
    "bg-primary-500", "bg-accent-500", "bg-purple-500",
    "bg-pink-500", "bg-orange-500", "bg-teal-500",
  ];
  const color = colors[(name?.charCodeAt(0) || 0) % colors.length];

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        style={{ width: size, height: size }}
        className={clsx("rounded-full object-cover shrink-0", className)}
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size }}
      className={clsx(
        "rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0",
        color, className
      )}
    >
      {initials || "?"}
    </div>
  );
}

// Confirm dialog
export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 card w-full max-w-md p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">{title}</h3>
          <button onClick={onClose} className="btn-ghost btn-sm p-1.5">✕</button>
        </div>
        <div className="mb-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 pt-2 border-t border-dark-100 dark:border-dark-700">{footer}</div>}
      </div>
    </div>
  );
}
