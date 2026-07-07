// src/pages/InboxPage.jsx
import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import toast from "react-hot-toast";
import {
  Search, Send, Sparkles, MessageSquare,
  RefreshCw, ChevronDown, Filter, CheckCheck,
  ArrowRightLeft, UserCheck, X, Lock, Target,
} from "lucide-react";
import { dealsAPI, inboxAPI } from "../services/api.js";
import { useInboxStore, useAuthStore } from "../store/index.js";
import {
  PlatformIcon, Avatar, Spinner, Empty, StatusBadge, Modal,
} from "../components/ui/index.jsx";

const PLATFORMS = ["", "WhatsApp", "Facebook", "Instagram"];
const STATUSES  = ["", "new", "replied", "closed"];

export default function InboxPage() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  const { user } = useAuthStore();
  const {
    conversations, activeConvId, messages, filter,
    setConversations, setActiveConv, setMessages,
    setFilter, loading, setLoading, loadingMessages, setLoadingMsg,
    updateConvStatus,
  } = useInboxStore();

  const [replyText, setReplyText]       = useState("");
  const [aiSuggestion, setAiSuggestion] = useState("");
  const [loadingAi, setLoadingAi]       = useState(false);
  const [sending, setSending]           = useState(false);
  const [search, setSearch]             = useState("");
  const [meta, setMeta]                 = useState(null);  // permissions & isTeamOwner
  const [showTransfer, setShowTransfer] = useState(false);
  const [availableMembers, setAvailableMembers] = useState([]);
  const [transferTo, setTransferTo]     = useState("");
  const [transferReason, setTransferReason] = useState("");
  const [transferring, setTransferring] = useState(false);
  const [showDeal, setShowDeal] = useState(false);
  const [creatingDeal, setCreatingDeal] = useState(false);
  const [dealForm, setDealForm] = useState({ title: "", value: "", currency: "USD", nextFollowUpAt: "" });
  const [blocked, setBlocked] = useState(null);
  const bottomRef = useRef(null);

  // Active conversation object
  const activeConv = conversations.find((c) => c._id === activeConvId);

  // Permissions
  const isOwner = meta?.isTeamOwner !== false;
  const perms = meta?.permissions || {};
  const canReply = isOwner || perms.replyToMessages;
  const canClose = isOwner || perms.closeConversations;
  const canTransfer = isOwner || perms.transferChats;
  const canUseAi = isOwner || perms.useAiSuggestions;

  // ── Load conversations ────────────────────────────────────────────
  const loadConversations = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.platform) params.platform = filter.platform;
      if (filter.status)   params.status   = filter.status;
      const { data } = await inboxAPI.list(params);
      setConversations(data.data || []);
      setMeta(data.meta?.context || data._meta || null);
    } catch (err) {
      if (err?.response?.status === 403) {
        setBlocked(err.response.data || {});
        setConversations([]);
      } else {
        toast.error(t("errorGeneric"));
      }
    } finally {
      setLoading(false);
    }
  }, [filter, setConversations, setLoading, t]);

  // ── Load messages for active conv ─────────────────────────────────
  const loadMessages = useCallback(async (id) => {
    if (!id) return;
    setLoadingMsg(true);
    try {
      const { data } = await inboxAPI.get(id);
      setMessages(data.data?.messages || []);
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setLoadingMsg(false);
    }
  }, [setMessages, setLoadingMsg, t]);

  useEffect(() => { loadConversations(); }, [filter]);
  useEffect(() => { loadMessages(activeConvId); }, [activeConvId]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  if (blocked) {
    return (
      <div className="card p-8 text-center max-w-xl mx-auto mt-10">
        <Lock className="mx-auto text-amber-500 mb-4" size={42} />
        <h1 className="text-xl font-bold mb-2">الميزة غير متاحة في باقتك</h1>
        <p className="text-sm text-dark-500 mb-5">
          {blocked.error || "تحتاج باقة تحتوي على خدمة CRM للوصول إلى صندوق الوارد."}
        </p>
        <Link to="/dashboard/billing" className="btn-primary inline-flex">
          عرض الباقات
        </Link>
      </div>
    );
  }

  // ── Filtered by search ────────────────────────────────────────────
  const displayed = conversations.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (c.customerName || c.customerId?.displayName || "")?.toLowerCase().includes(q) ||
      c.lastMessagePreview?.toLowerCase().includes(q)
    );
  });

  // ── Send reply ────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!replyText.trim() || !activeConvId || sending) return;
    setSending(true);
    try {
      const { data } = await inboxAPI.reply(activeConvId, { text: replyText });
      setReplyText("");
      setAiSuggestion("");
      // Optimistically add to messages
      useInboxStore.getState().addMessage({
        _id: Date.now(),
        content: replyText,
        direction: "outbound",
        receivedAt: new Date(),
        senderName: "أنت",
      });
      updateConvStatus(activeConvId, "replied");
      toast.success(t("sentSuccess"));
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setSending(false);
    }
  };

  // ── AI Suggest ────────────────────────────────────────────────────
  const handleAiSuggest = async () => {
    if (!activeConvId || loadingAi) return;
    setLoadingAi(true);
    try {
      const { data } = await inboxAPI.suggest(activeConvId);
      const suggestion = data.data?.suggestedReply || "";
      setAiSuggestion(suggestion);
      setReplyText(suggestion);
    } catch (err) {
      const msg = err?.response?.data?.error || t("errorGeneric");
      toast.error(typeof msg === "string" ? msg : msg?.message || t("errorGeneric"));
    } finally {
      setLoadingAi(false);
    }
  };

  // ── Mark as closed ────────────────────────────────────────────────
  const handleClose = async (id) => {
    try {
      await inboxAPI.setStatus(id, "closed");
      updateConvStatus(id, "closed");
      toast.success("تم إغلاق المحادثة");
    } catch {
      toast.error(t("errorGeneric"));
    }
  };

  // ── Transfer ──────────────────────────────────────────────────────
  const openTransfer = async () => {
    try {
      const { data } = await inboxAPI.available();
      setAvailableMembers(data.data || []);
      setShowTransfer(true);
    } catch {
      toast.error(t("errorGeneric"));
    }
  };

  const handleTransfer = async () => {
    if (!transferTo || !activeConvId) return;
    setTransferring(true);
    try {
      await inboxAPI.transfer(activeConvId, {
        toMemberId: transferTo,
        reason: transferReason,
      });
      toast.success("تم نقل المحادثة");
      setShowTransfer(false);
      setTransferTo("");
      setTransferReason("");
      loadConversations();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setTransferring(false);
    }
  };

  const openDealModal = () => {
    if (!activeConv?.customerId?._id) return;
    setDealForm({
      title: activeConv.customerName || activeConv.customerId?.displayName || "صفقة جديدة",
      value: "",
      currency: "USD",
      nextFollowUpAt: "",
    });
    setShowDeal(true);
  };

  const handleCreateDeal = async () => {
    if (!activeConv?.customerId?._id || !dealForm.title.trim() || creatingDeal) return;
    setCreatingDeal(true);
    try {
      await dealsAPI.create({
        customerId: activeConv.customerId._id,
        conversationId: activeConv._id,
        title: dealForm.title,
        value: Number(dealForm.value || 0),
        currency: dealForm.currency || "USD",
        source: activeConv.platform,
        nextFollowUpAt: dealForm.nextFollowUpAt || undefined,
      });
      toast.success("تم إنشاء الصفقة");
      setShowDeal(false);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setCreatingDeal(false);
    }
  };

  return (
    <div className="h-[calc(100vh-112px)] flex gap-4 animate-in">
      {/* ── Conversations List ──────────────────────────────────────── */}
      <div className="w-80 shrink-0 flex flex-col card overflow-hidden">
        {/* Header */}
        <div className="p-3 border-b border-dark-100 dark:border-dark-800 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{t("conversations")}</h2>
            <button onClick={loadConversations} className="btn-ghost p-1.5 text-dark-400">
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
          {/* Search */}
          <div className="relative">
            <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-dark-400" />
            <input
              className="input ps-8 py-2 text-xs"
              placeholder={t("search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {/* Filters */}
          <div className="flex gap-1.5 flex-wrap">
            {PLATFORMS.map((p) => (
              <button
                key={p}
                onClick={() => setFilter({ platform: p })}
                className={clsx(
                  "badge cursor-pointer transition-colors",
                  filter.platform === p ? "badge-green" : "badge-gray"
                )}
              >
                {p || t("allPlatforms")}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-dark-100 dark:divide-dark-800">
          {loading && (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          )}
          {!loading && displayed.length === 0 && (
            <Empty icon={MessageSquare} title={t("noData")} />
          )}
          {displayed.map((conv) => (
            <ConvItem
              key={conv._id}
              conv={conv}
              active={conv._id === activeConvId}
              onClick={() => setActiveConv(conv._id)}
              isOwner={isOwner}
            />
          ))}
        </div>
      </div>

      {/* ── Chat area ──────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col card overflow-hidden min-w-0">
        {activeConv ? (
          <>
            {/* Chat header */}
            <div className="flex items-center gap-3 p-4 border-b border-dark-100 dark:border-dark-800">
              <Avatar name={activeConv.customerName || activeConv.customerId?.displayName || "?"} size={38} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{activeConv.customerName || activeConv.customerId?.displayName || activeConv.platform}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <PlatformIcon platform={activeConv.platform} size={13} />
                  <span className="text-xs text-dark-400">{activeConv.platform}</span>
                  <StatusBadge status={activeConv.status} />
                  {/* Assigned badge */}
                  {activeConv.assignedTo && (
                    <span className="text-xs text-dark-400 flex items-center gap-1">
                      <UserCheck size={11} />
                      {activeConv.assignedTo.displayName || activeConv.assignedTo.email || t("assignedTo")}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-1">
                {/* Transfer button */}
                {canTransfer && activeConv.status !== "closed" && (
                  <button
                    onClick={openTransfer}
                    className="btn-secondary btn-sm gap-1.5"
                    title={t("transferChat")}
                  >
                    <ArrowRightLeft size={13} />
                    {t("transfer")}
                  </button>
                )}
                {activeConv.customerId?._id && (
                  <button
                    onClick={openDealModal}
                    className="btn-secondary btn-sm gap-1.5"
                    title="إنشاء صفقة"
                  >
                    <Target size={13} />
                    صفقة
                  </button>
                )}
                {/* Close button */}
                {canClose && activeConv.status !== "closed" && (
                  <button
                    onClick={() => handleClose(activeConv._id)}
                    className="btn-secondary btn-sm gap-1.5"
                  >
                    <CheckCheck size={13} />
                    إغلاق
                  </button>
                )}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingMessages && <div className="flex justify-center py-6"><Spinner /></div>}
              {messages.map((msg) => (
                <ChatBubble key={msg._id} msg={msg} isAr={isAr} />
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Reply box */}
            {canReply && activeConv.status !== "closed" && (
              <div className="p-4 border-t border-dark-100 dark:border-dark-800 space-y-2">
                {/* AI suggestion banner */}
                {aiSuggestion && (
                  <div className="text-xs bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 px-3 py-2 rounded-lg flex items-center gap-2">
                    <Sparkles size={13} />
                    <span>اقتراح الذكاء الاصطناعي</span>
                  </div>
                )}
                <div className="flex gap-2 items-end">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={t("typeMessage")}
                    rows={2}
                    className="input resize-none flex-1"
                  />
                  <div className="flex flex-col gap-1.5">
                    {canUseAi && (
                      <button
                        onClick={handleAiSuggest}
                        disabled={loadingAi}
                        title={t("suggestReply")}
                        className="btn btn-secondary p-2.5"
                      >
                        {loadingAi ? <Spinner size="sm" /> : <Sparkles size={16} />}
                      </button>
                    )}
                    <button
                      onClick={handleSend}
                      disabled={sending || !replyText.trim()}
                      className="btn btn-primary p-2.5"
                    >
                      {sending ? <Spinner size="sm" /> : <Send size={16} />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Closed notice */}
            {activeConv.status === "closed" && (
              <div className="p-4 border-t border-dark-100 dark:border-dark-800 text-center text-sm text-dark-400">
                هذه المحادثة مغلقة
              </div>
            )}

            {/* No reply permission notice */}
            {!canReply && activeConv.status !== "closed" && (
              <div className="p-4 border-t border-dark-100 dark:border-dark-800 text-center text-sm text-dark-400">
                لا تملك صلاحية الرد على الرسائل
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <Empty
              icon={MessageSquare}
              title="اختر محادثة"
              description="اختر محادثة من القائمة لعرض الرسائل والرد عليها"
            />
          </div>
        )}
      </div>

      {/* ── Transfer Modal ────────────────────────────────────────── */}
      <Modal
        open={showTransfer}
        onClose={() => setShowTransfer(false)}
        title={t("transferChat")}
        footer={
          <>
            <button onClick={() => setShowTransfer(false)} className="btn btn-secondary">{t("cancel")}</button>
            <button onClick={handleTransfer} disabled={transferring || !transferTo} className="btn btn-primary gap-1.5">
              {transferring ? <Spinner size="sm" /> : <ArrowRightLeft size={14} />}
              {t("transfer")}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="input-label">نقل إلى</label>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {availableMembers.map((m) => (
                <label
                  key={m._id}
                  className={clsx(
                    "flex items-center gap-2.5 p-2.5 rounded-lg cursor-pointer transition-colors",
                    transferTo === m._id
                      ? "bg-primary-50 dark:bg-primary-900/20 ring-1 ring-primary-500"
                      : "bg-dark-50 dark:bg-dark-800 hover:bg-dark-100 dark:hover:bg-dark-700"
                  )}
                >
                  <input
                    type="radio"
                    name="transferTo"
                    value={m._id}
                    checked={transferTo === m._id}
                    onChange={(e) => setTransferTo(e.target.value)}
                    className="accent-primary-500"
                  />
                  <Avatar name={m.displayName || m.email} size={28} />
                  <div>
                    <p className="text-sm font-medium">{m.displayName || m.email}</p>
                    <p className="text-xs text-dark-400">{m.email}</p>
                  </div>
                </label>
              ))}
              {availableMembers.length === 0 && (
                <p className="text-sm text-dark-400 text-center py-4">لا يوجد أعضاء متاحين</p>
              )}
            </div>
          </div>
          <div>
            <label className="input-label">سبب النقل (اختياري)</label>
            <input
              className="input"
              placeholder="مثال: الزبون بحاجة دعم تقني"
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={showDeal}
        onClose={() => setShowDeal(false)}
        title="إنشاء صفقة من المحادثة"
        footer={
          <>
            <button onClick={() => setShowDeal(false)} className="btn btn-secondary">{t("cancel")}</button>
            <button onClick={handleCreateDeal} disabled={creatingDeal || !dealForm.title.trim()} className="btn btn-primary gap-1.5">
              {creatingDeal ? <Spinner size="sm" /> : <Target size={14} />}
              إنشاء
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="input-label">عنوان الصفقة</label>
            <input
              className="input"
              value={dealForm.title}
              onChange={(e) => setDealForm((s) => ({ ...s, title: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="input-label">القيمة</label>
              <input
                type="number"
                min="0"
                className="input"
                value={dealForm.value}
                onChange={(e) => setDealForm((s) => ({ ...s, value: e.target.value }))}
              />
            </div>
            <div>
              <label className="input-label">العملة</label>
              <input
                className="input"
                value={dealForm.currency}
                onChange={(e) => setDealForm((s) => ({ ...s, currency: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="input-label">موعد المتابعة</label>
            <input
              type="datetime-local"
              className="input"
              value={dealForm.nextFollowUpAt}
              onChange={(e) => setDealForm((s) => ({ ...s, nextFollowUpAt: e.target.value }))}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ── Conversation List Item ────────────────────────────────────────────
function ConvItem({ conv, active, onClick, isOwner }) {
  const platformColor = {
    WhatsApp: "text-green-500", Facebook: "text-blue-500", Instagram: "text-pink-500",
  };
  return (
    <div
      onClick={onClick}
      className={clsx(
        "flex items-start gap-3 p-3 cursor-pointer transition-colors hover:bg-dark-50 dark:hover:bg-dark-800/60",
        active && "bg-primary-50 dark:bg-primary-900/10"
      )}
    >
      <div className="relative">
        <Avatar name={conv.customerName || conv.customerId?.displayName || conv.platform} size={40} />
        <div className={clsx("absolute -bottom-0.5 -end-0.5 rounded-full bg-white dark:bg-dark-900 p-0.5", platformColor[conv.platform])}>
          <PlatformIcon platform={conv.platform} size={11} />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium truncate">{conv.customerName || conv.customerId?.displayName || "عميل"}</p>
          <span className="text-[10px] text-dark-400 shrink-0">
            {conv.lastMessageAt ? format(new Date(conv.lastMessageAt), "HH:mm") : ""}
          </span>
        </div>
        <p className="text-xs text-dark-400 truncate mt-0.5">{conv.lastMessagePreview || "..."}</p>
        <div className="flex items-center gap-1.5 mt-1">
          <StatusBadge status={conv.status} />
          {conv.unreadCount > 0 && (
            <span className="badge bg-red-500 text-white text-[9px] px-1.5 py-0.5">
              {conv.unreadCount}
            </span>
          )}
          {/* Show assigned agent badge */}
          {conv.assignedTo && (
            <span className="text-[10px] text-dark-400 flex items-center gap-0.5">
              <UserCheck size={9} />
              {conv.assignedTo.displayName || conv.assignedTo.email?.split("@")[0] || ""}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Chat Bubble ────────────────────────────────────────────────────────
function ChatBubble({ msg, isAr }) {
  const isOut = msg.direction === "outbound";
  return (
    <div className={clsx("flex gap-2", isOut ? "justify-end" : "justify-start")}>
      {!isOut && <Avatar name={msg.senderName || "?"} size={28} />}
      <div
        className={clsx(
          "max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
          isOut
            ? "bg-primary-500 text-white rounded-ee-none"
            : "bg-white dark:bg-dark-800 text-dark-800 dark:text-dark-100 shadow-card dark:shadow-card-dark rounded-es-none"
        )}
      >
        {msg.aiGenerated && (
          <div className="flex items-center gap-1 text-[10px] opacity-70 mb-1">
            <Sparkles size={10} />
            <span>AI</span>
          </div>
        )}
        {/* Show sender name for outbound messages from team members */}
        {isOut && msg.senderName && msg.senderName !== "أنت" && msg.senderName !== "Support Team" && (
          <p className="text-[10px] opacity-70 mb-1">{msg.senderName}</p>
        )}
        <p className="whitespace-pre-wrap">{msg.content}</p>
        <p className={clsx("text-[10px] mt-1 opacity-60", isOut ? "text-end" : "text-start")}>
          {msg.receivedAt ? format(new Date(msg.receivedAt), "HH:mm") : ""}
        </p>
      </div>
    </div>
  );
}
