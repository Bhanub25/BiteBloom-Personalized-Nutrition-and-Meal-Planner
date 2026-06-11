import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "./DashboardLayout";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
} from "recharts";
import {
  Flame,
  Droplets,
  Activity,
  TrendingDown,
  Clock3,
  RefreshCw,
  AlertTriangle,
  Award,
  X,
  Check,
  Lock
} from "lucide-react";
import {
  getProfile,
  getTodayWater,
  logWater,
  resetTodayWater,
  getWeightHistory,
  getMyAppointments,
  getDieticians,
  bookAppointment,
  getTodayCalorieSummary,
  logCalorie,
  getMyRecommendations,
  getMyDietPlans,
  getBackendSubscription,
  resetTodayCalories,
  saveBackendSubscription,
} from "../services/api";

const isMealTimeUnlocked = (mealType) => {
  if (!mealType) return true;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  switch (mealType.toUpperCase().trim()) {
    case "BREAKFAST":
      return currentMinutes >= 540; // 9:00 AM
    case "LUNCH":
      return currentMinutes >= 750; // 12:30 PM
    case "SNACKS":
    case "SNACK":
      return currentMinutes >= 1020; // 5:00 PM
    case "DINNER":
      return currentMinutes >= 1140; // 7:00 PM
    default:
      return true;
  }
};

const getMealUnlockTimeStr = (mealType) => {
  if (!mealType) return "";
  switch (mealType.toUpperCase().trim()) {
    case "BREAKFAST": return "9:00 AM";
    case "LUNCH": return "12:30 PM";
    case "SNACKS":
    case "SNACK": return "5:00 PM";
    case "DINNER": return "7:00 PM";
    default: return "";
  }
};

function UserDashboard() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(() => {
    const userStr = localStorage.getItem("bitebloom_user");
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (e) {
        console.error(e);
      }
    }
    return null;
  });
  const [userName, setUserName] = useState(() => {
    const userStr = localStorage.getItem("bitebloom_user");
    if (userStr) {
      try {
        return JSON.parse(userStr).name || "Alex Johnson";
      } catch (e) {
        console.error(e);
      }
    }
    return "Alex Johnson";
  });
  const [isMealPlanSubscribed, setIsMealPlanSubscribed] = useState(false);

  // Profile and Progress states
  const [height, setHeight] = useState(0);
  const [weight, setWeight] = useState(0);
  const [bmi, setBmi] = useState(0);
  const [calorieGoal, setCalorieGoal] = useState(0);
  const [weightProgress, setWeightProgress] = useState([]);
  const [weightLossThisMonth, setWeightLossThisMonth] = useState(0);

  // Water Log State
  const [waterIntake, setWaterIntake] = useState(0);

  // Appointments & Consultations State
  const [appointments, setAppointments] = useState([]);
  const [dieticians, setDieticians] = useState([]);
  const [apptForm, setApptForm] = useState({
    dieticianId: "",
    date: "",
    time: "",
    type: "Initial Consultation",
    duration: "30 min"
  });

  // Meal Toggling & Synced Custom Meals
  const [meals, setMeals] = useState([]);
  const [caloriesConsumed, setCaloriesConsumed] = useState(0);
  const [activePlanId, setActivePlanId] = useState(null);

  const [mealAlert, setMealAlert] = useState(null);
  const [checklistFinished, setChecklistFinished] = useState(false);

  const todayStr = new Date().toISOString().split("T")[0];

  const loadDashboardData = async () => {
    // 1. Fetch user session
    const userStr = localStorage.getItem("bitebloom_user");
    let userObj = currentUser;
    if (userStr && !userObj) {
      try {
        const u = JSON.parse(userStr);
        setUserName(u.name || "Alex Johnson");
        setCurrentUser(u);
        userObj = u;
      } catch (e) {
        console.error(e);
      }
    }

    // Check backend subscription status for Premium tier
    let hasMealPlanSub = false;
    if (userObj && userObj.email) {
      try {
        const sub = await getBackendSubscription(userObj.email);
        if (sub && sub.active && sub.subscriptionData) {
          const subData = JSON.parse(sub.subscriptionData);
          if (subData && subData.planId === "premium") {
            hasMealPlanSub = true;
          }
        }
      } catch (e) {
        console.warn("Failed to check backend subscription, falling back to local storage:", e);
      }

      // Fallback/sync check with local storage
      if (!hasMealPlanSub) {
        const subStr = localStorage.getItem(`bitebloom_subscription_${userObj.email}`);
        if (subStr) {
          try {
            const sub = JSON.parse(subStr);
            if (sub && sub.active && sub.planId === "premium") {
              hasMealPlanSub = true;
              // Auto-sync back to the backend database
              try {
                await saveBackendSubscription(userObj.email, sub);
              } catch (syncErr) {
                console.error("Auto-sync subscription to backend from dashboard failed:", syncErr);
              }
            }
          } catch (err) {
            console.error(err);
          }
        }
      }
    }
    setIsMealPlanSubscribed(hasMealPlanSub);

    // Check if checklist was already completed today
    const isCompletedToday = localStorage.getItem(`bitebloom_meals_completed_${todayStr}_${userObj?.email}`) === "true";

    // 2. Fetch Profile Info
    let profileData = null;
    try {
      const profile = await getProfile();
      if (profile) {
        setHeight(profile.height);
        setWeight(profile.weight);
        setBmi(profile.bmi);
        profileData = profile;
      }
    } catch (e) {
      console.error("Error loading health profile:", e);
    }

    // 3. Weight Progress History
    try {
      const wHistory = await getWeightHistory();
      if (Array.isArray(wHistory)) {
        setWeightProgress(wHistory);
      }
      
      if (profileData && profileData.startingWeight > 0) {
        const loss = (profileData.startingWeight - profileData.weight).toFixed(1);
        setWeightLossThisMonth(Number(loss) > 0 ? Number(loss) : 0);
      } else if (Array.isArray(wHistory) && wHistory.length > 1) {
        const initial = wHistory[0].weight;
        const latest = wHistory[wHistory.length - 1].weight;
        const loss = (initial - latest).toFixed(1);
        setWeightLossThisMonth(Number(loss) > 0 ? Number(loss) : 0);
      } else {
        setWeightLossThisMonth(0);
      }
    } catch (e) {
      console.error("Error loading weight history:", e);
      setWeightLossThisMonth(0);
    }

    // 4. Fetch Water Intake
    try {
      const wLog = await getTodayWater();
      if (wLog && typeof wLog.amount === "number") {
        setWaterIntake(wLog.amount);
      } else {
        setWaterIntake(0);
      }
    } catch (e) {
      console.error("Error loading water intake:", e);
      setWaterIntake(0);
    }

    // 5. Fetch Calorie Logs and Sync Assigned Diet Plan Meals
    let calSummary = null;
    try {
      calSummary = await getTodayCalorieSummary();
    } catch (e) {
      console.error("Error loading calorie summary:", e);
    }

    let assignedMealsList = [];
    try {
      const plans = await getMyDietPlans();
      if (Array.isArray(plans) && plans.length > 0) {
        const activePlan = plans.find(p => p.status === "ACTIVE") || plans[0];

        if (activePlan) {
          setActivePlanId(activePlan.id);

          if (Array.isArray(activePlan.meals) && activePlan.meals.length > 0) {
            const currentDay = new Date().getDay() === 0 ? 7 : new Date().getDay();
            const todayMealsOnly = activePlan.meals.filter(m => (m.day || 1) === currentDay);

            assignedMealsList = todayMealsOnly.map((item, idx) => {
              const type = item.mealType || "Breakfast";
              const rawCal = Number(item.calories) || 0;

              // Check if logged today
              const isLogged = calSummary && Array.isArray(calSummary.logs) && calSummary.logs.some(
                l => {
                  const typeMatch = l.mealType && l.mealType.toUpperCase().trim() === type.toUpperCase().trim();
                  const nameMatch = l.foodName && item.foodName && l.foodName.toLowerCase().trim() === item.foodName.toLowerCase().trim();
                  return typeMatch && nameMatch;
                }
              );

              return {
                id: `meal_${idx}`,
                label: type,
                name: item.foodName,
                calories: rawCal,
                time: item.time || "N/A",
                done: isLogged,
                type: type.toUpperCase()
              };
            });
          }
        }
      }
    } catch (e) {
      console.error("Error loading custom diet plans:", e);
    }

    // Goal = sum of ALL assigned meal calories (0 if none assigned).
    // Consumed = sum of only the checked-off (done) meals.
    const totalAssignedCalories = assignedMealsList.reduce((sum, m) => sum + m.calories, 0);
    const consumedFromMeals = assignedMealsList.filter(m => m.done).reduce((sum, m) => sum + m.calories, 0);
    setCalorieGoal(totalAssignedCalories);
    setCaloriesConsumed(consumedFromMeals);

    setMeals(assignedMealsList);

    const allDone = assignedMealsList.length > 0 && assignedMealsList.every(m => m.done);
    if (isCompletedToday && !allDone) {
      localStorage.removeItem(`bitebloom_meals_completed_${todayStr}_${userObj?.email}`);
      setChecklistFinished(false);
    } else {
      setChecklistFinished(isCompletedToday || allDone);
    }

    // 6. Load user's booked consultations
    try {
      const appts = await getMyAppointments();
      if (Array.isArray(appts)) {
        setAppointments(appts);
      }
    } catch (e) {
      console.error("Error loading appointments:", e);
    }

    // 7. Load registered dieticians list
    try {
      const dList = await getDieticians();
      if (Array.isArray(dList)) {
        const userEmail = userObj?.email?.toLowerCase() || "";
        const assigned = dList.find(d => d.assignedUserIds && d.assignedUserIds.some(email => email.toLowerCase() === userEmail));
        if (assigned) {
          setDieticians([assigned]);
          if (!apptForm.dieticianId) {
            setApptForm(prev => ({ ...prev, dieticianId: assigned.id }));
          }
        } else {
          setDieticians([]);
          setApptForm(prev => ({ ...prev, dieticianId: "" }));
        }
      }
    } catch (e) {
      console.error("Error loading dieticians list:", e);
    }
  };

  useEffect(() => {
    let lastAlertTime = "";
    const checkTime = () => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      
      const timeStr = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      
      if (timeStr !== lastAlertTime) {
        if (timeStr === "09:00") { setMealAlert("Morning Meal (09:00 AM)"); lastAlertTime = timeStr; }
        else if (timeStr === "12:30") { setMealAlert("Afternoon Meal (12:30 PM)"); lastAlertTime = timeStr; }
        else if (timeStr === "17:00") { setMealAlert("Evening Meal (05:00 PM)"); lastAlertTime = timeStr; }
        else if (timeStr === "19:00") { setMealAlert("Night Meal (07:00 PM)"); lastAlertTime = timeStr; }
      }
      
      if (timeStr !== "09:00" && timeStr !== "12:30" && timeStr !== "17:00" && timeStr !== "19:00") {
        setMealAlert(null);
      }
    };

    const interval = setInterval(checkTime, 10000);
    checkTime(); 
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [todayStr]);

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert("Please log in first!");
      return;
    }
    if (!apptForm.dieticianId || !apptForm.date || !apptForm.time) {
      alert("Please fill in all appointment fields!");
      return;
    }
    
    try {
      const selectedDiet = dieticians.find(d => d.id === apptForm.dieticianId);
      const apptDateStr = `${apptForm.date}T${apptForm.time}:00`;
      
      await bookAppointment(
        apptForm.dieticianId,
        apptDateStr,
        apptForm.type,
        `Duration: ${apptForm.duration}. Dietician: ${selectedDiet?.name || ""}`
      );
      
      alert(`Appointment requested successfully!`);
      setApptForm({
        dieticianId: dieticians[0]?.id || "",
        date: "",
        time: "",
        type: "Initial Consultation",
        duration: "30 min"
      });
      loadDashboardData();
    } catch (err) {
      console.error(err);
      alert("Failed to book appointment: " + err.message);
    }
  };

  // Handle Water Intake Log
  const addWater = async (amount) => {
    try {
      setWaterIntake((prev) => Number((prev + amount).toFixed(2)));
      await logWater(amount);
      await loadDashboardData();
    } catch (err) {
      console.error(err);
      alert("Failed to log water: " + err.message);
      loadDashboardData();
    }
  };

  const removeWater = async (amount) => {
    if (waterIntake <= 0) return;
    try {
      const delta = Math.min(amount, waterIntake);
      setWaterIntake((prev) => Number(Math.max(0, prev - delta).toFixed(2)));
      await logWater(-delta);
      await loadDashboardData();
    } catch (err) {
      console.error(err);
      alert("Failed to update water: " + err.message);
      loadDashboardData();
    }
  };

  const resetWater = async () => {
    try {
      setWaterIntake(0);
      const data = await resetTodayWater();
      console.log("Water reset changes saved to DB:", data);
      await loadDashboardData();
    } catch (err) {
      console.error(err);
      alert("Failed to reset water: " + err.message);
      loadDashboardData();
    }
  };

  // Toggle meal checklist
  const toggleMeal = async (meal) => {
    if (meal.done) {
      alert("Meal already logged for today!");
      return;
    }
    try {
      await logCalorie(meal.name, meal.calories, meal.type);

      // Optimistically update local state so calories consumed updates immediately
      const updatedMeals = meals.map(m =>
        m.id === meal.id ? { ...m, done: true } : m
      );
      setMeals(updatedMeals);
      const newConsumed = updatedMeals
        .filter(m => m.done)
        .reduce((sum, m) => sum + m.calories, 0);
      setCaloriesConsumed(newConsumed);

      const currentDone = meals.filter(m => m.done).length;
      if (currentDone + 1 === meals.length) {
        // User just completed the last meal!
        // Mark completion in localStorage — this is used to show the "All Meals Completed"
        // banner and prevent the checklist from re-showing until tomorrow.
        // NOTE: We do NOT call updateDietPlan here because that's a dietician-only endpoint
        // and would return 401, causing an unwanted auto-logout.
        // Completion is tracked via calorie logs (per-food, per-day) so the Nutrition
        // page and the MealPlan page will naturally show all items as consumed today.
        alert("Congratulations! You completed all meals for today! 🎉");
        if (currentUser && currentUser.email) {
          localStorage.setItem(`bitebloom_meals_completed_${todayStr}_${currentUser.email}`, "true");
        }
        setChecklistFinished(true);
      }

      loadDashboardData();
    } catch (err) {
      console.error(err);
      alert("Failed to log meal: " + err.message);
    }
  };

  // Calculate calories consumed percentage (ring fills as meals are checked off)
  const caloriesRemaining = Math.max(0, calorieGoal - caloriesConsumed);
  const caloriePercentage = calorieGoal > 0 ? Math.min(100, Math.round((caloriesConsumed / calorieGoal) * 100)) : 0;

  const calorieChartData = [
    {
      name: "Calories",
      value: caloriePercentage,
      fill: "#ff8c32",
    },
  ];

  // Helper to determine BMI status
  const getBmiStatus = (val) => {
    const num = Number(val);
    if (num < 18.5) return { status: "Underweight", color: "text-blue-400" };
    if (num < 25) return { status: "Healthy", color: "text-green-400" };
    if (num < 30) return { status: "Overweight", color: "text-orange-400" };
    return { status: "Obese", color: "text-red-400" };
  };

  const bmiDetails = getBmiStatus(bmi);

  // Parse weightProgress data for Line Chart display
  const chartWeightData = weightProgress.map(p => {
    // Format date string from YYYY-MM-DD to Short Month DD or just date
    let dayLabel = p.date;
    try {
      const d = new Date(p.date + "T00:00:00");
      dayLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch (e) {
      dayLabel = p.date;
    }
    return {
      day: dayLabel,
      weight: p.weight
    };
  });

  return (
    <DashboardLayout>
      {/* FLOATING MEAL ALERT */}
      {mealAlert && (
        <div className="fixed top-24 right-8 bg-orange-600 border border-orange-400 text-white p-4 rounded-2xl shadow-2xl z-50 flex items-center gap-4 animate-bounce">
          <Clock3 size={24} className="text-white" />
          <div>
            <p className="font-extrabold text-sm uppercase tracking-wider">Meal Reminder</p>
            <p className="text-sm mt-1 font-medium">It's time for your {mealAlert}.</p>
          </div>
          <button onClick={() => setMealAlert(null)} className="ml-4 bg-white/20 p-1.5 rounded-full hover:bg-white/30 transition">
            <X size={16} />
          </button>
        </div>
      )}

      {/* TOP */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 animate-fadeIn">
        <div>
          <h1 className="text-4xl font-bold">
            Good Morning, {userName} 👋
          </h1>
          <p className="text-gray-400 mt-2">
            Here's your real-time synced nutrition overview for today.
          </p>
        </div>
        <div className="flex gap-2">
          <span className="bg-orange-500/20 text-orange-400 px-5 py-2.5 rounded-full border border-orange-500/20 text-sm font-semibold tracking-wide">
            🎯 Target: {calorieGoal} kcal
          </span>
        </div>
      </div>

      {/* FLOATING DEHYDRATION ALERT / BANNER */}
      {waterIntake < 1.5 && (
        <div className="mb-6 p-4 bg-orange-600/20 border border-orange-500/30 rounded-2xl flex items-center gap-3 text-orange-300 animate-pulse">
          <AlertTriangle size={24} className="text-orange-400 flex-shrink-0" />
          <div>
            <p className="font-bold text-sm">Dehydration Alert</p>
            <p className="text-xs text-orange-200/90">You have logged {waterIntake}L water today. Please drink more water to hit the healthy minimum of 1.5L.</p>
          </div>
        </div>
      )}

      {/* CELEBRATION BANNER */}
      {waterIntake >= 2.5 && (
        <div className="mb-6 p-4 bg-green-600/20 border border-green-500/30 rounded-2xl flex items-center gap-3 text-green-300 shadow-lg shadow-green-500/10">
          <Award size={24} className="text-green-400 flex-shrink-0 animate-bounce" />
          <div>
            <p className="font-bold text-sm">Hydration Goal Achieved! 🎉</p>
            <p className="text-xs text-green-200/90">Amazing! You reached {waterIntake}L water today. Excellent health discipline!</p>
          </div>
        </div>
      )}

      {/* STATS PANELS */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
        {/* BMI */}
        <div className="bg-[#2a120d]/80 backdrop-blur-md p-6 rounded-2xl border border-[#5a2c1f] relative overflow-hidden transition-all duration-300 hover:border-orange-500/40">
          <div className="absolute top-5 right-5 bg-green-500/20 p-2 rounded-lg">
            <Activity className="text-green-400" size={20} />
          </div>
          <p className="text-gray-400 mb-2">BMI</p>
          <h2 className="text-4xl font-bold">{bmi}</h2>
          <p className={`${bmiDetails.color} font-semibold mt-2`}>{bmiDetails.status}</p>
        </div>

        {/* Calories Today */}
        <div className="bg-[#2a120d]/80 backdrop-blur-md p-6 rounded-2xl border border-[#5a2c1f] relative overflow-hidden transition-all duration-300 hover:border-orange-500/40">
          <div className="absolute top-5 right-5 bg-orange-500/20 p-2 rounded-lg">
            <Flame className="text-orange-400" size={20} />
          </div>
          <p className="text-gray-400 mb-2">Calories Consumed</p>
          <h2 className="text-4xl font-bold">{caloriesConsumed.toLocaleString()}</h2>
          <p className="text-orange-400 mt-2">of {calorieGoal} goal ({caloriePercentage}% consumed)</p>
        </div>

        {/* Water */}
        <div className="bg-[#2a120d]/80 backdrop-blur-md p-6 rounded-2xl border border-[#5a2c1f] relative overflow-hidden transition-all duration-300 hover:border-orange-500/40">
          <div className="absolute top-5 right-5 bg-blue-500/20 p-2 rounded-lg">
            <Droplets className="text-blue-400" size={20} />
          </div>
          <p className="text-gray-400 mb-2">Water Intake</p>
          <h2 className="text-4xl font-bold">{waterIntake}L</h2>
          <p className="text-blue-400 mt-2">of 2.5L target</p>
        </div>

        {/* Weight */}
        <div className="bg-[#2a120d]/80 backdrop-blur-md p-6 rounded-2xl border border-[#5a2c1f] relative overflow-hidden transition-all duration-300 hover:border-orange-500/40">
          <div className="absolute top-5 right-5 bg-purple-500/20 p-2 rounded-lg">
            <TrendingDown className="text-purple-400" size={20} />
          </div>
          <p className="text-gray-400 mb-2">Weight Loss</p>
          <h2 className="text-4xl font-bold">{weightLossThisMonth} kg</h2>
          <p className="text-purple-400 mt-2">since logging</p>
        </div>
      </div>

      {/* CHART SECTION */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
        {/* WEIGHT PROGRESS CHART */}
        <div className="xl:col-span-2 bg-[#2a120d]/80 backdrop-blur-md p-6 rounded-2xl border border-[#5a2c1f]">
          <h2 className="text-2xl font-bold mb-6">Weight Progress</h2>
          <div className="h-[300px]">
            {chartWeightData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartWeightData}>
                  <XAxis dataKey="day" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" domain={['dataMin - 2', 'dataMax + 2']} />
                  <Tooltip contentStyle={{ backgroundColor: "#3a1d15", border: "1px solid #5a2c1f", color: "white" }} />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke="#ff8c32"
                    strokeWidth={3}
                    dot={{ r: 6, fill: "#ff8c32" }}
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-gray-500">
                No weight logs yet. Save your health profile to begin.
              </div>
            )}
          </div>
        </div>

        {/* CALORIE PROGRESS RADIAL BAR */}
        <div className="bg-[#2a120d]/80 backdrop-blur-md p-6 rounded-2xl border border-[#5a2c1f] flex flex-col items-center justify-center">
          <h2 className="text-2xl font-bold mb-8">Calorie Progress</h2>
          <div className="h-[220px] w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                innerRadius="70%"
                outerRadius="100%"
                data={calorieChartData}
                startAngle={90}
                endAngle={-270}
              >
                <RadialBar
                  minAngle={15}
                  background={{ fill: "#3a1d15" }}
                  clockWise
                  dataKey="value"
                />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-extrabold text-white">{caloriePercentage}%</span>
              <span className="text-xs text-gray-400 font-semibold tracking-widest mt-1">CONSUMED</span>
            </div>
          </div>
          <div className="text-center mt-4">
            <p className="text-2xl font-bold text-orange-400">
              {caloriesConsumed.toLocaleString()} / {calorieGoal.toLocaleString()}
            </p>
            <p className="text-gray-400">kcal consumed today</p>
          </div>
        </div>
      </div>

      {/* INTERACTIVE WATER CARD TRACKER */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
        <div className={`bg-[#2a120d]/80 backdrop-blur-md p-6 rounded-2xl border border-[#5a2c1f] flex flex-col justify-between ${
          isMealPlanSubscribed ? "xl:col-span-1" : "xl:col-span-3"
        }`}>
          <div>
            <h2 className="text-2xl font-bold mb-2">Water Hydrator</h2>
            <p className="text-gray-400 text-xs mb-6">Log your water and track hydration goals dynamically.</p>

            <div className="flex items-end gap-3 mb-6">
              <div className="text-5xl font-black text-blue-400">{waterIntake}L</div>
              <div className="text-gray-400 text-sm mb-1">/ 2.5L target</div>
            </div>

            {/* Simple visual indicator block */}
            <div className="w-full bg-[#3a1d15] h-3 rounded-full overflow-hidden mb-6">
              <div
                className="bg-blue-500 h-full transition-all duration-500"
                style={{ width: `${Math.min((waterIntake / 2.5) * 100, 100)}%` }}
              ></div>
            </div>
          </div>

          <div className="space-y-3">
            {/* 250ml Row */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => removeWater(0.25)}
                disabled={waterIntake <= 0}
                className="w-10 h-10 flex-shrink-0 bg-blue-500/10 hover:bg-blue-500/25 disabled:opacity-30 disabled:cursor-not-allowed text-blue-400 border border-blue-500/30 rounded-xl flex items-center justify-center font-bold text-lg transition active:scale-95"
                title="Remove 250ml"
              >
                −
              </button>
              <div className="flex-1 bg-[#1a0c0a] border border-blue-500/20 rounded-xl py-2.5 px-4 flex items-center justify-center gap-2">
                <Droplets size={14} className="text-blue-400" />
                <span className="text-blue-300 font-bold text-sm tracking-wide">250 ml</span>
              </div>
              <button
                onClick={() => addWater(0.25)}
                className="w-10 h-10 flex-shrink-0 bg-blue-500/20 hover:bg-blue-500/35 text-blue-300 border border-blue-500/40 rounded-xl flex items-center justify-center font-bold text-lg transition active:scale-95"
                title="Add 250ml"
              >
                +
              </button>
            </div>

            {/* 500ml Row */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => removeWater(0.50)}
                disabled={waterIntake <= 0}
                className="w-10 h-10 flex-shrink-0 bg-cyan-500/10 hover:bg-cyan-500/25 disabled:opacity-30 disabled:cursor-not-allowed text-cyan-400 border border-cyan-500/30 rounded-xl flex items-center justify-center font-bold text-lg transition active:scale-95"
                title="Remove 500ml"
              >
                −
              </button>
              <div className="flex-1 bg-[#1a0c0a] border border-cyan-500/20 rounded-xl py-2.5 px-4 flex items-center justify-center gap-2">
                <Droplets size={14} className="text-cyan-400" />
                <span className="text-cyan-300 font-bold text-sm tracking-wide">500 ml</span>
              </div>
              <button
                onClick={() => addWater(0.50)}
                className="w-10 h-10 flex-shrink-0 bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-300 border border-cyan-500/40 rounded-xl flex items-center justify-center font-bold text-lg transition active:scale-95"
                title="Add 500ml"
              >
                +
              </button>
            </div>

            {/* Reset Button */}
            <button
              onClick={resetWater}
              className="w-full flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 active:scale-95 text-red-400 border border-red-500/30 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition"
            >
              <RefreshCw size={13} /> Reset Water Log
            </button>
          </div>
        </div>

        {/* MEALS CHECKLIST & SUMMARY */}
        {isMealPlanSubscribed && (
          <div className="xl:col-span-2 bg-[#2a120d]/80 backdrop-blur-md p-6 rounded-2xl border border-[#5a2c1f]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold">Today's Meal Checklist ({new Date().toLocaleDateString("en-US", { weekday: 'long' })})</h2>
                <p className="text-gray-400 text-xs mt-1">Check off the meals you have consumed to track daily calories.</p>
              </div>
              <span className="text-xs text-orange-400 bg-orange-500/10 border border-orange-500/20 px-3 py-1 rounded-full font-bold">
                {meals.filter(m => m.done).length} of {meals.length} Complete
              </span>
            </div>

            {checklistFinished ? (
              <div className="flex flex-col items-center justify-center p-8 bg-green-500/10 border border-green-500/30 rounded-2xl text-center">
                <span className="text-4xl mb-3">🎉</span>
                <h3 className="font-bold text-green-400 text-lg">All Meals Completed!</h3>
                <p className="text-green-200/80 text-xs mt-2 max-w-sm mx-auto leading-relaxed">
                  Great job sticking to your meal plan today! Your nutrition targets have been reset.
                </p>
              </div>
            ) : meals.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {meals.map((meal) => {
                    const isUnlocked = isMealTimeUnlocked(meal.label);
                    const unlockTimeStr = getMealUnlockTimeStr(meal.label);
                    return (
                      <div
                        key={meal.id}
                        onClick={() => {
                          if (!isUnlocked) {
                            alert(`This meal checklist unlocks after ${unlockTimeStr}.`);
                            return;
                          }
                          toggleMeal(meal);
                        }}
                        className={`p-4 rounded-xl border transition select-none relative ${
                          meal.done
                            ? "bg-green-500/10 border-green-500/30 text-gray-400 cursor-not-allowed"
                            : !isUnlocked
                              ? "bg-gray-950/40 border-gray-800 text-gray-500 cursor-not-allowed opacity-60"
                              : "bg-[#3a1d15]/20 border-[#5a2c1f] hover:border-[#7a3c2f] text-gray-300 cursor-pointer"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <span className={`text-xs font-bold uppercase tracking-wider ${meal.done ? "text-green-500/70" : "text-gray-400"}`}>
                              {meal.label}
                            </span>
                            <h3 className={`font-semibold mt-1 text-sm ${meal.done && "line-through opacity-70"}`}>{meal.name}</h3>
                          </div>
                          {meal.done ? (
                            <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                              <Check className="w-3 h-3 text-white" />
                            </div>
                          ) : !isUnlocked ? (
                            <div className="text-gray-400 flex items-center gap-1 bg-black/40 px-2.5 py-1 rounded-xl border border-gray-850 text-[10px] font-bold uppercase tracking-wider">
                              <Lock size={10} className="text-gray-500" />
                              Locked
                            </div>
                          ) : (
                            <div className="w-5 h-5 border-2 border-[#5a2c1f] rounded-full" />
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-4 text-xs">
                          <div className={`flex items-center gap-1 ${meal.done ? "text-gray-500" : "text-gray-400"}`}>
                            <Clock3 size={13} />
                            {meal.time}
                          </div>
                          <p className={`font-semibold ${meal.done ? "text-gray-500" : "text-orange-400"}`}>{meal.calories} kcal</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-8 bg-[#3a1d15]/10 border border-[#5a2c1f]/40 rounded-2xl text-center">
                <span className="text-4xl mb-3">🍃</span>
                <h3 className="font-bold text-white text-base">No Assigned Meals</h3>
                <p className="text-gray-400 text-xs mt-1 max-w-sm mx-auto leading-relaxed">
                  You do not have a custom meal plan active today. Contact your clinical dietician to assign a meal plan.
                </p>
                <button
                  onClick={() => navigate("/chat")}
                  className="mt-4 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border border-orange-500/30 text-xs px-4 py-2 rounded-xl font-bold transition active:scale-95"
                >
                  Go to Chat
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MEAL REMINDERS */}
      <div className="bg-[#2a120d]/80 backdrop-blur-md p-6 rounded-2xl border border-[#5a2c1f] mb-8">
        <div className="flex items-center mb-6">
          <Clock3 className="text-orange-400 mr-3" size={24} />
          <h2 className="text-2xl font-bold">Daily Meal Reminders</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="p-4 bg-[#3a1d15]/50 border border-[#5a2c1f] rounded-xl flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Morning</p>
              <p className="text-lg font-bold text-white mt-1">09:00 AM</p>
            </div>
            <div className="w-10 h-10 bg-orange-500/20 rounded-full flex items-center justify-center">
              <Flame className="text-orange-400" size={18} />
            </div>
          </div>
          <div className="p-4 bg-[#3a1d15]/50 border border-[#5a2c1f] rounded-xl flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Afternoon</p>
              <p className="text-lg font-bold text-white mt-1">12:30 PM</p>
            </div>
            <div className="w-10 h-10 bg-orange-500/20 rounded-full flex items-center justify-center">
              <Flame className="text-orange-400" size={18} />
            </div>
          </div>
          <div className="p-4 bg-[#3a1d15]/50 border border-[#5a2c1f] rounded-xl flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Evening</p>
              <p className="text-lg font-bold text-white mt-1">05:00 PM</p>
            </div>
            <div className="w-10 h-10 bg-orange-500/20 rounded-full flex items-center justify-center">
              <Flame className="text-orange-400" size={18} />
            </div>
          </div>
          <div className="p-4 bg-[#3a1d15]/50 border border-[#5a2c1f] rounded-xl flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Night</p>
              <p className="text-lg font-bold text-white mt-1">07:00 PM</p>
            </div>
            <div className="w-10 h-10 bg-orange-500/20 rounded-full flex items-center justify-center">
              <Flame className="text-orange-400" size={18} />
            </div>
          </div>
        </div>
      </div>

      {/* APPOINTMENTS SECTION */}
    </DashboardLayout>
  );
}

export default UserDashboard;