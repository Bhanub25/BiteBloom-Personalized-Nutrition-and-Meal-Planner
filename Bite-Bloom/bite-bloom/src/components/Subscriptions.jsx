import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import {
  Crown,
  Check,
  TrendingUp,
  Users,
  Percent,
  X,
  Save,
  Plus,
  Trash2,
} from "lucide-react";
import { getAdminDashboard, getAdminUsers } from "../services/api";

const DEFAULT_PLANS = [
  {
    id: "basic",
    name: "Free Trial",
    price: "₹0",
    numericPrice: 0,
    color: "text-blue-500",
    button: "bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500/20",
    features: [
      "One-time clinical consultation",
      "Direct chat with dietician",
      "Daily water & calorie log tracker",
      "Access to health articles",
    ],
    locks: ["Meal Plan", "Reports"],
    description: "Access to basic chat and one-time clinical consultation."
  },
  {
    id: "premium",
    name: "Premium",
    price: "₹699",
    numericPrice: 699,
    popular: true,
    color: "text-orange-400",
    button: "bg-orange-500/10 border border-orange-500/20 text-orange-400 hover:bg-orange-500/20",
    features: [
      "1-on-1 personalized meal plans",
      "Direct chat with assigned clinical dietician",
      "Unlimited educational articles",
      "Dynamic BMI & weight analytics",
      "Weekly practitioner review reports",
      "Bi-weekly live video consultations",
      "Daily custom dietary modification logs",
      "Advanced metabolic progress metrics",
    ],
    locks: [],
    description: "Unlock all personalized features, custom meal plans, and video consultations."
  },
];

function Subscriptions() {
  const [showModal, setShowModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  // Plans List State
  const [plans, setPlans] = useState(() => {
    const saved = localStorage.getItem("bitebloom_subscription_plans");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) {
          const updated = parsed.map(p => {
            if (p.id === "premium" && (p.price === "₹1,599" || p.numericPrice === 1599)) {
              return { ...p, price: "₹699", numericPrice: 699 };
            }
            if (p.id === "basic" && p.locks && p.locks.includes("My Goals")) {
              return { ...p, locks: p.locks.filter(l => l !== "My Goals") };
            }
            if (p.numericPrice === undefined) {
              const numPrice = parseInt(p.price.replace(/[^0-9]/g, ''));
              return { ...p, numericPrice: isNaN(numPrice) ? 0 : numPrice };
            }
            return p;
          });
          localStorage.setItem("bitebloom_subscription_plans", JSON.stringify(updated));
          return updated;
        }
      } catch (e) {}
    }
    localStorage.setItem("bitebloom_subscription_plans", JSON.stringify(DEFAULT_PLANS));
    return DEFAULT_PLANS;
  });

  // Dynamic Metrics States
  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [churnRate, setChurnRate] = useState(0.0);
  const [userCounts, setUserCounts] = useState({});

  // Add Plan Form States
  const [newPlanName, setNewPlanName] = useState("");
  const [newPlanPrice, setNewPlanPrice] = useState("");
  const [newPlanDescription, setNewPlanDescription] = useState("");
  const [newPlanFeatures, setNewPlanFeatures] = useState("");
  const [newPlanPopular, setNewPlanPopular] = useState(false);

  const loadDynamicStats = async () => {
    // Counts from backend dashboard stats (reads from DB + in-memory cache)
    let backendBasic = 0;
    let backendPremium = 0;
    try {
      const statsData = await getAdminDashboard();
      if (statsData) {
        backendBasic = statsData.basicSubscriptions || 0;
        backendPremium = statsData.premiumSubscriptions || 0;
      }
    } catch (e) {
      console.error("Failed to load backend stats in subscriptions", e);
    }

    // Also derive counts from users list (planId now returned from backend DB)
    let userBasic = 0;
    let userPremium = 0;
    try {
      const allUsers = await getAdminUsers();
      if (Array.isArray(allUsers)) {
        allUsers.forEach(u => {
          if (u.subscribed) {
            if (u.planId === 'premium') userPremium++;
            else userBasic++; // basic or unknown defaults to basic (free trial)
          }
        });
      }
    } catch (e) {
      console.error("Failed to load users for subscription count", e);
    }

    // Process local storage active & inactive subs
    let inactiveTotal = 0;
    const localCounts = {};
    plans.forEach(p => { localCounts[p.id] = 0; });

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("bitebloom_subscription_")) {
        try {
          const sub = JSON.parse(localStorage.getItem(key));
          if (sub) {
            if (sub.active) {
              const planId = sub.planId;
              localCounts[planId] = (localCounts[planId] || 0) + 1;
            } else {
              inactiveTotal++;
            }
          }
        } catch (e) {}
      }
    }

    // Use the maximum across: backend DB stats, user list scan, and localStorage
    const counts = {};
    plans.forEach(p => {
      counts[p.id] = 0;
    });
    counts['basic'] = Math.max(localCounts['basic'] || 0, backendBasic, userBasic);
    counts['premium'] = Math.max(localCounts['premium'] || 0, backendPremium, userPremium);

    const mergedActiveTotal = Object.values(counts).reduce((a, b) => a + b, 0);
    setActiveUsersCount(mergedActiveTotal);
    setUserCounts(counts);

    // Churn rate
    const totalSubs = mergedActiveTotal + inactiveTotal;
    const rate = totalSubs > 0 ? (inactiveTotal / totalSubs) * 100 : 0.0;
    setChurnRate(rate.toFixed(1));

    // Revenue — compute from actual subscription counts × plan prices
    let calculatedRevenue = 0;
    plans.forEach(plan => {
      const activeCount = counts[plan.id] || 0;
      const priceNum = plan.numericPrice !== undefined ? plan.numericPrice : (parseInt((plan.price || '0').replace(/[^0-9]/g, '')) || 0);
      calculatedRevenue += activeCount * priceNum;
    });
    setRevenue(calculatedRevenue);
  };

  useEffect(() => {
    loadDynamicStats();
  }, [plans]);

  /* OPEN MANAGE PLAN */
  const handleManagePlan = (plan) => {
    setSelectedPlan({ ...plan });
    setShowModal(true);
  };

  /* SAVE PLAN */
  const handleSavePlan = () => {
    const numPrice = parseInt(selectedPlan.price.replace(/[^0-9]/g, ''));
    const updatedPlan = {
      ...selectedPlan,
      numericPrice: isNaN(numPrice) ? 0 : numPrice
    };
    const updatedPlans = plans.map((plan) =>
      plan.id === selectedPlan.id ? updatedPlan : plan
    );
    setPlans(updatedPlans);
    localStorage.setItem("bitebloom_subscription_plans", JSON.stringify(updatedPlans));
    alert(`${selectedPlan.name} Plan Updated Successfully!`);
    setShowModal(false);
  };

  /* DELETE PLAN */
  const handleDeletePlan = async (id) => {
    const confirmDelete = await window.customConfirm(
      "Are you sure you want to delete this subscription plan? Users subscribed to this plan might lose access to features."
    );
    if (confirmDelete) {
      const updatedPlans = plans.filter((plan) => plan.id !== id);
      setPlans(updatedPlans);
      localStorage.setItem("bitebloom_subscription_plans", JSON.stringify(updatedPlans));
      alert("Plan deleted successfully!");
    }
  };

  /* ADD PLAN */
  const handleAddPlan = () => {
    if (!newPlanName || !newPlanPrice) {
      alert("Please enter both Plan Name and Price.");
      return;
    }
    const cleanPrice = newPlanPrice.startsWith("₹") ? newPlanPrice : `₹${newPlanPrice}`;
    const numericPrice = parseInt(newPlanPrice.replace(/[^0-9]/g, '')) || 0;
    const planId = newPlanName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    const newPlan = {
      id: planId,
      name: newPlanName,
      price: cleanPrice,
      numericPrice: numericPrice,
      color: "text-orange-400",
      button: "bg-orange-500/10 border border-orange-500/20 text-orange-400 hover:bg-orange-500/20",
      features: newPlanFeatures.split(",").map(f => f.trim()).filter(Boolean),
      locks: [],
      description: newPlanDescription,
      popular: newPlanPopular
    };

    const updatedPlans = [...plans, newPlan];
    setPlans(updatedPlans);
    localStorage.setItem("bitebloom_subscription_plans", JSON.stringify(updatedPlans));

    alert(`${newPlanName} Plan Created Successfully!`);
    setShowAddModal(false);

    // Reset inputs
    setNewPlanName("");
    setNewPlanPrice("");
    setNewPlanDescription("");
    setNewPlanFeatures("");
    setNewPlanPopular(false);
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#140705] text-white px-5 py-5 animate-fadeIn">
        
        {/* HEADER */}
        <div className="flex items-center justify-between mb-7">
          <h1 className="text-3xl font-bold tracking-wide">
            Subscription Plans
          </h1>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 transition-all duration-300 px-6 py-3.5 rounded-[24px] text-sm font-semibold shadow-xl"
          >
            <Plus className="w-4.5 h-4.5" />
            Add Plan
          </button>
        </div>

        {/* TOP STATS */}
        <div className="grid md:grid-cols-3 gap-5 mb-8">
          {/* CARD 1: ACTIVE SUBSCRIPTIONS */}
          <div className="bg-[#22100d] border border-[#3d1e18] rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-4xl font-bold">
                  {activeUsersCount}
                </h2>
                <p className="text-gray-400 mt-2 text-sm">
                  Active Subscriptions
                </p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                <Users className="w-7 h-7 text-blue-400" />
              </div>
            </div>
          </div>

          {/* CARD 2: MONTHLY REVENUE */}
          <div className="bg-[#22100d] border border-[#3d1e18] rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-4xl font-bold">
                  ₹{revenue.toLocaleString()}
                </h2>
                <p className="text-gray-400 mt-2 text-sm">
                  Monthly Revenue
                </p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-orange-500/10 flex items-center justify-center">
                <TrendingUp className="w-7 h-7 text-orange-400" />
              </div>
            </div>
          </div>

          {/* CARD 3: CHURN RATE */}
          <div className="bg-[#22100d] border border-[#3d1e18] rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-4xl font-bold">
                  {churnRate}%
                </h2>
                <p className="text-gray-400 mt-2 text-sm">
                  Churn Rate
                </p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-purple-500/10 flex items-center justify-center">
                <Percent className="w-7 h-7 text-purple-400" />
              </div>
            </div>
          </div>
        </div>

        {/* PLANS GRID */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto gap-6">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="relative flex flex-col justify-between bg-[#22100d] border border-[#3d1e18] rounded-[32px] p-7 shadow-2xl hover:scale-[1.02] transition-all duration-300"
            >
              {/* POPULAR BADGE */}
              {plan.popular && (
                <div className="absolute top-4 right-4">
                  <span className="flex items-center gap-1 bg-orange-500 text-white text-xs px-3 py-1 rounded-full font-semibold shadow-lg">
                    <Crown className="w-3 h-3" />
                    Popular
                  </span>
                </div>
              )}

              <div>
                {/* PLAN NAME */}
                <h2 className={`text-3xl font-bold mb-2 ${plan.color ? plan.color.split(" ")[0] : "text-orange-400"}`}>
                  {plan.name}
                </h2>

                {/* PRICE */}
                <div className="flex items-end gap-2">
                  <span className="text-5xl font-extrabold">
                    {plan.price}
                  </span>
                  <span className="text-gray-400 mb-1">
                    / month
                  </span>
                </div>

                {/* DESCRIPTION */}
                {plan.description && (
                  <p className="text-gray-400 mt-3 text-xs italic leading-relaxed">
                    {plan.description}
                  </p>
                )}

                {/* USERS */}
                <p className="text-gray-400 mt-4 text-xs font-semibold">
                  {userCounts[plan.id] || 0} active users
                </p>

                {/* FEATURES */}
                <div className="mt-6 space-y-3">
                  {plan.features.map((feature, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 text-gray-300"
                    >
                      <Check className="w-4 h-4 text-orange-400 flex-shrink-0" />
                      <span className="text-[14px]">
                        {feature}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* BUTTONS */}
              <div className="flex gap-3 mt-8">
                <button
                  onClick={() => handleManagePlan(plan)}
                  className={`flex-grow py-3.5 rounded-[20px] font-semibold transition-all duration-300 ${plan.button || "bg-orange-500/10 border border-orange-500/20 text-orange-400 hover:bg-orange-500/20"}`}
                >
                  Manage Plan
                </button>
                <button
                  onClick={() => handleDeletePlan(plan.id)}
                  className="px-4.5 py-3.5 rounded-[20px] bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/25 transition-all duration-300"
                  title="Delete Plan"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* MANAGE PLAN MODAL */}
        {showModal && selectedPlan && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-[#1d0b08] border border-[#3d1e18] rounded-3xl p-7 w-full max-w-md animate-fadeIn shadow-2xl">
              
              {/* TOP */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">
                  Manage Plan
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-white transition-all duration-300 p-1"
                >
                  <X />
                </button>
              </div>

              {/* FORM */}
              <div className="space-y-5">
                {/* PLAN NAME */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2 font-medium">
                    Plan Name
                  </label>
                  <input
                    type="text"
                    value={selectedPlan.name}
                    onChange={(e) =>
                      setSelectedPlan({
                        ...selectedPlan,
                        name: e.target.value,
                      })
                    }
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white focus:border-blue-500 transition"
                  />
                </div>

                {/* PRICE */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2 font-medium">
                    Monthly Price
                  </label>
                  <input
                    type="text"
                    value={selectedPlan.price}
                    onChange={(e) =>
                      setSelectedPlan({
                        ...selectedPlan,
                        price: e.target.value,
                      })
                    }
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white focus:border-blue-500 transition"
                  />
                </div>

                {/* DESCRIPTION */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2 font-medium">
                    Description
                  </label>
                  <textarea
                    value={selectedPlan.description || ""}
                    onChange={(e) =>
                      setSelectedPlan({
                        ...selectedPlan,
                        description: e.target.value,
                      })
                    }
                    rows={2}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white focus:border-blue-500 transition resize-none text-sm"
                    placeholder="Short description of this plan"
                  />
                </div>

                {/* FEATURES */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2 font-medium">
                    Features (comma separated)
                  </label>
                  <textarea
                    value={selectedPlan.features ? selectedPlan.features.join(", ") : ""}
                    onChange={(e) =>
                      setSelectedPlan({
                        ...selectedPlan,
                        features: e.target.value.split(",").map(f => f.trim()).filter(Boolean),
                      })
                    }
                    rows={3}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white focus:border-blue-500 transition resize-none text-sm"
                    placeholder="Feature 1, Feature 2, Feature 3"
                  />
                </div>

                {/* SAVE BUTTON */}
                <button
                  onClick={handleSavePlan}
                  className="w-full flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 py-3.5 rounded-2xl font-semibold transition-all duration-300 text-sm shadow-md"
                >
                  <Save className="w-4 h-4" />
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ADD PLAN MODAL */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-[#1d0b08] border border-[#3d1e18] rounded-3xl p-7 w-full max-w-md animate-fadeIn shadow-2xl">
              
              {/* TOP */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">
                  Add New Plan
                </h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-white transition-all duration-300 p-1"
                >
                  <X />
                </button>
              </div>

              {/* FORM */}
              <div className="space-y-4">
                {/* PLAN NAME */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2 font-medium">
                    Plan Name
                  </label>
                  <input
                    type="text"
                    value={newPlanName}
                    onChange={(e) => setNewPlanName(e.target.value)}
                    placeholder="e.g. Premium Pro"
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white focus:border-blue-500 transition"
                  />
                </div>

                {/* PRICE */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2 font-medium">
                    Monthly Price (e.g. 1999)
                  </label>
                  <input
                    type="text"
                    value={newPlanPrice}
                    onChange={(e) => setNewPlanPrice(e.target.value)}
                    placeholder="e.g. ₹1,999"
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white focus:border-blue-500 transition"
                  />
                </div>

                {/* DESCRIPTION */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2 font-medium">
                    Description
                  </label>
                  <textarea
                    value={newPlanDescription}
                    onChange={(e) => setNewPlanDescription(e.target.value)}
                    rows={2}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white focus:border-blue-500 transition resize-none text-sm"
                    placeholder="Brief summary of plan value proposition..."
                  />
                </div>

                {/* FEATURES */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2 font-medium">
                    Features (comma separated)
                  </label>
                  <textarea
                    value={newPlanFeatures}
                    onChange={(e) => setNewPlanFeatures(e.target.value)}
                    rows={3}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white focus:border-blue-500 transition resize-none text-sm"
                    placeholder="Feature 1, Feature 2, Feature 3"
                  />
                </div>

                {/* POPULAR TOGGLE */}
                <div className="flex items-center gap-3 py-1">
                  <input
                    type="checkbox"
                    id="popular"
                    checked={newPlanPopular}
                    onChange={(e) => setNewPlanPopular(e.target.checked)}
                    className="w-4.5 h-4.5 rounded border-[#43211a] bg-[#2a140f] text-blue-500 focus:ring-0"
                  />
                  <label htmlFor="popular" className="text-sm text-gray-300 font-medium cursor-pointer">
                    Mark as Popular / Recommended
                  </label>
                </div>

                {/* ADD BUTTON */}
                <button
                  onClick={handleAddPlan}
                  className="w-full flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 py-3.5 rounded-2xl font-semibold transition-all duration-300 text-sm shadow-md mt-2"
                >
                  <Plus className="w-4 h-4" />
                  Create Plan
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  );
}

export default Subscriptions;