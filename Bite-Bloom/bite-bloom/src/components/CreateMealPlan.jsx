import { useState, useEffect } from "react";
import DieticianLayout from "./DieticianLayout";
import { Plus, Trash2 } from "lucide-react";
import { getCommonUsers, getClientDietPlan, createDietPlan, updateDietPlan, getFoodItems, getUserCalorieHistory, getDieticianDashboard, getBackendSubscription } from "../services/api";
import { getFoodImage } from "../utils/foodImages";

// HELPER CONSTANTS & FUNCTIONS
const goalOptions = [
  { value: "muscle-gain", label: "Muscle Gain" },
  { value: "weight-loss", label: "Weight Loss" },
  { value: "keto-diet", label: "Keto Diet" },
  { value: "diabetic-care", label: "Diabetic Care" },
  { value: "vegan-plan", label: "Vegan Plan" },
  { value: "balanced-nutrition", label: "Balanced Nutrition" }
];

const dayNames = [
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" },
  { value: 7, label: "Sunday", short: "Sun" }
];

const getCurrentDayOfWeek = () => {
  const day = new Date().getDay();
  return day === 0 ? 7 : day;
};

const mealTypeOptions = [
  { value: "Breakfast", label: "Breakfast" },
  { value: "Lunch", label: "Lunch" },
  { value: "Snacks", label: "Snacks" },
  { value: "Dinner", label: "Dinner" }
];

const subcategoryOptions = [
  "Protein",
  "Grains",
  "Vegetables",
  "Fruits",
  "Nuts",
  "Dairy Products",
  "Beverages",
  "Custom / Manual Entry"
];

const normalizeGoalKey = (goalStr) => {
  if (!goalStr) return "";
  const cleaned = goalStr.toLowerCase().trim().replace(/_/g, " ").replace(/-/g, " ");
  if (cleaned.includes("weight loss")) return "weight-loss";
  if (cleaned.includes("muscle gain")) return "muscle-gain";
  if (cleaned.includes("keto")) return "keto-diet";
  if (cleaned.includes("vegan")) return "vegan-plan";
  if (cleaned.includes("diabetic")) return "diabetic-care";
  if (cleaned.includes("balanced")) return "balanced-nutrition";
  return cleaned.replace(/\s+/g, "-");
};

const matchCategory = (foodCat, targetCat) => {
  if (!foodCat || !targetCat) return false;
  const f = foodCat.toLowerCase().trim();
  const t = targetCat.toLowerCase().trim();
  if (f === t) return true;
  if (t === "dairy products" && f === "dairy") return true;
  if (t === "vegetables" && f === "veg") return true;
  return false;
};

const mapSpecialtyToGoal = (specialty) => {
  if (!specialty) return "Weight Loss";
  const s = specialty.toLowerCase().trim();
  if (s.includes("weight loss")) return "Weight Loss";
  if (s.includes("muscle gain")) return "Muscle Gain";
  if (s.includes("keto")) return "Keto Diet";
  if (s.includes("vegan")) return "Vegan Plan";
  if (s.includes("diabetic") || s.includes("diabetes")) return "Diabetic Care";
  if (s.includes("balanced")) return "Balanced Nutrition";
  return "Weight Loss";
};

function CreateMealPlan() {
  // CLIENTS
  const [clients, setClients] = useState([]);
  const [selectedClientEmail, setSelectedClientEmail] = useState("");
  const [existingPlanId, setExistingPlanId] = useState(null);
  const [clientCalorieLogs, setClientCalorieLogs] = useState([]);

  // FOOD PICKER STATE
  const [showFoodPicker, setShowFoodPicker] = useState(false);
  const [activeMealType, setActiveMealType] = useState(""); // "breakfast", "lunch", "dinner", "snacks"
  const [planGoal, setPlanGoal] = useState("Weight Loss");
  const [rawFoods, setRawFoods] = useState([]);

  const [pickerGoal, setPickerGoal] = useState("weight-loss");
  const [pickerMealType, setPickerMealType] = useState("Breakfast");
  const [pickerSubcategory, setPickerSubcategory] = useState("Protein");

  const [customFood, setCustomFood] = useState({
    name: "",
    calories: "0",
    protein: "0",
    carbs: "0",
    fat: "0"
  });

  // MEAL TEMPLATE CREATOR
  const createMeal = (name, calories, protein, carbs, fat, image, category = "Custom / Manual Entry") => ({
    id: Date.now() + Math.random(),
    name,
    calories,
    protein,
    carbs,
    fat,
    image,
    category
  });

  // STATES FOR MEALS
  const createBlankWeeklyPlan = () => ({
    1: { breakfast: [], lunch: [], dinner: [], snacks: [] },
    2: { breakfast: [], lunch: [], dinner: [], snacks: [] },
    3: { breakfast: [], lunch: [], dinner: [], snacks: [] },
    4: { breakfast: [], lunch: [], dinner: [], snacks: [] },
    5: { breakfast: [], lunch: [], dinner: [], snacks: [] },
    6: { breakfast: [], lunch: [], dinner: [], snacks: [] },
    7: { breakfast: [], lunch: [], dinner: [], snacks: [] }
  });

  const [weeklyPlan, setWeeklyPlan] = useState(createBlankWeeklyPlan());
  const [activeDay, setActiveDay] = useState(1);

  // Load clients and foods
  useEffect(() => {
    const loadClients = async () => {
      try {
        const dash = await getDieticianDashboard();
        const assignedEmails = dash?.profile?.assignedUserIds || [];
        
        // Extract and map dietician specialty
        const specialty = dash?.profile?.specialty;
        const mappedGoal = mapSpecialtyToGoal(specialty);
        setPlanGoal(mappedGoal);

        const users = await getCommonUsers();
        
        // Filter out dietician and admin, and only keep assigned users
        const assignedClients = users.filter(
          (u) => (!u.role || u.role.toLowerCase() === "role_user" || u.role.toLowerCase() === "user") &&
                 assignedEmails.map(e => e.toLowerCase().trim()).includes(u.email.toLowerCase().trim())
        );

        // Fetch subscription status for each assigned user to check if premium
        const premiumClients = [];
        for (const u of assignedClients) {
          try {
            const sub = await getBackendSubscription(u.email);
            if (sub && sub.active && sub.planId === "premium") {
              premiumClients.push(u);
            }
          } catch (err) {
            console.error(`Failed to fetch subscription for ${u.email}:`, err);
          }
        }
        
        setClients(premiumClients);

        // Pre-select temp client from chat redirection or first client
        const tempClientName = localStorage.getItem("bitebloom_temp_selected_client");
        let preSelect = null;
        if (tempClientName) {
          preSelect = premiumClients.find(c => (c.username || c.name) === tempClientName);
          localStorage.removeItem("bitebloom_temp_selected_client");
        }
        
        if (preSelect) {
          setSelectedClientEmail(preSelect.email);
        } else if (premiumClients.length > 0) {
          setSelectedClientEmail(premiumClients[0].email);
        }
      } catch (err) {
        console.error("Failed to load clients in meal plan editor", err);
      }
    };

    const loadFoods = async () => {
      try {
        const foods = await getFoodItems();
        setRawFoods(foods);
      } catch (err) {
        console.error("Failed to load food database in CreateMealPlan:", err);
      }
    };

    loadClients();
    loadFoods();
  }, []);

  // When selectedClientEmail changes, load their assigned plan from the backend if it exists
  useEffect(() => {
    if (!selectedClientEmail) return;

    const loadClientPlan = async () => {
      try {
        // Fetch client's calorie history to see what they logged today
        const clientObj = clients.find(c => c.email === selectedClientEmail);
        if (clientObj && clientObj.id) {
          try {
            const logs = await getUserCalorieHistory(clientObj.id);
            if (Array.isArray(logs)) {
              const todayStr = new Date().toISOString().split("T")[0];
              const todayLogs = logs.filter(log => log.date === todayStr);
              setClientCalorieLogs(todayLogs);
            } else {
              setClientCalorieLogs([]);
            }
          } catch (e) {
            console.error("Error loading client calorie logs:", e);
            setClientCalorieLogs([]);
          }
        } else {
          setClientCalorieLogs([]);
        }

        const plan = await getClientDietPlan(selectedClientEmail);
        if (plan) {
          setExistingPlanId(plan.id);
          const loadedPlan = createBlankWeeklyPlan();

          (plan.meals || []).forEach(m => {
            const dayNum = m.day || 1;
            const type = m.mealType || "Breakfast";
            const typeKey = type.toLowerCase();
            const mapped = createMeal(
              m.foodName,
              String(m.calories || 0),
              String(m.protein || 0),
              String(m.carbs || 0),
              String(m.fat || 0),
              m.image || getFoodImage(m.foodName, type),
              m.category || "Custom / Manual Entry"
            );
            if (loadedPlan[dayNum] && loadedPlan[dayNum][typeKey]) {
              loadedPlan[dayNum][typeKey].push(mapped);
            } else if (loadedPlan[dayNum]) {
              loadedPlan[dayNum].snacks.push(mapped);
            }
          });

          setWeeklyPlan(loadedPlan);
        } else {
          setExistingPlanId(null);
          setWeeklyPlan(createBlankWeeklyPlan());
        }
      } catch (e) {
        console.error("Error loading client meal plan", e);
      }
    };
    loadClientPlan();
  }, [selectedClientEmail, clients]);

  // DELETE MEAL
  const deleteMeal = (id, setter) => {
    setter((prev) => prev.filter((meal) => meal.id !== id));
  };

  // UPDATE FIELD IN A MEAL
  const updateMealField = (id, field, val, setter) => {
    setter((prev) => prev.map(m => m.id === id ? { ...m, [field]: val } : m));
  };

  // SAVE MEAL PLAN
  const saveMealPlan = async () => {
    if (!selectedClientEmail) {
      alert("Please select a client first!");
      return;
    }

    const clientObj = clients.find(c => c.email === selectedClientEmail);
    const clientName = clientObj ? (clientObj.username || clientObj.name) : "Client";

    const mealsArray = [];
    
    for (let dayNum = 1; dayNum <= 7; dayNum++) {
      const dayMeals = weeklyPlan[dayNum];
      dayMeals.breakfast.forEach(m => mealsArray.push({ day: dayNum, mealType: "Breakfast", foodName: m.name, portion: "1 portion", calories: Number(m.calories) || 0, protein: Number(m.protein) || 0, carbs: Number(m.carbs) || 0, fat: Number(m.fat) || 0, image: m.image, time: "7:30 AM", category: m.category }));
      dayMeals.lunch.forEach(m => mealsArray.push({ day: dayNum, mealType: "Lunch", foodName: m.name, portion: "1 portion", calories: Number(m.calories) || 0, protein: Number(m.protein) || 0, carbs: Number(m.carbs) || 0, fat: Number(m.fat) || 0, image: m.image, time: "12:30 PM", category: m.category }));
      dayMeals.dinner.forEach(m => mealsArray.push({ day: dayNum, mealType: "Dinner", foodName: m.name, portion: "1 portion", calories: Number(m.calories) || 0, protein: Number(m.protein) || 0, carbs: Number(m.carbs) || 0, fat: Number(m.fat) || 0, image: m.image, time: "7:30 PM", category: m.category }));
      dayMeals.snacks.forEach(m => mealsArray.push({ day: dayNum, mealType: "Snacks", foodName: m.name, portion: "1 portion", calories: Number(m.calories) || 0, protein: Number(m.protein) || 0, carbs: Number(m.carbs) || 0, fat: Number(m.fat) || 0, image: m.image, time: "4:00 PM", category: m.category }));
    }

    const dailyCalories = Math.round(mealsArray.reduce((acc, f) => acc + f.calories, 0) / 7) || 0;

    const payload = {
      title: `Diet Plan for ${clientName}`,
      description: `Personalized professional diet plan`,
      goalType: planGoal,
      dailyCalories,
      meals: mealsArray,
      assignedUserIds: [selectedClientEmail],
      status: "ACTIVE"
    };

    try {
      if (existingPlanId) {
        await updateDietPlan(existingPlanId, payload);
      } else {
        await createDietPlan(payload);
      }
      alert(`Meal Plan for ${clientName} published successfully to database!`);
      // Reload
      const updatedPlan = await getClientDietPlan(selectedClientEmail);
      if (updatedPlan) {
        setExistingPlanId(updatedPlan.id);
      }
    } catch (e) {
      console.error(e);
      alert("Failed to save and publish meal plan: " + e.message);
    }
  };

  // SECTION COMPONENT
  const MealSection = ({ title, color, meals, setMeals, type }) => {
    // Filter out food items logged/checked off by the user today
    const displayedMeals = meals.filter(m => {
      if (activeDay !== getCurrentDayOfWeek()) return true;
      const isLogged = clientCalorieLogs.some(log => 
        log.mealType.toUpperCase() === type.toUpperCase() && 
        log.foodName.toLowerCase() === m.name.toLowerCase()
      );
      return !isLogged;
    });

    return (
      <div className="bg-[#24110d]/80 border border-[#3a1d15] rounded-2xl overflow-hidden mb-6 backdrop-blur-md">
        <div className={`flex justify-between items-center px-5 py-4 bg-gradient-to-r ${color}`}>
          <h2 className="font-bold text-lg">{title}</h2>
          <button
            onClick={() => {
              setActiveMealType(type);

              let capMeal = "Breakfast";
              if (type === "lunch") capMeal = "Lunch";
              else if (type === "dinner") capMeal = "Dinner";
              else if (type === "snacks") capMeal = "Snacks";
              setPickerMealType(capMeal);

              const mappedGoal = normalizeGoalKey(planGoal) || "weight-loss";
              setPickerGoal(mappedGoal);
              setPickerSubcategory("Protein");
              setShowFoodPicker(true);
            }}
            className="bg-white/15 hover:bg-white/25 transition text-xs px-3.5 py-1.5 rounded-full flex items-center gap-1 font-semibold"
          >
            <Plus size={14} /> Add Item
          </button>
        </div>

        <div className="p-4 space-y-4">
          {displayedMeals.map((meal) => (
            <div
              key={meal.id}
              className="bg-[#2b1611]/50 border border-[#4a261d] rounded-2xl p-4 flex flex-col gap-4"
            >
              {/* Editable fields & values */}
              <div className="flex flex-wrap items-center gap-3">
                <img
                  src={meal.image}
                  alt={meal.name}
                  className="w-14 h-14 rounded-xl object-cover border border-[#5a2c1f]"
                />

                <div className="flex-1 min-w-[200px]">
                  <label className="text-[10px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Food Description & Weight (Editable)</label>
                  <input
                    type="text"
                    value={meal.name}
                    onChange={(e) => updateMealField(meal.id, "name", e.target.value, setMeals)}
                    className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-3 py-2 outline-none text-white focus:border-green-500 text-sm transition"
                  />
                </div>

                <div className="w-24">
                  <label className="text-[10px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Calories</label>
                  <input
                    type="number"
                    value={meal.calories}
                    onChange={(e) => updateMealField(meal.id, "calories", e.target.value, setMeals)}
                    className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-3 py-2 outline-none text-white focus:border-green-500 text-sm transition"
                  />
                </div>

                <div className="w-20">
                  <label className="text-[10px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Protein (g)</label>
                  <input
                    type="number"
                    value={meal.protein}
                    onChange={(e) => updateMealField(meal.id, "protein", e.target.value, setMeals)}
                    className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-3 py-2 outline-none text-white focus:border-green-500 text-sm transition"
                  />
                </div>

                <div className="w-20">
                  <label className="text-[10px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Carbs (g)</label>
                  <input
                    type="number"
                    value={meal.carbs}
                    onChange={(e) => updateMealField(meal.id, "carbs", e.target.value, setMeals)}
                    className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-3 py-2 outline-none text-white focus:border-green-500 text-sm transition"
                  />
                </div>

                <div className="w-20">
                  <label className="text-[10px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Fat (g)</label>
                  <input
                    type="number"
                    value={meal.fat}
                    onChange={(e) => updateMealField(meal.id, "fat", e.target.value, setMeals)}
                    className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-3 py-2 outline-none text-white focus:border-green-500 text-sm transition"
                  />
                </div>

                <button
                  onClick={() => deleteMeal(meal.id, setMeals)}
                  className="text-red-400 hover:text-red-300 transition p-2 hover:bg-red-500/10 rounded-xl mt-4 md:mt-0"
                  title="Delete Item"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
          {displayedMeals.length === 0 && (
            <p className="text-center py-4 text-xs text-gray-500">No meals registered in this section. Add one!</p>
          )}
        </div>
      </div>
    );
  };

  const getActiveMealsSetter = () => {
    const mealKey = activeMealType;
    return (newMeals) => setWeeklyPlan(prev => {
      const currentMeals = prev[activeDay][mealKey] || [];
      const updatedMeals = typeof newMeals === 'function' ? newMeals(currentMeals) : newMeals;
      return {
        ...prev,
        [activeDay]: {
          ...prev[activeDay],
          [mealKey]: updatedMeals
        }
      };
    });
  };

  const getFilteredFoods = () => {
    if (pickerSubcategory === "Custom / Manual Entry") {
      return [];
    }

    return rawFoods.filter(f => {
      const matchesCat = matchCategory(f.category, pickerSubcategory);
      if (!matchesCat) return false;

      // Strictly check that the food item has the selected goal
      const matchesGoal = f.goals && f.goals.includes(pickerGoal);
      if (!matchesGoal) return false;

      const matchesMeal = !f.mealTypes || f.mealTypes.length === 0 || 
        f.mealTypes.some(m => m.toLowerCase() === pickerMealType.toLowerCase());
      if (!matchesMeal) return false;

      return true;
    }).map(f => ({
      name: f.name,
      calories: String(f.calories || 0),
      protein: String(f.protein || 0),
      carbs: String(f.carbs || 0),
      fat: String(f.fat || 0),
      image: f.imageUrl || getFoodImage(f.name, f.category)
    }));
  };

  const filteredFoods = getFilteredFoods();

  return (
    <DieticianLayout>
      <div className="animate-fadeIn text-white">
        <h1 className="text-4xl font-bold mb-2">Create Meal Plan</h1>
        <p className="text-gray-400 mb-8">Design a customized daily meal plan for a specific connected user.</p>

        {/* CLIENT & GOAL SELECTORS */}
        <div className="bg-[#24110d]/80 border border-[#3a1d15] rounded-2xl p-5 mb-8 backdrop-blur-md">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs text-gray-300 block mb-3 font-semibold uppercase tracking-wider">
                Target Connected Client
              </label>
              <select
                value={selectedClientEmail}
                onChange={(e) => setSelectedClientEmail(e.target.value)}
                className="w-full bg-[#2f1812] border border-[#4b281f] rounded-xl px-4 py-3 outline-none text-white focus:border-green-500 transition text-sm font-medium"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.email}>
                    {c.username || c.name} ({c.email})
                  </option>
                ))}
                {clients.length === 0 && (
                  <option value="">No clients found. Add one under Manage Users first.</option>
                )}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-300 block mb-3 font-semibold uppercase tracking-wider">
                Meal Plan Goal Category
              </label>
              <div className="w-full bg-[#1b0c09] border border-[#3e1e17] rounded-xl px-4 py-3 text-white text-sm font-semibold flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
                {planGoal}
              </div>
            </div>
          </div>
        </div>

        {/* DAY SELECTOR TABS */}
        <div className="bg-[#24110d]/80 border border-[#3a1d15] rounded-2xl p-5 mb-8 backdrop-blur-md">
          <label className="text-xs text-gray-300 block mb-4 font-semibold uppercase tracking-wider">
            Select Day to Design Meal Plan (Assign 7 Days Total)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {dayNames.map((d) => {
              const isActive = activeDay === d.value;
              const isToday = d.value === getCurrentDayOfWeek();
              return (
                <button
                  key={d.value}
                  onClick={() => setActiveDay(d.value)}
                  className={`relative px-4 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider transition duration-300 border flex flex-col items-center justify-center gap-1 ${
                    isActive
                      ? "bg-gradient-to-r from-orange-600 to-red-600 text-white border-orange-500 shadow-lg shadow-orange-600/20"
                      : "bg-[#2d1611]/50 text-gray-400 hover:text-white border-[#4d261d]/60 hover:border-orange-500/30 hover:bg-[#341912]/50"
                  }`}
                >
                  <span>{d.label}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                    isActive ? "bg-white/20 text-white" : "bg-orange-500/10 text-orange-400 border border-orange-500/25"
                  }`}>
                    Day {d.value}
                  </span>
                  {isToday && (
                    <span className="absolute -top-1.5 -right-1.5 bg-green-500 text-white text-[8px] font-black uppercase px-2 py-0.5 rounded-full border border-[#24110d] animate-pulse">
                      Today
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* MEAL SECTIONS */}
        <MealSection
          title="Breakfast Plan"
          color="from-orange-950/60 to-transparent"
          meals={weeklyPlan[activeDay]?.breakfast || []}
          setMeals={(newMeals) => setWeeklyPlan(prev => {
            const currentMeals = prev[activeDay]?.breakfast || [];
            const updatedMeals = typeof newMeals === 'function' ? newMeals(currentMeals) : newMeals;
            return {
              ...prev,
              [activeDay]: { ...prev[activeDay], breakfast: updatedMeals }
            };
          })}
          type="breakfast"
        />

        <MealSection
          title="Lunch Plan"
          color="from-yellow-950/60 to-transparent"
          meals={weeklyPlan[activeDay]?.lunch || []}
          setMeals={(newMeals) => setWeeklyPlan(prev => {
            const currentMeals = prev[activeDay]?.lunch || [];
            const updatedMeals = typeof newMeals === 'function' ? newMeals(currentMeals) : newMeals;
            return {
              ...prev,
              [activeDay]: { ...prev[activeDay], lunch: updatedMeals }
            };
          })}
          type="lunch"
        />

        <MealSection
          title="Dinner Plan"
          color="from-purple-950/60 to-transparent"
          meals={weeklyPlan[activeDay]?.dinner || []}
          setMeals={(newMeals) => setWeeklyPlan(prev => {
            const currentMeals = prev[activeDay]?.dinner || [];
            const updatedMeals = typeof newMeals === 'function' ? newMeals(currentMeals) : newMeals;
            return {
              ...prev,
              [activeDay]: { ...prev[activeDay], dinner: updatedMeals }
            };
          })}
          type="dinner"
        />

        <MealSection
          title="Snacks & Extras"
          color="from-green-950/60 to-transparent"
          meals={weeklyPlan[activeDay]?.snacks || []}
          setMeals={(newMeals) => setWeeklyPlan(prev => {
            const currentMeals = prev[activeDay]?.snacks || [];
            const updatedMeals = typeof newMeals === 'function' ? newMeals(currentMeals) : newMeals;
            return {
              ...prev,
              [activeDay]: { ...prev[activeDay], snacks: updatedMeals }
            };
          })}
          type="snacks"
        />

        {/* SAVE BUTTON */}
        <div className="flex justify-end mt-4">
          <button
            onClick={saveMealPlan}
            className="bg-green-600 hover:bg-green-700 transition px-8 py-4 rounded-2xl font-bold uppercase tracking-wider text-xs shadow-lg shadow-green-500/10"
          >
            Save & Publish Meal Plan
          </button>
        </div>
      </div>

      {/* CATEGORY-BASED FOOD PICKER MODAL */}
      {showFoodPicker && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-[#1f0a07] border border-[#4a261d] w-full max-w-4xl rounded-[32px] p-6 relative flex flex-col max-h-[85vh] text-white shadow-2xl">
            
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xl font-bold capitalize">Select Food for {pickerMealType}</h3>
                <p className="text-xs text-gray-400 mt-1">Browse items matching goals and categories, or input a custom entry.</p>
              </div>
              <button
                onClick={() => setShowFoodPicker(false)}
                className="bg-[#3a1d15] hover:bg-[#4a261d] text-gray-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-semibold transition"
              >
                Close
              </button>
            </div>

            {/* Level 1: Target Goal Tabs */}
            <div className="mb-4">
              <div className="text-[11px] text-gray-400 font-bold uppercase tracking-wider mb-2">1. Target Fitness Goal (Dietician Specialty)</div>
              <div className="flex flex-wrap gap-2">
                {goalOptions
                  .filter(g => normalizeGoalKey(planGoal) === g.value)
                  .map(g => {
                    const isActive = pickerGoal === g.value;
                    return (
                      <button
                        key={g.value}
                        onClick={() => setPickerGoal(g.value)}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition flex items-center gap-1.5 ${
                          isActive
                            ? "bg-green-600 text-white shadow-lg shadow-green-600/20"
                            : "bg-[#2d1611] text-gray-300 hover:bg-[#3d1f18]"
                        }`}
                      >
                        {g.label}
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                          isActive ? "bg-white text-green-700" : "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                        }`}>
                          Active
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Level 2: Meal Association Tabs */}
            <div className="mb-4">
              <div className="text-[11px] text-gray-400 font-bold uppercase tracking-wider mb-2">2. Associated Meal Schedule</div>
              <div className="flex flex-wrap gap-2">
                {mealTypeOptions.map(m => {
                  const isActive = pickerMealType === m.value;
                  const isSectionMeal = activeMealType.toLowerCase() === m.value.toLowerCase();
                  return (
                    <button
                      key={m.value}
                      onClick={() => setPickerMealType(m.value)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition ${
                        isActive
                          ? "bg-orange-600 text-white shadow-lg"
                          : "bg-[#2d1611] text-gray-400 hover:bg-[#3d1f18] hover:text-white"
                      }`}
                    >
                      {m.label}
                      {isSectionMeal && " (Target)"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Level 3: Food Category (Subcategory) Tabs */}
            <div className="mb-6 border-b border-[#4a261d] pb-4">
              <div className="text-[11px] text-gray-400 font-bold uppercase tracking-wider mb-2">3. Food Categories</div>
              <div className="flex flex-wrap gap-2">
                {subcategoryOptions.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setPickerSubcategory(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition ${
                      pickerSubcategory === cat
                        ? "bg-blue-600 text-white shadow-lg"
                        : "bg-[#2d1611] text-gray-400 hover:bg-[#3d1f18] hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Content List */}
            {pickerSubcategory !== "Custom / Manual Entry" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto flex-grow pr-1">
                {filteredFoods.map((food) => (
                  <div
                    key={food.name}
                    onClick={() => {
                      const newMeal = createMeal(food.name, food.calories, food.protein, food.carbs, food.fat, food.image, pickerSubcategory);
                      const setter = getActiveMealsSetter();
                      setter(prev => [...prev, newMeal]);
                      setShowFoodPicker(false);
                    }}
                    className="bg-[#2a120d] hover:bg-[#3a1d15] border border-[#4d261d] hover:border-green-500/40 rounded-2xl p-4 flex gap-4 cursor-pointer transition duration-300 group"
                  >
                    <img src={food.image} alt={food.name} className="w-16 h-16 rounded-xl object-cover border border-[#4d261d] group-hover:scale-105 transition-transform" />
                    <div className="flex-grow">
                      <h4 className="font-bold text-sm text-white group-hover:text-green-400 transition-colors">{food.name}</h4>
                      <div className="grid grid-cols-4 gap-2 mt-2.5 text-[10px] text-gray-400">
                        <div>Cal: <span className="text-white font-semibold">{food.calories}</span></div>
                        <div>Prot: <span className="text-white font-semibold">{food.protein}g</span></div>
                        <div>Carbs: <span className="text-white font-semibold">{food.carbs}g</span></div>
                        <div>Fat: <span className="text-white font-semibold">{food.fat}g</span></div>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredFoods.length === 0 && (
                  <div className="col-span-2 text-center py-12 text-sm text-gray-400 bg-[#24110d]/50 border border-[#3a1d15] rounded-2xl">
                    No matching food items found for this selection in the database.
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4 max-w-lg mx-auto w-full overflow-y-auto flex-grow pr-1">
                <div className="bg-[#2a120d] border border-[#4d261d] p-6 rounded-2xl space-y-4">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Food Description & Portion</label>
                    <input
                      type="text"
                      value={customFood.name}
                      onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })}
                      placeholder="e.g. Boiled Quinoa with Berries (200g)"
                      className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-4 py-2.5 outline-none text-white focus:border-green-500 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Calories</label>
                      <input
                        type="number"
                        value={customFood.calories}
                        onChange={(e) => setCustomFood({ ...customFood, calories: e.target.value })}
                        className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-4 py-2.5 outline-none text-white focus:border-green-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Protein (g)</label>
                      <input
                        type="number"
                        value={customFood.protein}
                        onChange={(e) => setCustomFood({ ...customFood, protein: e.target.value })}
                        className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-4 py-2.5 outline-none text-white focus:border-green-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Carbs (g)</label>
                      <input
                        type="number"
                        value={customFood.carbs}
                        onChange={(e) => setCustomFood({ ...customFood, carbs: e.target.value })}
                        className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-4 py-2.5 outline-none text-white focus:border-green-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Fat (g)</label>
                      <input
                        type="number"
                        value={customFood.fat}
                        onChange={(e) => setCustomFood({ ...customFood, fat: e.target.value })}
                        className="w-full bg-[#3a241d] border border-[#5a3428] rounded-xl px-4 py-2.5 outline-none text-white focus:border-green-500 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (!customFood.name.trim()) {
                        alert("Please enter a food name!");
                        return;
                      }
                      const newMeal = createMeal(
                        customFood.name,
                        customFood.calories || "0",
                        customFood.protein || "0",
                        customFood.carbs || "0",
                        customFood.fat || "0",
                        getFoodImage(customFood.name, "Custom / Manual Entry"),
                        "Custom / Manual Entry"
                      );
                      const setter = getActiveMealsSetter();
                      setter(prev => [...prev, newMeal]);
                      setShowFoodPicker(false);
                      setCustomFood({ name: "", calories: "0", protein: "0", carbs: "0", fat: "0" });
                    }}
                    className="w-full bg-green-600 hover:bg-green-700 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition shadow-lg shadow-green-500/10"
                  >
                    Add Custom Food Item
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DieticianLayout>
  );
}

export default CreateMealPlan;