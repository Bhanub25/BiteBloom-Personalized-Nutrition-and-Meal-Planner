import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import {
  Target, Plus, Trash2, X, CheckCircle2,
  Pencil, Eye, Globe, AlertCircle, ListChecks,
  Sparkles, Save, RotateCcw, Star,
} from "lucide-react";
import { getAdminGoals, saveAdminGoal, deleteAdminGoal, getAdminUsers } from "../services/api";
import { Editor } from "@tinymce/tinymce-react";

/* ─── Default plans (same as MyGoals.jsx) ─── */
const DEFAULT_PLANS = [
  {
    id: "weight-loss",
    title: "Weight Loss",
    subtitle: "Personalized meal schedules and nutrition guidance.",
    image: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1200&auto=format&fit=crop",
    description: "Designed for individuals looking to shed excess fat and build sustainable eating habits. Focuses on calorie control, protein retention, and high-fiber foods to support metabolic health.",
    categoryColor: "bg-orange-500",
    textColor: "text-orange-300",
    points: [
      "Calorie deficit plan (approx. 500 kcal deficit)",
      "High-fiber & complex carbohydrates to maintain satiety",
      "Lean protein focus to preserve lean muscle mass",
      "Mindful portion control guidelines",
      "Hydration tracking target: 2.5L+ daily",
    ],
  },
  {
    id: "muscle-gain",
    title: "Muscle Gain",
    subtitle: "Personalized meal schedules and nutrition guidance.",
    image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1200&auto=format&fit=crop",
    description: "Perfect for athletes and fitness enthusiasts looking to gain lean muscle mass. Combines a clean calorie surplus with optimized protein distribution across meals.",
    categoryColor: "bg-green-500",
    textColor: "text-green-300",
    points: [
      "Caloric surplus plan (approx. 300-500 kcal surplus)",
      "High protein intake (1.6g - 2.2g per kg of bodyweight)",
      "Pre and post-workout nutritional timing",
      "Dense amino acid profiles and creatine-rich foods",
      "Essential healthy fats for hormone regulation",
    ],
  },
  {
    id: "keto-diet",
    title: "Keto Diet",
    subtitle: "Personalized meal schedules and nutrition guidance.",
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=1200&auto=format&fit=crop",
    description: "A high-fat, low-carbohydrate nutritional plan designed to transition your body into ketosis, burning fats for energy instead of carbohydrates.",
    categoryColor: "bg-yellow-600",
    textColor: "text-yellow-300",
    points: [
      "Ultra-low carbohydrates (< 5% of daily calories)",
      "Premium healthy fats (avocado, olive oil, nuts, seeds)",
      "Moderate protein distribution to protect muscle",
      "Enhanced ketosis support & electrolyte guidelines",
      "Perfect for insulin sensitivity management",
    ],
  },
  {
    id: "vegan-plan",
    title: "Vegan Plan",
    subtitle: "Personalized meal schedules and nutrition guidance.",
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1200&auto=format&fit=crop",
    description: "A fully plant-based nutritional plan focusing on whole grains, legumes, seeds, nuts, and fresh vegetables to provide clean, plant-powered energy.",
    categoryColor: "bg-emerald-500",
    textColor: "text-emerald-300",
    points: [
      "100% plant-based ingredients (zero animal products)",
      "High micronutrient density and antioxidant levels",
      "Sustainable plant-based proteins (lentils, tofu, tempeh)",
      "Heart-healthy fats and soluble fibers",
      "Improved digestive and cardiovascular health support",
    ],
  },
  {
    id: "diabetic-care",
    title: "Diabetic Care",
    subtitle: "Personalized meal schedules and nutrition guidance.",
    image: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?q=80&w=1200&auto=format&fit=crop",
    description: "Tailored nutritional plan designed to keep blood glucose levels stable. Focuses on low glycemic index (GI) foods, lean proteins, and fiber.",
    categoryColor: "bg-blue-500",
    textColor: "text-blue-300",
    points: [
      "Low glycemic index (GI) food selections",
      "Blood sugar stabilization & glucose control",
      "High soluble fiber to slow glucose absorption",
      "Strictly controlled simple sugars and refined carbs",
      "Portion control recommendations for carbohydrate tracking",
    ],
  },
  {
    id: "balanced-nutrition",
    title: "Balanced Nutrition",
    subtitle: "Personalized meal schedules and nutrition guidance.",
    image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1200&auto=format&fit=crop",
    description: "The perfect maintenance plan for long-term health. Focuses on balanced macro distributions (carbohydrates, proteins, and fats) from high-quality sources.",
    categoryColor: "bg-purple-500",
    textColor: "text-purple-300",
    points: [
      "Balanced macro ratios (approx. 40% carbs, 30% protein, 30% fat)",
      "Complete essential vitamins and minerals profile",
      "Flexible and sustainable lifestyle guidelines",
      "Mindful eating habits and long-term weight maintenance",
      "Whole-food focused nutrition with minimal processing",
    ],
  },
];

const FALLBACK_IMG   = "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1200&auto=format&fit=crop";
const CUSTOM_KEY     = "bitebloom_admin_goals";
const OVERRIDE_KEY   = "bitebloom_default_plan_overrides";

const emptyForm = () => ({
  id:          "",
  title:       "",
  subtitle:    "Personalized meal schedules and nutrition guidance.",
  description: "",
  imageUrl:    "",
  categoryColor: "bg-orange-500",
  textColor:   "text-orange-300",
  points:      [""],
  isDefault:   false,
  assignedTo:  "",
});

export default function AdminGoals() {
  const [customGoals, setCustomGoals] = useState([]);
  const [overrides,   setOverrides]   = useState({});   // { [defaultId]: {...fields} }
  const [form,        setForm]        = useState(emptyForm());
  const [editingId,   setEditingId]   = useState(null);
  const [editingDefault, setEditingDefault] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [toast,       setToast]       = useState(null);
  const [saving,      setSaving]      = useState(false);
  const [deleteId,    setDeleteId]    = useState(null);
  const [users,       setUsers]       = useState([]);

  /* ─── Load ─── */
  useEffect(() => {
    async function loadBackendGoals() {
      try {
        const goals = await getAdminGoals();
        if (goals && Array.isArray(goals)) {
          const checkIsDefault = (g) => g.isDefault !== undefined ? g.isDefault : g.default;
          const custom = goals.filter(g => !checkIsDefault(g));
          const oves = {};
          goals.forEach(g => {
            if (checkIsDefault(g)) {
              oves[g.id] = {
                title: g.title,
                subtitle: g.subtitle,
                description: g.description,
                image: g.imageUrl,
                categoryColor: g.categoryColor,
                textColor: g.textColor,
                points: g.points
              };
            }
          });
          setCustomGoals(custom);
          setOverrides(oves);
        }
      } catch (e) {
        console.error("Error fetching admin goals from backend", e);
        showToast("Error loading goals from server.", "error");
      }
    }
    async function loadUsers() {
      try {
        const list = await getAdminUsers();
        setUsers(list || []);
      } catch (e) {
        console.error("Error fetching users for goal assignment", e);
      }
    }
    loadBackendGoals();
    loadUsers();
  }, []);

  /* ─── Toast ─── */
  const showToast = (msg, kind = "success") => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 3200);
  };

  /* ─── Merged default plan (override + original) ─── */
  const mergedDefault = (plan) => ({ ...plan, ...(overrides[plan.id] || {}) });

  /* ─── Points helpers ─── */
  const updPt = (i, v) => setForm(f => ({ ...f, points: f.points.map((p, idx) => idx === i ? v : p) }));
  const addPt = ()     => setForm(f => ({ ...f, points: [...f.points, ""] }));
  const remPt = (i)    => setForm(f => ({ ...f, points: f.points.filter((_, idx) => idx !== i) }));

  /* ─── Start edit default plan ─── */
  const startEditDefault = (plan) => {
    const merged = mergedDefault(plan);
    setEditingId(plan.id);
    setEditingDefault(true);
    setForm({
      id:            plan.id,
      title:         merged.title,
      subtitle:      merged.subtitle,
      description:   merged.description,
      imageUrl:      merged.image || "",
      categoryColor: merged.categoryColor,
      textColor:     merged.textColor || "text-orange-300",
      points:        merged.points.length ? [...merged.points] : [""],
      isDefault:     true,
    });
    setPreviewMode(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ─── Start edit custom goal ─── */
  const startEditCustom = (goal) => {
    setEditingId(goal.id);
    setEditingDefault(false);
    setForm({
      id:            goal.id,
      title:         goal.title,
      subtitle:      goal.subtitle || "Personalized meal schedules and nutrition guidance.",
      description:   goal.description,
      imageUrl:      goal.imageUrl || "",
      categoryColor: goal.categoryColor || "bg-orange-500",
      textColor:     goal.textColor || "text-orange-300",
      points:        goal.points && goal.points.length ? [...goal.points] : [""],
      isDefault:     false,
      assignedTo:    goal.assignedTo || "",
    });
    setPreviewMode(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ─── Reset form ─── */
  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
    setEditingDefault(false);
    setPreviewMode(false);
  };

  /* ─── Save ─── */
  const handleSave = async () => {
    if (!form.title.trim())       { showToast("Goal title is required.", "error"); return; }
    if (!form.description.trim()) { showToast("Description is required.", "error"); return; }
    if (!form.isDefault && !form.assignedTo) { showToast("Please assign this custom goal to a user.", "error"); return; }
    setSaving(true);
    const cleanPoints = form.points.filter(p => p.trim());

    try {
      const payload = {
        id:            form.id || undefined,
        title:         form.title.trim(),
        subtitle:      form.subtitle.trim(),
        description:   form.description.trim(),
        imageUrl:      form.imageUrl.trim(),
        categoryColor: form.categoryColor,
        textColor:     form.textColor,
        points:        cleanPoints,
        isDefault:     form.isDefault,
        assignedTo:    form.isDefault ? "" : form.assignedTo,
      };
      
      const savedGoal = await saveAdminGoal(payload);

      if (form.isDefault) {
        const nextOverrides = {
          ...overrides,
          [form.id]: {
            title:         savedGoal.title,
            subtitle:      savedGoal.subtitle,
            description:   savedGoal.description,
            image:         savedGoal.imageUrl,
            categoryColor: savedGoal.categoryColor,
            textColor:     savedGoal.textColor,
            points:        savedGoal.points
          }
        };
        setOverrides(nextOverrides);
        showToast(`"${form.title}" default plan updated!`);
      } else {
        if (editingId) {
          // Update existing custom goal
          const updated = customGoals.map(g => g.id === savedGoal.id ? savedGoal : g);
          setCustomGoals(updated);
          showToast(`"${form.title}" updated successfully!`);
        } else {
          // Create new custom goal
          setCustomGoals([...customGoals, savedGoal]);
          showToast(`"${savedGoal.title}" published!`);
        }
      }
      resetForm();
    } catch (e) {
      console.error(e);
      showToast("Failed to save goal to server: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  /* ─── Delete custom goal ─── */
  const handleDelete = async () => {
    const g = customGoals.find(x => x.id === deleteId);
    try {
      await deleteAdminGoal(deleteId);
      setCustomGoals(customGoals.filter(x => x.id !== deleteId));
      if (editingId === deleteId) resetForm();
      showToast(`"${g?.title}" deleted.`, "error");
    } catch (e) {
      console.error(e);
      showToast("Failed to delete goal: " + e.message, "error");
    } finally {
      setDeleteId(null);
    }
  };

  /* ─── Reset a default plan override ─── */
  const resetDefaultOverride = async (planId) => {
    try {
      await deleteAdminGoal(planId);
      const next = { ...overrides };
      delete next[planId];
      setOverrides(next);
      if (editingId === planId) resetForm();
      showToast("Default plan restored to original.");
    } catch (e) {
      console.error(e);
      showToast("Failed to restore default plan: " + e.message, "error");
    }
  };

  const isEditing = !!editingId;
  const previewImg = form.imageUrl || FALLBACK_IMG;

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#140705] text-white px-5 py-5">

        {/* ── TOAST ── */}
        {toast && (
          <div className={`fixed top-6 right-6 z-[99] px-5 py-3 rounded-2xl text-sm font-semibold shadow-2xl flex items-center gap-2 animate-slideIn
            ${toast.kind === "error" ? "bg-red-600/90 border border-red-500/30" : "bg-emerald-600/90 border border-emerald-500/30"}`}
          >
            {toast.kind === "error" ? <AlertCircle size={15}/> : <CheckCircle2 size={15}/>}
            {toast.msg}
          </div>
        )}

        {/* ── DELETE CONFIRM MODAL ── */}
        {deleteId && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#1d0905] border border-[#3d1e18] rounded-3xl p-8 w-full max-w-sm shadow-2xl">
              <div className="w-12 h-12 rounded-2xl bg-red-500/20 flex items-center justify-center mb-4">
                <Trash2 size={22} className="text-red-400"/>
              </div>
              <h3 className="text-lg font-bold mb-2">Delete Goal?</h3>
              <p className="text-gray-400 text-sm mb-6">
                This will remove <span className="text-white font-semibold">"{customGoals.find(g => g.id === deleteId)?.title}"</span> from all subscribed users immediately.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)}
                  className="flex-1 py-3 rounded-2xl bg-[#2a120d] border border-[#4a241a] text-sm font-semibold hover:bg-[#3a1d15] transition">
                  Cancel
                </button>
                <button onClick={handleDelete}
                  className="flex-1 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-sm font-semibold transition">
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── HEADER ── */}
        <div className="mb-8 flex items-center gap-4 flex-wrap">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center shadow-lg shadow-orange-500/20 flex-shrink-0">
            <Target size={22} className="text-white"/>
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold tracking-wide">
              {isEditing ? (editingDefault ? "Edit Default Plan" : "Edit Custom Goal") : "Create Goal"}
            </h1>
            <p className="text-gray-400 text-sm mt-0.5 flex items-center gap-1.5">
              <Globe size={12} className="text-orange-400"/>
              Manage all goal plans. Custom goals visible to <span className="text-orange-400 font-semibold">subscribed users</span> only.
            </p>
          </div>
          {isEditing && (
            <button onClick={resetForm}
              className="flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white border border-[#4a241a] hover:border-orange-500/40 px-4 py-2 rounded-xl transition">
              <RotateCcw size={13}/> New Goal
            </button>
          )}
        </div>

        <div className="grid xl:grid-cols-[480px_1fr] gap-8">

          {/* ════════ LEFT — FORM ════════ */}
          <div className="space-y-5">

            {/* Toggle: Form / Preview */}
            <div className="flex bg-[#1d0905] border border-[#3d1e18] rounded-2xl p-1 w-fit">
              <button onClick={() => setPreviewMode(false)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all
                  ${!previewMode ? "bg-orange-500 text-white shadow" : "text-gray-400 hover:text-white"}`}>
                <Sparkles size={13}/> Edit Form
              </button>
              <button onClick={() => setPreviewMode(true)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all
                  ${previewMode ? "bg-orange-500 text-white shadow" : "text-gray-400 hover:text-white"}`}>
                <Eye size={13}/> Card Preview
              </button>
            </div>

            {previewMode ? (
              <div>
                <p className="text-gray-500 text-xs mb-4 flex items-center gap-1.5">
                  <Eye size={11}/> Exactly how this card appears on users' My Goals page.
                </p>
                <div className="bg-[#1d0905] border border-[#4d2316] rounded-[28px] overflow-hidden shadow-xl max-w-xs">
                  <div className="h-56 w-full relative overflow-hidden">
                    <img src={previewImg} alt="preview" className="h-full w-full object-cover"
                      onError={e => { e.target.src = FALLBACK_IMG; }}/>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1d0905] via-transparent to-transparent"/>
                    {!editingDefault && (
                      <div className="absolute top-4 left-4 bg-gradient-to-r from-pink-600 to-purple-600 text-white text-[9px] font-extrabold uppercase px-2.5 py-1 rounded-full shadow-lg">
                        ✦ Admin Goal
                      </div>
                    )}
                  </div>
                  <div className="p-6">
                    <h3 className={`text-2xl font-bold ${form.textColor || "text-orange-300"}`}>
                      {form.title || "Goal Title"}
                    </h3>
                    <p className="text-gray-400 text-sm mt-3 leading-relaxed">
                      {form.subtitle || "Personalized meal schedules and nutrition guidance."}
                    </p>
                    <button className="mt-6 w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white py-3.5 rounded-2xl text-sm font-bold shadow-lg">
                      View Plan
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Goal Details */}
                <div className="bg-[#1d0905] border border-[#3d1e18] rounded-3xl p-6 shadow-xl space-y-4">
                  <h2 className="text-sm font-bold text-orange-300 flex items-center gap-2">
                    <Sparkles size={14}/> Goal Details
                  </h2>

                  <div>
                    <label className="text-gray-400 text-xs font-semibold uppercase tracking-wider block mb-2">Goal Title *</label>
                    <input type="text" value={form.title}
                      onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                      placeholder="e.g. Weight Loss, Summer Shred Programme…"
                      className="w-full bg-[#2a120d] border border-[#4a241a] rounded-2xl px-4 py-3 text-white text-sm outline-none focus:border-orange-500 transition placeholder-gray-600"/>
                  </div>

                  <div>
                    <label className="text-gray-400 text-xs font-semibold uppercase tracking-wider block mb-2">Card Subtitle</label>
                    <input type="text" value={form.subtitle}
                      onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))}
                      placeholder="Personalized meal schedules and nutrition guidance."
                      className="w-full bg-[#2a120d] border border-[#4a241a] rounded-2xl px-4 py-3 text-white text-sm outline-none focus:border-orange-500 transition placeholder-gray-600"/>
                  </div>

                  <div>
                    <label className="text-gray-400 text-xs font-semibold uppercase tracking-wider block mb-2">Cover Image URL</label>
                    <input type="url" value={form.imageUrl}
                      onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))}
                      placeholder="https://images.unsplash.com/…"
                      className="w-full bg-[#2a120d] border border-[#4a241a] rounded-2xl px-4 py-3 text-white text-sm outline-none focus:border-orange-500 transition placeholder-gray-600"/>
                    {form.imageUrl && (
                      <div className="mt-2 h-20 rounded-xl overflow-hidden border border-[#4a241a]">
                        <img src={form.imageUrl} alt="preview" className="w-full h-full object-cover"
                          onError={e => { e.target.style.display = "none"; }}/>
                      </div>
                    )}
                  </div>

                  {!form.isDefault && (
                    <div>
                      <label className="text-gray-400 text-xs font-semibold uppercase tracking-wider block mb-2">Assign to User *</label>
                      <select
                        value={form.assignedTo}
                        onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))}
                        className="w-full bg-[#2a120d] border border-[#4a241a] rounded-2xl px-4 py-3 text-white text-sm outline-none focus:border-orange-500 transition"
                      >
                        <option value="">-- Select Subscribed User --</option>
                        {users
                          .filter(u => (u.role === "ROLE_USER" || u.role === "USER" || !u.role) && u.subscribed)
                          .map(u => (
                            <option key={u.id || u.email} value={u.email}>
                              {u.username || u.name || "User"} ({u.email})
                            </option>
                          ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Full Description */}
                <div className="bg-[#1d0905] border border-[#3d1e18] rounded-3xl p-6 shadow-xl">
                  <h2 className="text-sm font-bold text-orange-300 flex items-center gap-2 mb-3">
                    <Sparkles size={14}/> Full Description <span className="text-gray-600 text-[10px] font-normal">(shown in modal popup)</span>
                  </h2>
                  <div className="rounded-2xl overflow-hidden border border-[#4a241a]">
                    <Editor
                      tinymceScriptSrc="/tinymce/tinymce.min.js"
                      value={form.description}
                      onEditorChange={(newDesc) => setForm(f => ({ ...f, description: newDesc }))}
                      init={{
                        height: 300,
                        menubar: false,
                        branding: false,
                        promotion: false,
                        skin: "oxide-dark",
                        content_css: "dark",
                        plugins: [
                          "advlist autolink lists link image charmap print preview anchor",
                          "searchreplace visualblocks code fullscreen",
                          "insertdatetime media table paste code help wordcount"
                        ],
                        toolbar: "undo redo | formatselect | bold italic backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | removeformat | help",
                        content_style: "body { font-family:Inter,Helvetica,Arial,sans-serif; font-size:14px; background-color: #2a120d; color: #fff; }"
                      }}
                    />
                  </div>
                </div>

                {/* Key Guidelines */}
                <div className="bg-[#1d0905] border border-[#3d1e18] rounded-3xl p-6 shadow-xl">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-orange-300 flex items-center gap-2">
                      <ListChecks size={14}/> Key Guidelines <span className="text-gray-600 text-[10px] font-normal">(shown in modal)</span>
                    </h2>
                    <button onClick={addPt}
                      className="flex items-center gap-1 text-xs font-semibold text-orange-400 border border-orange-500/30 px-3 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 transition">
                      <Plus size={12}/> Add
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {form.points.map((pt, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-orange-500/20 text-orange-400 text-[10px] font-bold flex items-center justify-center flex-shrink-0">{i+1}</span>
                        <input type="text" value={pt} onChange={e => updPt(i, e.target.value)}
                          placeholder={`Guideline ${i+1}…`}
                          className="flex-1 bg-[#2a120d] border border-[#4a241a] rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-orange-500 transition placeholder-gray-600"/>
                        {form.points.length > 1 && (
                          <button onClick={() => remPt(i)} className="text-gray-600 hover:text-red-400 transition"><X size={14}/></button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notice */}
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl px-5 py-3.5 flex items-start gap-3">
                  <Globe size={14} className="text-blue-400 mt-0.5 flex-shrink-0"/>
                  <p className="text-blue-300 text-xs leading-relaxed">
                    {editingDefault
                      ? "Changes to this default plan will be reflected for all users immediately."
                      : isEditing
                        ? "Your changes will update this goal for all subscribed users immediately."
                        : "New goals are visible to all subscribed users immediately after publishing."}
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex gap-3">
                  {isEditing && (
                    <button onClick={resetForm}
                      className="px-5 py-4 bg-[#2a120d] border border-[#4a241a] hover:bg-[#3a1d15] text-sm font-semibold rounded-2xl transition flex items-center gap-2">
                      <RotateCcw size={14}/> Cancel
                    </button>
                  )}
                  {editingDefault && overrides[editingId] && (
                    <button onClick={() => { resetDefaultOverride(editingId); }}
                      className="px-5 py-4 bg-[#2a120d] border border-yellow-500/30 hover:bg-yellow-500/10 text-yellow-400 text-sm font-semibold rounded-2xl transition flex items-center gap-2">
                      <RotateCcw size={14}/> Reset to Default
                    </button>
                  )}
                  <button onClick={handleSave} disabled={saving}
                    className="flex-1 py-4 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-bold rounded-2xl text-sm shadow-lg shadow-orange-500/20 transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
                    {saving ? "Saving…" : isEditing ? <><Save size={15}/> Save Changes</> : <><Target size={15}/> Publish New Goal</>}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* ════════ RIGHT — ALL GOAL CARDS ════════ */}
          <div className="space-y-8">

            {/* Section 1: Default Plans */}
            <div>
              <div className="flex items-center gap-3 mb-5">
                <Star size={16} className="text-orange-400"/>
                <h2 className="text-base font-bold text-orange-300">Default Plans</h2>
                <span className="text-xs text-gray-500 bg-[#1d0905] border border-[#3d1e18] px-3 py-1 rounded-full">{DEFAULT_PLANS.length} plans</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {DEFAULT_PLANS.map(plan => {
                  const merged     = mergedDefault(plan);
                  const hasOverride = !!overrides[plan.id];
                  const isEditThis  = editingId === plan.id && editingDefault;
                  return (
                    <div key={plan.id}
                      className={`bg-[#1d0905] border rounded-[24px] overflow-hidden shadow-xl flex flex-col relative transition-all duration-300
                        ${isEditThis ? "border-orange-500 ring-2 ring-orange-500/20" : "border-[#4d2316] hover:border-orange-500/40"}`}
                    >
                      {hasOverride && (
                        <div className="absolute top-3 right-3 z-10 bg-yellow-500/20 border border-yellow-500/40 text-yellow-400 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">
                          Modified
                        </div>
                      )}
                      <div className="h-36 w-full overflow-hidden relative">
                        <img src={merged.image} alt={merged.title} className="h-full w-full object-cover"
                          onError={e => { e.target.src = FALLBACK_IMG; }}/>
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1d0905] via-transparent to-transparent"/>
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className={`text-lg font-bold ${merged.textColor}`}>{merged.title}</h3>
                          <p className="text-gray-500 text-xs mt-1 line-clamp-2">{merged.subtitle}</p>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button onClick={() => startEditDefault(plan)}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold border transition
                              ${isEditThis
                                ? "bg-orange-500/20 border-orange-500/50 text-orange-300"
                                : "bg-[#2a120d] border-[#4a241a] text-gray-300 hover:border-orange-500/40 hover:text-white"}`}>
                            <Pencil size={11}/> {isEditThis ? "Editing…" : "Edit"}
                          </button>
                          {hasOverride && (
                            <button onClick={() => resetDefaultOverride(plan.id)}
                              className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#2a120d] border border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10 transition"
                              title="Reset to original">
                              <RotateCcw size={11}/>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section 2: Admin Custom Goals */}
            <div>
              <div className="flex items-center gap-3 mb-5">
                <Target size={16} className="text-pink-400"/>
                <h2 className="text-base font-bold text-orange-300">Custom Goals (Admin Created)</h2>
                <span className="text-xs text-gray-500 bg-[#1d0905] border border-[#3d1e18] px-3 py-1 rounded-full">{customGoals.length} goals</span>
              </div>

              {customGoals.length === 0 ? (
                <div className="bg-[#1d0905] border border-[#3d1e18] rounded-3xl flex flex-col items-center justify-center py-14 text-gray-600">
                  <Target size={36} className="opacity-20 mb-3"/>
                  <p className="text-sm">No custom goals yet.</p>
                  <p className="text-xs mt-1 text-gray-700">Use the form to create your first custom goal.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {customGoals.map(goal => {
                    const isEditThis = editingId === goal.id && !editingDefault;
                    return (
                      <div key={goal.id}
                        className={`bg-[#1d0905] border rounded-[24px] overflow-hidden shadow-xl flex flex-col relative transition-all duration-300
                          ${isEditThis ? "border-orange-500 ring-2 ring-orange-500/20" : "border-[#4d2316] hover:border-orange-500/40"}`}
                      >
                        {/* Admin badge */}
                        <div className="absolute top-3 left-3 z-10 bg-gradient-to-r from-pink-600 to-purple-600 text-white text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full shadow">
                          ✦ Admin
                        </div>

                        <div className="h-36 w-full overflow-hidden relative">
                          <img src={goal.imageUrl || FALLBACK_IMG} alt={goal.title} className="h-full w-full object-cover"
                            onError={e => { e.target.src = FALLBACK_IMG; }}/>
                          <div className="absolute inset-0 bg-gradient-to-t from-[#1d0905] via-transparent to-transparent"/>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className={`text-lg font-bold ${goal.textColor || "text-orange-300"}`}>{goal.title}</h3>
                            <p className="text-gray-500 text-xs mt-1 line-clamp-2">
                              {goal.subtitle || "Personalized meal schedules and nutrition guidance."}
                            </p>
                            {goal.assignedTo && (
                              <p className="text-[10px] text-pink-400 font-bold mt-1.5 truncate">
                                Assigned to: {goal.assignedTo}
                              </p>
                            )}
                          </div>
                          {/* View Plan preview */}
                          <div className="mt-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white py-2 rounded-xl text-xs font-bold text-center opacity-60 select-none">
                            View Plan
                          </div>
                          <div className="mt-2 flex gap-2">
                            <button onClick={() => startEditCustom(goal)}
                              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold border transition
                                ${isEditThis
                                  ? "bg-orange-500/20 border-orange-500/50 text-orange-300"
                                  : "bg-[#2a120d] border-[#4a241a] text-gray-300 hover:border-orange-500/40 hover:text-white"}`}>
                              <Pencil size={11}/> {isEditThis ? "Editing…" : "Edit"}
                            </button>
                            <button onClick={() => setDeleteId(goal.id)}
                              className="flex items-center justify-center px-3 py-2 rounded-xl text-xs font-semibold bg-[#2a120d] border border-[#4a241a] text-red-400 hover:bg-red-600/20 hover:border-red-500/40 transition">
                              <Trash2 size={11}/>
                            </button>
                          </div>
                          <p className="text-[10px] text-gray-700 mt-2">
                            {new Date(goal.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideIn { from { opacity:0; transform:translateX(30px); } to { opacity:1; transform:translateX(0); } }
        .animate-slideIn { animation: slideIn 0.3s ease-out forwards; }
      `}</style>
    </AdminLayout>
  );
}
