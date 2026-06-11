// MyGoals.jsx

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "./DashboardLayout";
import {
  CheckCircle2,
  X,
  Award
} from "lucide-react";
import { getActiveGoal, saveGoal, getProfile, getBackendSubscription, getAdminGoals } from "../services/api";

function MyGoals() {
  const navigate = useNavigate();

  const [selectedGoal, setSelectedGoal] = useState("");
  const [profileTargetWeight, setProfileTargetWeight] = useState(70);
  const [loading, setLoading] = useState(false);
  const [modalPlan, setModalPlan] = useState(null);
  const [adminGoals, setAdminGoals] = useState([]);
  const [defaultOverrides, setDefaultOverrides] = useState({});

  const dietPlans = [
    {
      id: "weight-loss",
      title: "Weight Loss",
      subtitle: "Personalized meal schedules and nutrition guidance.",
      image: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1200&auto=format&fit=crop",
      description: "Designed for individuals looking to shed excess fat and build sustainable eating habits. Focuses on calorie control, protein retention, and high-fiber foods to support metabolic health.",
      categoryColor: "bg-orange-500",
      points: [
        "Calorie deficit plan (approx. 500 kcal deficit)",
        "High-fiber & complex carbohydrates to maintain satiety",
        "Lean protein focus to preserve lean muscle mass",
        "Mindful portion control guidelines",
        "Hydration tracking target: 2.5L+ daily"
      ]
    },
    {
      id: "muscle-gain",
      title: "Muscle Gain",
      subtitle: "Personalized meal schedules and nutrition guidance.",
      image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1200&auto=format&fit=crop",
      description: "Perfect for athletes and fitness enthusiasts looking to gain lean muscle mass. Combines a clean calorie surplus with optimized protein distribution across meals.",
      categoryColor: "bg-green-500",
      points: [
        "Caloric surplus plan (approx. 300-500 kcal surplus)",
        "High protein intake (1.6g - 2.2g per kg of bodyweight)",
        "Pre and post-workout nutritional timing",
        "Dense amino acid profiles and creatine-rich foods",
        "Essential healthy fats for hormone regulation"
      ]
    },
    {
      id: "keto-diet",
      title: "Keto Diet",
      subtitle: "Personalized meal schedules and nutrition guidance.",
      image: "https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=1200&auto=format&fit=crop",
      description: "A high-fat, low-carbohydrate nutritional plan designed to transition your body into ketosis, burning fats for energy instead of carbohydrates.",
      categoryColor: "bg-yellow-600",
      points: [
        "Ultra-low carbohydrates (< 5% of daily calories)",
        "Premium healthy fats (avocado, olive oil, nuts, seeds)",
        "Moderate protein distribution to protect muscle",
        "Enhanced ketosis support & electrolyte guidelines",
        "Perfect for insulin sensitivity management"
      ]
    },
    {
      id: "vegan-plan",
      title: "Vegan Plan",
      subtitle: "Personalized meal schedules and nutrition guidance.",
      image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1200&auto=format&fit=crop",
      description: "A fully plant-based nutritional plan focusing on whole grains, legumes, seeds, nuts, and fresh vegetables to provide clean, plant-powered energy.",
      categoryColor: "bg-emerald-500",
      points: [
        "100% plant-based ingredients (zero animal products)",
        "High micronutrient density and antioxidant levels",
        "Sustainable plant-based proteins (lentils, tofu, tempeh)",
        "Heart-healthy fats and soluble fibers",
        "Improved digestive and cardiovascular health support"
      ]
    },
    {
      id: "diabetic-care",
      title: "Diabetic Care",
      subtitle: "Personalized meal schedules and nutrition guidance.",
      image: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?q=80&w=1200&auto=format&fit=crop",
      description: "Tailored nutritional plan designed to keep blood glucose levels stable. Focuses on low glycemic index (GI) foods, lean proteins, and fiber.",
      categoryColor: "bg-blue-500",
      points: [
        "Low glycemic index (GI) food selections",
        "Blood sugar stabilization & glucose control",
        "High soluble fiber to slow glucose absorption",
        "Strictly controlled simple sugars and refined carbs",
        "Portion control recommendations for carbohydrate tracking"
      ]
    },
    {
      id: "balanced-nutrition",
      title: "Balanced Nutrition",
      subtitle: "Personalized meal schedules and nutrition guidance.",
      image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1200&auto=format&fit=crop",
      description: "The perfect maintenance plan for long-term health. Focuses on balanced macro distributions (carbohydrates, proteins, and fats) from high-quality sources.",
      categoryColor: "bg-purple-500",
      points: [
        "Balanced macro ratios (approx. 40% carbs, 30% protein, 30% fat)",
        "Complete essential vitamins and minerals profile",
        "Flexible and sustainable lifestyle guidelines",
        "Mindful eating habits and long-term weight maintenance",
        "Whole-food focused nutrition with minimal processing"
      ]
    }
  ];

  /* LOAD GOAL FROM BACKEND */
  useEffect(() => {
    async function loadGoal() {
      try {
        const active = await getActiveGoal();
        if (active) {
          const type = active.goalType.toLowerCase().replace("_", "-");
          setSelectedGoal(type);
        } else {
          setSelectedGoal("");
        }
        const prof = await getProfile();
        if (prof && prof.targetWeight > 0) {
          setProfileTargetWeight(prof.targetWeight);
        }
      } catch (e) {
        console.error("Error fetching goal from backend", e);
      }
    }
    loadGoal();

    /* Load admin goals & overrides */
    async function loadAdminGoalsAndOverrides() {
      try {
        const userStr = localStorage.getItem("bitebloom_user");
        if (!userStr) return;
        const uObj = JSON.parse(userStr);
        const email = uObj?.email;
        if (!email) return;

        // Fetch all goals from backend
        const goals = await getAdminGoals();
        if (goals && Array.isArray(goals)) {
          const sub = await getBackendSubscription(email).catch(() => null);
          const isSubscribed = sub && sub.active;
          const checkIsDefault = (g) => g.isDefault !== undefined ? g.isDefault : g.default;
          const custom = isSubscribed ? goals.filter(g => !checkIsDefault(g)) : [];
          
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
          setAdminGoals(custom);
          setDefaultOverrides(oves);
        }
      } catch (e) {
        console.error("Error loading admin goals:", e);
      }
    }
    loadAdminGoalsAndOverrides();
  }, []);

  /* SAVE GOAL TO BACKEND AND SYNC LOCALSTORAGE FOR BACKWARD COMPATIBILITY */
  const handleSelectGoal = async (goalId) => {
    setSelectedGoal(goalId);
    localStorage.setItem("bitebloom_goal", goalId);

    // Sync goal with the user list in localStorage
    try {
      const userStr = localStorage.getItem("bitebloom_user");
      if (userStr) {
        const uObj = JSON.parse(userStr);
        const email = uObj.email;
        if (email) {
          const systemUsersStr = localStorage.getItem("bitebloom_system_users");
          if (systemUsersStr) {
            const systemUsers = JSON.parse(systemUsersStr);
            const userIndex = systemUsers.findIndex(u => u.email && u.email.toLowerCase() === email.toLowerCase());
            if (userIndex !== -1) {
              let displayGoal = "Weight Loss";
              const g = goalId.toUpperCase().replace("-", "_");
              if (g === "WEIGHT_LOSS") displayGoal = "Weight Loss";
              else if (g === "MUSCLE_GAIN") displayGoal = "Muscle Gain";
              else if (g === "KETO_DIET") displayGoal = "Keto Diet";
              else if (g === "VEGAN_PLAN") displayGoal = "Vegan Plan";
              else if (g === "DIABETIC_CARE") displayGoal = "Diabetic Care";
              else if (g === "BALANCED_NUTRITION") displayGoal = "Balanced Nutrition";
              
              systemUsers[userIndex].goal = displayGoal;
              localStorage.setItem("bitebloom_system_users", JSON.stringify(systemUsers));
            }
          }
        }
      }
    } catch (err) {
      console.error("Failed to sync goal to system users list", err);
    }

    try {
      setLoading(true);
      const apiType = goalId.toUpperCase().replace("-", "_");
      await saveGoal(apiType, profileTargetWeight);
      alert("Goal activated successfully!");
    } catch (e) {
      console.error(e);
      alert("Failed to save goal to database: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      {/* HEADER */}
      <div className="mb-10">
        <h1 className="text-4xl font-bold">My Fitness Goal</h1>
        <p className="text-gray-400 mt-2 text-lg">
          Select or view your active diet plan. Whichever goal you activate will sync across your profile.
        </p>
      </div>

      {/* STANDARD DIET PLAN CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        {dietPlans.map((plan) => {
          // Merge any admin overrides for this default plan
          const merged = defaultOverrides[plan.id]
            ? { ...plan, ...defaultOverrides[plan.id] }
            : plan;
          const isActive = selectedGoal === plan.id;
          return (
            <div
              key={plan.id}
              className={`bg-[#1d0905] border rounded-[28px] overflow-hidden hover:scale-[1.02] transition duration-300 shadow-xl flex flex-col justify-between relative
                ${isActive ? "border-orange-500 ring-2 ring-orange-500/20" : "border-[#4d2316]"}
              `}
            >
              {/* Image banner */}
              <div className="h-56 w-full relative overflow-hidden">
                <img
                  src={merged.image}
                  alt={merged.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1d0905] via-transparent to-transparent" />

                {/* Active Indicator Badge */}
                {isActive && (
                  <div className="absolute top-4 right-4 bg-orange-500 text-white text-[10px] font-extrabold uppercase px-3 py-1.5 rounded-full flex items-center gap-1 shadow-lg shadow-orange-500/30 border border-orange-400/30">
                    <Award size={12} /> Active Goal
                  </div>
                )}
              </div>

              {/* Text contents */}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-orange-300">
                    {merged.title}
                  </h3>
                  <p className="text-gray-400 text-sm mt-3 leading-relaxed">
                    {merged.subtitle}
                  </p>
                </div>

                <div className="mt-6 flex justify-between items-center gap-3">
                  <button
                    onClick={() => setModalPlan(merged)}
                    className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-red-500 text-white py-3.5 rounded-2xl text-sm font-bold shadow-lg transition duration-200 hover:scale-[1.02] active:scale-95"
                  >
                    View Plan
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* ADMIN-ASSIGNED GOAL CARDS */}
        {adminGoals.map((goal) => {
          const isActive = selectedGoal === goal.id;
          const fallbackImg = "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1200&auto=format&fit=crop";
          const adminPlan = {
            id:            goal.id,
            title:         goal.title,
            subtitle:      goal.subtitle || "Personalized meal schedules and nutrition guidance.",
            description:   goal.description,
            image:         goal.imageUrl || fallbackImg,
            categoryColor: "bg-orange-500",
            points:        goal.points || [],
            isAdminGoal:   true,
          };
          return (
            <div
              key={goal.id}
              className={`bg-[#1d0905] border rounded-[28px] overflow-hidden hover:scale-[1.02] transition duration-300 shadow-xl flex flex-col justify-between relative
                ${isActive ? "border-orange-500 ring-2 ring-orange-500/20" : "border-[#4d2316]"}
              `}
            >
              {/* Admin Goal badge — top left */}
              <div className="absolute top-4 left-4 z-10 bg-gradient-to-r from-pink-600 to-purple-600 text-white text-[9px] font-extrabold uppercase px-2.5 py-1 rounded-full shadow-lg">
                ✦ Admin Goal
              </div>

              {/* Image banner */}
              <div className="h-56 w-full relative overflow-hidden">
                <img
                  src={adminPlan.image}
                  alt={adminPlan.title}
                  className="h-full w-full object-cover"
                  onError={e => { e.target.src = fallbackImg; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1d0905] via-transparent to-transparent" />
                {isActive && (
                  <div className="absolute top-4 right-4 bg-orange-500 text-white text-[10px] font-extrabold uppercase px-3 py-1.5 rounded-full flex items-center gap-1 shadow-lg shadow-orange-500/30 border border-orange-400/30">
                    <Award size={12} /> Active Goal
                  </div>
                )}
              </div>

              {/* Text — same layout as standard cards */}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-orange-300">{adminPlan.title}</h3>
                  <p className="text-gray-400 text-sm mt-3 leading-relaxed">{adminPlan.subtitle}</p>
                </div>
                <div className="mt-6 flex justify-between items-center gap-3">
                  <button
                    onClick={() => setModalPlan(adminPlan)}
                    className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-red-500 text-white py-3.5 rounded-2xl text-sm font-bold shadow-lg transition duration-200 hover:scale-[1.02] active:scale-95"
                  >
                    View Plan
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* DETAIL MODAL POPUP */}
      {modalPlan && (
        <div
          className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4 backdrop-blur-sm"
          onClick={() => setModalPlan(null)}
        >
          <div
            className="bg-[#1d0905] border border-[#5a2c1f] rounded-[32px] w-full max-w-lg shadow-2xl relative overflow-hidden max-h-[90vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setModalPlan(null)}
              className="absolute top-4 right-4 z-10 text-gray-400 hover:text-white transition p-2 hover:bg-[#3a1d15] rounded-full"
            >
              <X size={18} />
            </button>

            {/* Top image banner */}
            <div className="h-52 w-full relative overflow-hidden flex-shrink-0">
              <img
                src={modalPlan.image || "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1200&auto=format&fit=crop"}
                alt={modalPlan.title}
                className="w-full h-full object-cover"
                onError={e => {
                  e.target.src = "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1200&auto=format&fit=crop";
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1d0905] via-[#1d0905]/40 to-transparent" />

              {/* Admin badge on image */}
              {modalPlan.isAdminGoal && (
                <div className="absolute top-4 left-4 bg-gradient-to-r from-pink-600 to-purple-600 text-white text-[9px] font-extrabold uppercase px-3 py-1 rounded-full shadow-lg">
                  ✦ Admin Goal
                </div>
              )}

              {/* Title overlaid on image */}
              <div className="absolute bottom-4 left-6 right-12">
                <span className={`inline-block ${modalPlan.categoryColor || "bg-orange-500"} text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-wider text-white shadow mb-2`}>
                  Plan Overview
                </span>
                <h2 className="text-2xl font-black text-white leading-tight">
                  {modalPlan.title}
                </h2>
              </div>
            </div>

            {/* Scrollable content */}
            <div className="overflow-y-auto flex-1 px-7 py-6 custom-scroll">

              {/* Subtitle */}
              {modalPlan.subtitle && (
                <p className="text-orange-300 text-sm font-semibold mb-4 leading-relaxed">
                  {modalPlan.subtitle}
                </p>
              )}

              {/* Description */}
              {modalPlan.description ? (
                <div
                  className="text-gray-300 leading-relaxed text-sm mb-6 tinymce-content"
                  dangerouslySetInnerHTML={{ __html: modalPlan.description }}
                />
              ) : (
                <p className="text-gray-500 text-sm italic mb-6">No description provided.</p>
              )}

              {/* Key Guidelines */}
              {(modalPlan.points && modalPlan.points.length > 0) ? (
                <>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400 mb-3 flex items-center gap-2">
                    <CheckCircle2 size={13} /> Key Guidelines &amp; Focus Areas
                  </h3>
                  <ul className="space-y-3 mb-6">
                    {modalPlan.points.map((point, index) => (
                      <li key={index} className="flex items-start gap-3 text-gray-300 text-sm leading-relaxed bg-[#2a120d] rounded-xl px-4 py-3 border border-[#3a1d15]">
                        <CheckCircle2 size={15} className="text-orange-400 mt-0.5 flex-shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-gray-600 text-xs italic mb-6">No key guidelines added.</p>
              )}
            </div>

            {/* Footer actions */}
            <div className="flex justify-end gap-3 border-t border-[#4a241a] px-7 py-5 flex-shrink-0">
              <button
                onClick={() => setModalPlan(null)}
                className="bg-[#3a1d15] hover:bg-[#4b2418] transition px-6 py-3 rounded-2xl text-xs font-bold uppercase text-gray-300"
              >
                Close
              </button>

              {selectedGoal === modalPlan.id ? (
                <button
                  disabled
                  className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 px-7 py-3 rounded-2xl text-xs font-bold uppercase cursor-not-allowed flex items-center gap-2"
                >
                  <CheckCircle2 size={13} /> Currently Active
                </button>
              ) : (
                <button
                  onClick={async () => {
                    await handleSelectGoal(modalPlan.id);
                    setModalPlan(null);
                  }}
                  disabled={loading}
                  className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 transition text-white px-7 py-3 rounded-2xl text-xs font-bold uppercase shadow-lg shadow-orange-500/10 active:scale-95 disabled:opacity-50"
                >
                  {loading ? "Activating..." : "Activate this Goal"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scroll::-webkit-scrollbar { width: 4px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #4a241a; border-radius: 10px; }
        .custom-scroll::-webkit-scrollbar-thumb:hover { background: #c05621; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleUp { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
        .animate-scaleUp { animation: scaleUp 0.2s ease-out; }
      `}</style>
    </DashboardLayout>
  );
}

export default MyGoals;