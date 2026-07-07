// src/pages/TeamPage.jsx
import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import toast from "react-hot-toast";
import {
  UsersRound, Shield, Clock, Plus, Trash2, Copy, Check,
  Mail, Edit3, ToggleLeft, ToggleRight, UserPlus, ChevronDown,
  AlertCircle, X,
} from "lucide-react";
import { teamAPI, roleAPI, shiftAPI } from "../services/api.js";
import { Spinner, Empty, Modal, Avatar } from "../components/ui/index.jsx";

const TABS = [
  { key: "members", icon: UsersRound, labelKey: "teamMembers" },
  { key: "roles",   icon: Shield,     labelKey: "roles" },
  { key: "shifts",  icon: Clock,      labelKey: "shifts" },
];

const DAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const PERMISSION_GROUPS = [
  {
    key: "inbox",
    label: "صندوق الوارد",
    labelEn: "Inbox",
    perms: [
      { key: "viewConversations", label: "عرض المحادثات",      labelEn: "View Conversations" },
      { key: "replyToMessages",   label: "الرد على الرسائل",    labelEn: "Reply to Messages" },
      { key: "closeConversations",label: "إغلاق المحادثات",     labelEn: "Close Conversations" },
      { key: "transferChats",     label: "نقل المحادثات",       labelEn: "Transfer Chats" },
      { key: "useAiSuggestions",  label: "اقتراحات AI",         labelEn: "AI Suggestions" },
      { key: "viewCustomerPhone", label: "رؤية رقم الزبون",     labelEn: "View Customer Phone" },
    ],
  },
  {
    key: "crm",
    label: "إدارة العملاء",
    labelEn: "CRM",
    perms: [
      { key: "viewCustomers",  label: "عرض العملاء",   labelEn: "View Customers" },
      { key: "editCustomers",  label: "تعديل العملاء",  labelEn: "Edit Customers" },
      { key: "deleteCustomers",label: "حذف العملاء",    labelEn: "Delete Customers" },
      { key: "addTags",        label: "إضافة تصنيفات",  labelEn: "Add Tags" },
    ],
  },
  {
    key: "automation",
    label: "الأتمتة",
    labelEn: "Automation",
    perms: [
      { key: "viewFlows",   label: "عرض التدفقات",  labelEn: "View Flows" },
      { key: "editFlows",   label: "تعديل التدفقات", labelEn: "Edit Flows" },
      { key: "deleteFlows", label: "حذف التدفقات",   labelEn: "Delete Flows" },
    ],
  },
  {
    key: "broadcasting",
    label: "البث",
    labelEn: "Broadcasting",
    perms: [
      { key: "sendBroadcast", label: "إرسال بث",      labelEn: "Send Broadcast" },
      { key: "viewStats",     label: "عرض الإحصائيات", labelEn: "View Stats" },
    ],
  },
  {
    key: "publishing",
    label: "النشر",
    labelEn: "Publishing",
    perms: [
      { key: "createPosts",  label: "إنشاء منشورات", labelEn: "Create Posts" },
      { key: "schedulePosts",label: "جدولة منشورات",  labelEn: "Schedule Posts" },
    ],
  },
  {
    key: "settings",
    label: "الإعدادات",
    labelEn: "Settings",
    perms: [
      { key: "viewSettings",   label: "عرض الإعدادات",   labelEn: "View Settings" },
      { key: "editAiSettings", label: "تعديل إعدادات AI", labelEn: "Edit AI Settings" },
      { key: "manageAccounts", label: "إدارة الحسابات",   labelEn: "Manage Accounts" },
    ],
  },
];

const STATUS_COLOR = {
  active:   "badge-green",
  pending:  "badge-yellow",
  disabled: "badge-red",
};

export default function TeamPage() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  const [tab, setTab] = useState("members");

  return (
    <div className="animate-in space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("team")}</h1>
          <p className="text-sm text-dark-400 mt-1">إدارة أعضاء الفريق والأدوار والورديات</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-dark-100 dark:bg-dark-800 rounded-xl w-fit">
        {TABS.map(({ key, icon: Icon, labelKey }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={clsx(
              "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all",
              tab === key
                ? "bg-white dark:bg-dark-700 shadow-sm text-primary-600 dark:text-primary-400"
                : "text-dark-500 hover:text-dark-700 dark:hover:text-dark-300"
            )}
          >
            <Icon size={16} />
            {t(labelKey)}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "members" && <MembersTab isAr={isAr} />}
      {tab === "roles"   && <RolesTab isAr={isAr} />}
      {tab === "shifts"  && <ShiftsTab isAr={isAr} />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// MEMBERS TAB
// ═══════════════════════════════════════════════════════════════════════
function MembersTab({ isAr }) {
  const { t } = useTranslation();
  const [members, setMembers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, rRes] = await Promise.all([teamAPI.list(), roleAPI.list()]);
      setMembers(mRes.data?.data || []);
      setRoles(rRes.data?.data || []);
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  const handleInvite = async () => {
    if (!inviteEmail.trim() || !inviteRole) return;
    setSending(true);
    try {
      const { data } = await teamAPI.invite({
        email: inviteEmail,
        roleId: inviteRole,
        displayName: inviteName || undefined,
      });
      setInviteLink(data.inviteLink || "");
      toast.success(data.message);
      setInviteEmail("");
      setInviteName("");
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setSending(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    toast.success(t("copied"));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDisable = async (id) => {
    try {
      const { data } = await teamAPI.disable(id);
      toast.success(data.message);
      load();
    } catch {
      toast.error(t("errorGeneric"));
    }
  };

  const handleRemove = async (id) => {
    if (!window.confirm("هل أنت متأكد من إزالة هذا العضو؟")) return;
    try {
      await teamAPI.remove(id);
      toast.success("تم إزالة العضو");
      load();
    } catch {
      toast.error(t("errorGeneric"));
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-4">
      {/* Invite Button */}
      <button onClick={() => { setShowInvite(true); setInviteLink(""); }} className="btn btn-primary gap-2">
        <UserPlus size={16} />
        {t("inviteMember")}
      </button>

      {/* Members Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-dark-50 dark:bg-dark-800/60 text-dark-500 text-xs uppercase">
                <th className="text-start px-4 py-3 font-medium">{t("name")}</th>
                <th className="text-start px-4 py-3 font-medium">{t("email")}</th>
                <th className="text-start px-4 py-3 font-medium">{t("roles")}</th>
                <th className="text-start px-4 py-3 font-medium">{t("status")}</th>
                <th className="text-start px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-100 dark:divide-dark-800">
              {members.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-dark-400">
                    لا يوجد أعضاء بعد. ادعُ أول عضو للفريق
                  </td>
                </tr>
              )}
              {members.map((m) => (
                <tr key={m._id} className="hover:bg-dark-50 dark:hover:bg-dark-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={m.displayName || m.email} size={32} />
                      <span className="font-medium">{m.displayName || m.email.split("@")[0]}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-dark-500">{m.email}</td>
                  <td className="px-4 py-3">
                    {m.roleId && (
                      <span
                        className="badge"
                        style={{ background: `${m.roleId.color}22`, color: m.roleId.color }}
                      >
                        {m.roleId.name}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={clsx("badge", STATUS_COLOR[m.status])}>
                      {m.status === "active" ? t("active") : m.status === "pending" ? t("pending") : t("disabled")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDisable(m._id)}
                        className="btn-ghost p-2 text-dark-400 hover:text-primary-500"
                        title={m.status === "disabled" ? "تفعيل" : "تعطيل"}
                      >
                        {m.status === "disabled" ? <ToggleLeft size={16} /> : <ToggleRight size={16} />}
                      </button>
                      <button
                        onClick={() => handleRemove(m._id)}
                        className="btn-ghost p-2 text-dark-400 hover:text-red-500"
                        title={t("delete")}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Modal */}
      <Modal
        open={showInvite}
        onClose={() => setShowInvite(false)}
        title={t("inviteMember")}
        footer={
          !inviteLink && (
            <>
              <button onClick={() => setShowInvite(false)} className="btn btn-secondary">{t("cancel")}</button>
              <button onClick={handleInvite} disabled={sending || !inviteEmail.trim() || !inviteRole} className="btn btn-primary">
                {sending ? <Spinner size="sm" /> : <UserPlus size={16} />}
                {t("send")}
              </button>
            </>
          )
        }
      >
        {inviteLink ? (
          <div className="space-y-3 text-center">
            <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto">
              <Check size={24} className="text-green-600" />
            </div>
            <p className="font-semibold text-lg">تم إنشاء الدعوة!</p>
            <p className="text-sm text-dark-400">شارك هذا الرابط مع العضو</p>
            <div className="flex items-center gap-2 bg-dark-50 dark:bg-dark-800 rounded-lg p-3">
              <input readOnly value={inviteLink} className="input flex-1 text-xs bg-transparent border-none" />
              <button onClick={handleCopy} className="btn btn-primary btn-sm gap-1">
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? t("copied") : "نسخ"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="input-label">{t("email")}</label>
              <input
                className="input"
                type="email"
                placeholder="member@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="input-label">{t("name")} (اختياري)</label>
              <input
                className="input"
                placeholder="اسم العضو"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
              />
            </div>
            <div>
              <label className="input-label">{t("roles")}</label>
              <select
                className="input"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
              >
                <option value="">اختر الرول...</option>
                {roles.map((r) => (
                  <option key={r._id} value={r._id}>{r.name}</option>
                ))}
              </select>
              {roles.length === 0 && (
                <p className="text-xs text-amber-500 flex items-center gap-1 mt-1">
                  <AlertCircle size={12} />
                  يجب إنشاء رول أولاً من تبويب الأدوار
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// ROLES TAB
// ═══════════════════════════════════════════════════════════════════════
function RolesTab({ isAr }) {
  const { t } = useTranslation();
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null); // role object when editing
  const [roleName, setRoleName] = useState("");
  const [roleColor, setRoleColor] = useState("#4caf50");
  const [perms, setPerms] = useState({});
  const [saving, setSaving] = useState(false);

  const COLORS = ["#4caf50", "#2196f3", "#ff9800", "#e91e63", "#9c27b0", "#00bcd4", "#607d8b", "#ff5722"];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await roleAPI.list();
      setRoles(data.data || []);
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  const resetForm = () => {
    setRoleName("");
    setRoleColor("#4caf50");
    setPerms({});
    setEditing(null);
  };

  const openCreate = () => {
    resetForm();
    setShowCreate(true);
  };

  const openEdit = (role) => {
    setEditing(role);
    setRoleName(role.name);
    setRoleColor(role.color);
    setPerms(role.permissions || {});
    setShowCreate(true);
  };

  const togglePerm = (group, key) => {
    setPerms((prev) => ({
      ...prev,
      [group]: {
        ...(prev[group] || {}),
        [key]: !(prev[group]?.[key]),
      },
    }));
  };

  const handleSave = async () => {
    if (!roleName.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await roleAPI.update(editing._id, { name: roleName, color: roleColor, permissions: perms });
        toast.success("تم تحديث الرول");
      } else {
        await roleAPI.create({ name: roleName, color: roleColor, permissions: perms });
        toast.success("تم إنشاء الرول");
      }
      setShowCreate(false);
      resetForm();
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الرول؟")) return;
    try {
      await roleAPI.remove(id);
      toast.success("تم حذف الرول");
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || t("errorGeneric"));
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-4">
      <button onClick={openCreate} className="btn btn-primary gap-2">
        <Plus size={16} />
        {t("createRole")}
      </button>

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {roles.length === 0 && (
          <div className="col-span-full">
            <Empty icon={Shield} title="لا يوجد أدوار" description="أنشئ أول رول لفريقك" />
          </div>
        )}
        {roles.map((role) => (
          <div key={role._id} className="card p-4 space-y-3 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ background: role.color }} />
                <h3 className="font-semibold">{role.name}</h3>
              </div>
              <div className="flex items-center gap-1">
                <span className="badge badge-gray text-xs">{role.memberCount || 0} أعضاء</span>
                <button onClick={() => openEdit(role)} className="btn-ghost p-1.5 text-dark-400 hover:text-primary-500">
                  <Edit3 size={14} />
                </button>
                {!role.isDefault && (
                  <button onClick={() => handleDelete(role._id)} className="btn-ghost p-1.5 text-dark-400 hover:text-red-500">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
            {/* Permission summary */}
            <div className="flex flex-wrap gap-1">
              {PERMISSION_GROUPS.map((group) => {
                const activeCount = Object.values(role.permissions?.[group.key] || {}).filter(Boolean).length;
                if (activeCount === 0) return null;
                return (
                  <span key={group.key} className="text-[10px] px-1.5 py-0.5 rounded-md bg-dark-100 dark:bg-dark-700 text-dark-500">
                    {isAr ? group.label : group.labelEn} ({activeCount})
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        open={showCreate}
        onClose={() => { setShowCreate(false); resetForm(); }}
        title={editing ? `تعديل: ${editing.name}` : t("createRole")}
        footer={
          <>
            <button onClick={() => { setShowCreate(false); resetForm(); }} className="btn btn-secondary">{t("cancel")}</button>
            <button onClick={handleSave} disabled={saving || !roleName.trim()} className="btn btn-primary">
              {saving ? <Spinner size="sm" /> : t("save")}
            </button>
          </>
        }
      >
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pe-2">
          <div>
            <label className="input-label">{t("roleName")}</label>
            <input className="input" value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="مثال: دعم فني" />
          </div>
          <div>
            <label className="input-label">اللون</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setRoleColor(c)}
                  className={clsx("w-7 h-7 rounded-full transition-all", roleColor === c ? "ring-2 ring-offset-2 ring-primary-500" : "hover:scale-110")}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          {/* Permission Groups */}
          <div className="space-y-3">
            <h4 className="font-semibold text-sm text-dark-600 dark:text-dark-300">{t("permissions")}</h4>
            {PERMISSION_GROUPS.map((group) => (
              <div key={group.key} className="border border-dark-100 dark:border-dark-700 rounded-xl p-3 space-y-2">
                <p className="text-sm font-medium text-dark-700 dark:text-dark-200">
                  {isAr ? group.label : group.labelEn}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {group.perms.map((p) => (
                    <label
                      key={p.key}
                      className={clsx(
                        "flex items-center gap-2 p-2 rounded-lg cursor-pointer text-xs transition-colors",
                        perms[group.key]?.[p.key]
                          ? "bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300"
                          : "bg-dark-50 dark:bg-dark-800 text-dark-500 hover:bg-dark-100 dark:hover:bg-dark-700"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={!!perms[group.key]?.[p.key]}
                        onChange={() => togglePerm(group.key, p.key)}
                        className="accent-primary-500 w-3.5 h-3.5"
                      />
                      <span>{isAr ? p.label : p.labelEn}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// SHIFTS TAB
// ═══════════════════════════════════════════════════════════════════════
function ShiftsTab({ isAr }) {
  const { t } = useTranslation();
  const [shifts, setShifts]     = useState([]);
  const [members, setMembers]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing]   = useState(null);
  const [form, setForm] = useState({
    name: "", startTime: "08:00", endTime: "16:00",
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6], members: [],
  });
  const [saving, setSaving] = useState(false);

  const DAYS = isAr ? DAYS_AR : DAYS_EN;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, mRes] = await Promise.all([shiftAPI.list(), teamAPI.list()]);
      setShifts(sRes.data?.data || []);
      setMembers((mRes.data?.data || []).filter((m) => m.status === "active"));
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  const resetForm = () => {
    setForm({ name: "", startTime: "08:00", endTime: "16:00", daysOfWeek: [0,1,2,3,4,5,6], members: [] });
    setEditing(null);
  };

  const openCreate = () => { resetForm(); setShowCreate(true); };

  const openEdit = (shift) => {
    setEditing(shift);
    setForm({
      name: shift.name,
      startTime: shift.startTime,
      endTime: shift.endTime,
      daysOfWeek: shift.daysOfWeek,
      members: shift.members?.map((m) => m._id || m) || [],
    });
    setShowCreate(true);
  };

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day)
        ? prev.daysOfWeek.filter((d) => d !== day)
        : [...prev.daysOfWeek, day].sort(),
    }));
  };

  const toggleMember = (id) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.includes(id)
        ? prev.members.filter((m) => m !== id)
        : [...prev.members, id],
    }));
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await shiftAPI.update(editing._id, form);
        toast.success("تم تحديث الوردية");
      } else {
        await shiftAPI.create(form);
        toast.success("تم إنشاء الوردية");
      }
      setShowCreate(false);
      resetForm();
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || t("errorGeneric"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("هل أنت متأكد من حذف هذه الوردية؟")) return;
    try {
      await shiftAPI.remove(id);
      toast.success("تم حذف الوردية");
      load();
    } catch {
      toast.error(t("errorGeneric"));
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-4">
      <button onClick={openCreate} className="btn btn-primary gap-2">
        <Plus size={16} />
        {t("createShift")}
      </button>

      {/* Shifts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {shifts.length === 0 && (
          <div className="col-span-full">
            <Empty icon={Clock} title="لا يوجد ورديات" description="أنشئ أول وردية لفريقك" />
          </div>
        )}
        {shifts.map((shift) => (
          <div key={shift._id} className={clsx("card p-4 space-y-3 transition-shadow", shift.isNowActive && "ring-2 ring-primary-500 shadow-lg")}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock size={16} className={shift.isNowActive ? "text-primary-500" : "text-dark-400"} />
                <h3 className="font-semibold">{shift.name}</h3>
                {shift.isNowActive && <span className="badge badge-green text-xs animate-pulse">نشطة الآن</span>}
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => openEdit(shift)} className="btn-ghost p-1.5 text-dark-400 hover:text-primary-500">
                  <Edit3 size={14} />
                </button>
                <button onClick={() => handleDelete(shift._id)} className="btn-ghost p-1.5 text-dark-400 hover:text-red-500">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Time */}
            <div className="flex items-center gap-2 text-sm text-dark-500">
              <span className="font-mono bg-dark-50 dark:bg-dark-800 px-2 py-1 rounded">{shift.startTime}</span>
              <span>→</span>
              <span className="font-mono bg-dark-50 dark:bg-dark-800 px-2 py-1 rounded">{shift.endTime}</span>
            </div>

            {/* Days */}
            <div className="flex gap-1 flex-wrap">
              {shift.daysOfWeek.map((d) => (
                <span key={d} className="badge badge-blue text-xs">{DAYS[d]}</span>
              ))}
            </div>

            {/* Members */}
            <div className="flex items-center gap-1 flex-wrap">
              {(shift.members || []).map((m) => (
                <div key={m._id || m} className="flex items-center gap-1 bg-dark-50 dark:bg-dark-800 rounded-full px-2 py-0.5">
                  <Avatar name={m.displayName || m.email || "?"} size={18} />
                  <span className="text-xs">{m.displayName || m.email || "عضو"}</span>
                </div>
              ))}
              {(!shift.members || shift.members.length === 0) && (
                <span className="text-xs text-dark-400">لا أعضاء</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        open={showCreate}
        onClose={() => { setShowCreate(false); resetForm(); }}
        title={editing ? `تعديل: ${editing.name}` : t("createShift")}
        footer={
          <>
            <button onClick={() => { setShowCreate(false); resetForm(); }} className="btn btn-secondary">{t("cancel")}</button>
            <button onClick={handleSave} disabled={saving || !form.name.trim()} className="btn btn-primary">
              {saving ? <Spinner size="sm" /> : t("save")}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="input-label">{t("shiftName")}</label>
            <input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="مثال: وردية صباحية" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="input-label">{t("startTime")}</label>
              <input type="time" className="input" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} />
            </div>
            <div>
              <label className="input-label">{t("endTime")}</label>
              <input type="time" className="input" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} />
            </div>
          </div>

          <div>
            <label className="input-label">{t("daysOfWeek")}</label>
            <div className="flex gap-1.5 flex-wrap">
              {DAYS.map((day, i) => (
                <button
                  key={i}
                  onClick={() => toggleDay(i)}
                  className={clsx(
                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                    form.daysOfWeek.includes(i)
                      ? "bg-primary-500 text-white"
                      : "bg-dark-100 dark:bg-dark-700 text-dark-500 hover:bg-dark-200"
                  )}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="input-label">{t("teamMembers")}</label>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {members.length === 0 && (
                <p className="text-xs text-amber-500 flex items-center gap-1">
                  <AlertCircle size={12} />
                  لا يوجد أعضاء نشطين. ادعُ أعضاء أولاً
                </p>
              )}
              {members.map((m) => (
                <label
                  key={m._id}
                  className={clsx(
                    "flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors",
                    form.members.includes(m._id)
                      ? "bg-primary-50 dark:bg-primary-900/20"
                      : "bg-dark-50 dark:bg-dark-800 hover:bg-dark-100"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={form.members.includes(m._id)}
                    onChange={() => toggleMember(m._id)}
                    className="accent-primary-500"
                  />
                  <Avatar name={m.displayName || m.email} size={24} />
                  <span className="text-sm">{m.displayName || m.email}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
