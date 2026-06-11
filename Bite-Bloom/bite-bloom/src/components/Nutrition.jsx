import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import {
  Flame,
  X,
} from "lucide-react";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  getProfile,
  getTodayCalorieSummary,
  getWeightHistory,
  logCalorie,
  getMyDietPlans,
  getCalorieHistory,
} from "../services/api";

function Nutrition() {
  const [profile, setProfile] = useState(null);
  const [calorieSummary, setCalorieSummary] = useState({ consumedCalories: 0, logs: [] });
  const [weightHistory, setWeightHistory] = useState([]);
  const [targetCalories, setTargetCalories] = useState(0);
  const [targetMacros, setTargetMacros] = useState({ protein: 0, carbs: 0, fat: 0 });
  const [loading, setLoading] = useState(true);
  const [todayMeals, setTodayMeals] = useState([]);
  const [weeklyLogs, setWeeklyLogs] = useState([]);

  const loadNutritionData = async () => {
    try {
      setLoading(true);
      const prof = await getProfile();
      setProfile(prof);

      const summary = await getTodayCalorieSummary();
      setCalorieSummary(summary);

      const weight = await getWeightHistory();
      setWeightHistory(weight);

      // Fetch weekly calorie history
      try {
        const history = await getCalorieHistory();
        const getStartOfWeek = (d) => {
          const date = new Date(d);
          const day = date.getDay();
          const diff = date.getDate() - day + (day === 0 ? -6 : 1);
          const start = new Date(date.setDate(diff));
          start.setHours(0, 0, 0, 0);
          return start;
        };
        const startOfWeek = getStartOfWeek(new Date());
        const filteredWeekly = Array.isArray(history) ? history.filter(log => {
          const logDate = new Date(log.date + "T00:00:00");
          return logDate >= startOfWeek;
        }) : [];
        setWeeklyLogs(filteredWeekly);
      } catch (err) {
        console.error("Error fetching calorie history:", err);
      }

      // Target calories and macros = sum of today's assigned meals only (filtered by day of week)
      let goal = 0;
      let goalProtein = 0;
      let goalCarbs = 0;
      let goalFat = 0;
      let mealsToday = [];
      try {
        const plans = await getMyDietPlans();
        if (Array.isArray(plans) && plans.length > 0) {
          const activePlan = plans.find(p => p.status === "ACTIVE") || plans[0];
          if (activePlan && Array.isArray(activePlan.meals) && activePlan.meals.length > 0) {
            const currentDay = new Date().getDay() === 0 ? 7 : new Date().getDay();
            mealsToday = activePlan.meals.filter(m => (m.day || 1) === currentDay);
            goal = mealsToday.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
            goalProtein = Math.round(mealsToday.reduce((sum, m) => sum + (Number(m.protein) || 0), 0));
            goalCarbs = Math.round(mealsToday.reduce((sum, m) => sum + (Number(m.carbs) || 0), 0));
            goalFat = Math.round(mealsToday.reduce((sum, m) => sum + (Number(m.fat) || 0), 0));
          }
        }
      } catch (err) {
        console.error("Error fetching diet plan for calorie goal:", err);
      }

      setTodayMeals(mealsToday);
      setTargetCalories(goal);
      setTargetMacros({ protein: goalProtein, carbs: goalCarbs, fat: goalFat });
    } catch (e) {
      console.error("Error loading nutrition details", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNutritionData();
  }, []);


  // Target values
  const targetProtein = targetMacros.protein > 0 ? targetMacros.protein : 120;
  const targetCarbs = targetMacros.carbs > 0 ? targetMacros.carbs : 250;
  const targetFat = targetMacros.fat > 0 ? targetMacros.fat : 65;
  const targetFiber = 30;

  // Consumed values calculated EXACTLY like dashboard calorie data (matching today's checklist)
  let consumedCalories = 0;
  let consumedProtein = 0;
  let consumedCarbs = 0;
  let consumedFat = 0;

  if (todayMeals.length > 0) {
    todayMeals.forEach(item => {
      const type = item.mealType || "Breakfast";
      const isLogged = calorieSummary && Array.isArray(calorieSummary.logs) && calorieSummary.logs.some(
        l => {
          const typeMatch = l.mealType && l.mealType.toUpperCase().trim() === type.toUpperCase().trim();
          const nameMatch = l.foodName && item.foodName && l.foodName.toLowerCase().trim() === item.foodName.toLowerCase().trim();
          return typeMatch && nameMatch;
        }
      );
      if (isLogged) {
        consumedCalories += (Number(item.calories) || 0);
        consumedProtein += (Number(item.protein) || 0);
        consumedCarbs += (Number(item.carbs) || 0);
        consumedFat += (Number(item.fat) || 0);
      }
    });
  } else {
    // Fallback if no meals are assigned today
    consumedCalories = calorieSummary.consumedCalories || 0;
    const ratio = targetCalories > 0 ? Math.min(consumedCalories / targetCalories, 1) : 0;
    consumedProtein = Math.round(targetProtein * ratio);
    consumedCarbs = Math.round(targetCarbs * ratio);
    consumedFat = Math.round(targetFat * ratio);
  }

  const estimatedFiber = targetCalories > 0 ? Math.round(targetFiber * (consumedCalories / targetCalories)) : 0;

  const caloriePercentage = targetCalories > 0 ? Math.min(Math.round((consumedCalories / targetCalories) * 100), 100) : 0;
  const proteinPercentage = targetProtein > 0 ? Math.min(Math.round((consumedProtein / targetProtein) * 100), 100) : 0;
  const carbsPercentage = targetCarbs > 0 ? Math.min(Math.round((consumedCarbs / targetCarbs) * 100), 100) : 0;
  const fatPercentage = targetFat > 0 ? Math.min(Math.round((consumedFat / targetFat) * 100), 100) : 0;
  const fiberPercentage = Math.min(Math.round((estimatedFiber / targetFiber) * 100), 100);

  const estimatedProtein = consumedProtein;
  const estimatedCarbs = consumedCarbs;
  const estimatedFat = consumedFat;

  // Weight history mapping
  const chartWeightData = weightHistory.map((p) => {
    let dayLabel = p.date;
    try {
      const d = new Date(p.date + "T00:00:00");
      dayLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch (e) {
      dayLabel = p.date;
    }
    return {
      day: dayLabel,
      weight: p.weight,
    };
  });

  const weightProgress = profile && profile.startingWeight > 0
    ? (profile.startingWeight - profile.weight).toFixed(1)
    : weightHistory.length > 1
      ? (weightHistory[0].weight - weightHistory[weightHistory.length - 1].weight).toFixed(1)
      : 0;

  return (
    <DashboardLayout>
      <div className="min-h-screen text-white animate-fadeIn">
        {/* TOP SECTION */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          {/* TODAY'S NUTRIENTS */}
          <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-3xl p-6">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold">Today's Nutrients</h2>
            </div>

            {/* CALORIES */}
            <NutritionBar
              title="Calories"
              current={consumedCalories}
              total={`${targetCalories}kcal`}
              width={`${caloriePercentage}%`}
              color="bg-orange-500"
              text="text-orange-400"
            />

            {/* PROTEIN */}
            <NutritionBar
              title="Protein (Est.)"
              current={estimatedProtein}
              total={`${targetProtein}g`}
              width={`${proteinPercentage}%`}
              color="bg-green-400"
              text="text-green-400"
            />

            {/* CARBS */}
            <NutritionBar
              title="Carbohydrates (Est.)"
              current={estimatedCarbs}
              total={`${targetCarbs}g`}
              width={`${carbsPercentage}%`}
              color="bg-blue-400"
              text="text-blue-400"
            />

            {/* FAT */}
            <NutritionBar
              title="Fat (Est.)"
              current={estimatedFat}
              total={`${targetFat}g`}
              width={`${fatPercentage}%`}
              color="bg-yellow-400"
              text="text-yellow-400"
            />

            {/* FIBER */}
            <NutritionBar
              title="Fiber (Est.)"
              current={estimatedFiber}
              total={`${targetFiber}g`}
              width={`${fiberPercentage}%`}
              color="bg-purple-400"
              text="text-purple-400"
            />
          </div>

          {/* WEIGHT TRACKING / PROGRESS CHART */}
          <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-3xl p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold">Weight Progress Chart</h2>
              {weightProgress > 0 && (
                <div className="bg-green-500/20 px-5 py-3 rounded-2xl flex items-center gap-2 border border-green-500/20">
                  <Flame className="text-green-400" size={18} />
                  <span className="text-green-400 font-bold">-{weightProgress} kg Progress</span>
                </div>
              )}
            </div>

            {/* CHART */}
            <div className="h-[280px]">
              {chartWeightData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartWeightData}>
                    <XAxis dataKey="day" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" domain={["dataMin - 2", "dataMax + 2"]} />
                    <Tooltip contentStyle={{ backgroundColor: "#3a1d15", border: "1px solid #5a2c1f", color: "white" }} />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="#4ade80"
                      strokeWidth={3}
                      dot={{ r: 5, fill: "#4ade80" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-gray-500">
                  No weight tracking logs yet. Update your health profile measurements to log your weight!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* WEEKLY FOOD LOG */}
        <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-3xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#5a2c1f]">
            <h2 className="text-2xl font-bold">Weekly Food Log</h2>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="text-left text-gray-400 border-b border-[#5a2c1f]">
                  <th className="px-6 py-4">Food Item</th>
                  <th className="px-6 py-4">Meal Category</th>
                  <th className="px-6 py-4">Calories</th>
                  <th className="px-6 py-4">Date Logged</th>
                </tr>
              </thead>
              <tbody>
                {weeklyLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-[#442016] hover:bg-[#341912] transition"
                  >
                    <td className="px-6 py-5 font-semibold text-white">{log.foodName}</td>
                    <td className="px-6 py-5 uppercase font-bold text-xs text-orange-400 tracking-wider">
                      {log.mealType}
                    </td>
                    <td className="px-6 py-5 text-orange-400 font-extrabold">{log.calories} kcal</td>
                    <td className="px-6 py-5 text-gray-400 text-xs">
                      {new Date(log.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </td>
                  </tr>
                ))}
                {weeklyLogs.length === 0 && (
                  <tr>
                    <td colSpan="4" className="text-center py-10 text-gray-500">
                      No meals logged this week yet. Check off meals from your dashboard to log them!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ADD FOOD MODAL REMOVED AS REQUESTED */}
    </DashboardLayout>
  );
}

/* PROGRESS BAR */
function NutritionBar({
  title,
  current,
  total,
  width,
  color,
  text,
}) {
  return (
    <div className="mb-7">
      <div className="flex items-center justify-between mb-3">
        <p className="font-medium">{title}</p>
        <p className={`${text} font-extrabold`}>
          {current} / {total}
        </p>
      </div>
      <div className="w-full h-3 bg-[#4b2418] rounded-full overflow-hidden">
        <div
          className={`${color} h-full rounded-full transition-all duration-500`}
          style={{ width }}
        />
      </div>
    </div>
  );
}

export default Nutrition;