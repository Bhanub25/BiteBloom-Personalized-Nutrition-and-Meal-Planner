import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";

import {
  Sun,
  Sunset,
  Moon,
  Apple,
  Flame,
  Droplets,
  Search,
} from "lucide-react";
import { getMyDietPlans, getTodayWater, getFoodItems, getTodayCalorieSummary } from "../services/api";
import { getFoodImage } from "../utils/foodImages";

const dayNames = [
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" },
  { value: 7, label: "Sunday", short: "Sun" }
];

function MealPlan() {
  const [selectedDay, setSelectedDay] = useState(() => {
    const day = new Date().getDay();
    return day === 0 ? 7 : day;
  });
  const [weeklyMeals, setWeeklyMeals] = useState({});
  const [meals, setMeals] = useState([]);
  const [hasCustomMealPlan, setHasCustomMealPlan] = useState(false);
  const [dailyTotal, setDailyTotal] = useState(0);
  const [totalProtein, setTotalProtein] = useState(0);
  const [totalCarbs, setTotalCarbs] = useState(0);
  const [totalFat, setTotalFat] = useState(0);
  const [waterIntake, setWaterIntake] = useState(0);
  const [planTitle, setPlanTitle] = useState("Personalized Meal Plan");
  const [planDescription, setPlanDescription] = useState("Your daily nutrition plan tailored for weight loss.");

  // FOOD DATABASE & TABS STATES
  const [activeTab, setActiveTab] = useState("my-plan");
  const [foodDatabase, setFoodDatabase] = useState({
    "Breakfast": [],
    "Lunch": [],
    "Dinner": [],
    "Snacks": [],
    "Beverages": [],
    "Grains": [],
    "Protein": [],
    "Vegetables": [],
    "Fruits": [],
    "Nuts": [],
    "Dairy Products": []
  });
  const [activeCategory, setActiveCategory] = useState("Breakfast");
  const [foodSearch, setFoodSearch] = useState("");
  const [foodLoading, setFoodLoading] = useState(true);

  useEffect(() => {
    async function loadMealPlanData() {
      try {
        // Fetch Today's Water
        try {
          const wLog = await getTodayWater();
          if (wLog && typeof wLog.amount === "number") {
            setWaterIntake(wLog.amount);
          }
        } catch (e) {
          console.error("Error fetching water in meal plan:", e);
        }

        // Fetch Custom Diet Plans
        try {
          let loggedToday = [];
          try {
            const calSummary = await getTodayCalorieSummary();
            if (calSummary && Array.isArray(calSummary.logs)) {
              loggedToday = calSummary.logs;
            }
          } catch (e) {
            console.error("Error fetching today's calorie summary:", e);
          }

          const plans = await getMyDietPlans();
          if (Array.isArray(plans) && plans.length > 0) {
            const activePlan = plans.find(p => p.status === "ACTIVE") || plans[0];
            
            if (activePlan && Array.isArray(activePlan.meals) && activePlan.meals.length > 0) {
              setHasCustomMealPlan(true);
              if (activePlan.title) {
                setPlanTitle(activePlan.title);
              }
              if (activePlan.description) {
                setPlanDescription(activePlan.description);
              }

              const dayMap = {};
              for (let d = 1; d <= 7; d++) {
                dayMap[d] = {
                  Breakfast: [],
                  Lunch: [],
                  Dinner: [],
                  Snacks: [],
                };
              }

              activePlan.meals.forEach(item => {
                const dayNum = item.day || 1;
                const type = item.mealType || "Breakfast";
                
                // Check if this specific food item is checked off/logged today
                const todayDay = new Date().getDay() === 0 ? 7 : new Date().getDay();
                const isLogged = todayDay === dayNum && loggedToday.some(l => 
                  l.mealType.toUpperCase() === type.toUpperCase() && 
                  (l.foodName || "").toLowerCase() === (item.foodName || "").toLowerCase()
                );
                
                if (isLogged) {
                  return; // Don't add to the displayed list if logged/checked off today!
                }

                const foodObj = {
                  name: item.foodName,
                  tags: ["Dietician Approved", item.portion || "1 portion"],
                  calories: `${item.calories || 0} kcal`,
                  carbs: `${item.carbs || 0}g`,
                  protein: `${item.protein || 0}g`,
                  fat: `${item.fat || 0}g`,
                  image: getFoodImage(item.foodName, type),
                  rawCal: Number(item.calories) || 0,
                  rawCarbs: Number(item.carbs) || 0,
                  rawProtein: Number(item.protein) || 0,
                  rawFat: Number(item.fat) || 0,
                };

                if (dayMap[dayNum]) {
                  if (dayMap[dayNum][type]) {
                    dayMap[dayNum][type].push(foodObj);
                  } else {
                    dayMap[dayNum]["Snacks"].push(foodObj);
                  }
                }
              });

              setWeeklyMeals(dayMap);
            } else {
              setHasCustomMealPlan(false);
            }
          } else {
            setHasCustomMealPlan(false);
          }
        } catch (errPlans) {
          console.error("Error fetching custom plans:", errPlans);
          setHasCustomMealPlan(false);
        }

        // Fetch Food Database from Admin Panel API
        try {
          setFoodLoading(true);
          const foods = await getFoodItems();
          const grouped = {
            "Breakfast": [],
            "Lunch": [],
            "Dinner": [],
            "Snacks": [],
            "Beverages": [],
            "Grains": [],
            "Protein": [],
            "Vegetables": [],
            "Fruits": [],
            "Nuts": [],
            "Dairy Products": []
          };
          
          foods.forEach(f => {
            const cat = f.category || "Breakfast";
            const item = {
              id: f.id,
              name: f.name,
              calories: f.calories || 0,
              protein: f.protein || 0,
              carbs: f.carbs || 0,
              fat: f.fat || 0,
              category: cat,
              image: f.imageUrl || getFoodImage(f.name, cat)
            };
            
            if (grouped[cat]) {
              grouped[cat].push(item);
            } else {
              const matchedKey = Object.keys(grouped).find(k => k.toLowerCase() === cat.toLowerCase());
              if (matchedKey) {
                grouped[matchedKey].push(item);
              } else {
                if (!grouped[cat]) {
                  grouped[cat] = [];
                }
                grouped[cat].push(item);
              }
            }
          });
          
          setFoodDatabase(grouped);
          
          const firstCategory = Object.keys(grouped).find(k => 
            !["breakfast", "lunch", "dinner", "snacks"].includes(k.toLowerCase()) && 
            grouped[k].length > 0
          ) || "Protein";
          setActiveCategory(firstCategory);
        } catch (e) {
          console.error("Error fetching food items in user meal plan:", e);
        } finally {
          setFoodLoading(false);
        }

      } catch (e) {
        console.error("General error loading meal plan data:", e);
      }
    }
    loadMealPlanData();
  }, []);

  useEffect(() => {
    if (!weeklyMeals[selectedDay]) return;

    const dayGroup = weeklyMeals[selectedDay];
    const loadedMeals = [
      {
        title: "Breakfast",
        icon: <Sun size={18} className="text-orange-400" />,
        total: `${dayGroup.Breakfast.reduce((acc, f) => acc + f.rawCal, 0)} kcal`,
        color: "orange",
        foods: dayGroup.Breakfast,
      },
      {
        title: "Lunch",
        icon: <Sunset size={18} className="text-yellow-400" />,
        total: `${dayGroup.Lunch.reduce((acc, f) => acc + f.rawCal, 0)} kcal`,
        color: "yellow",
        foods: dayGroup.Lunch,
      },
      {
        title: "Dinner",
        icon: <Moon size={18} className="text-purple-400" />,
        total: `${dayGroup.Dinner.reduce((acc, f) => acc + f.rawCal, 0)} kcal`,
        color: "purple",
        foods: dayGroup.Dinner,
      },
      {
        title: "Snacks",
        icon: <Apple size={18} className="text-green-400" />,
        total: `${dayGroup.Snacks.reduce((acc, f) => acc + f.rawCal, 0)} kcal`,
        color: "green",
        foods: dayGroup.Snacks,
      },
    ];

    let cTotal = 0, pTotal = 0, carbTotal = 0, fTotal = 0;
    loadedMeals.forEach(sec => {
      sec.foods.forEach(f => {
        cTotal += f.rawCal;
        pTotal += f.rawProtein;
        carbTotal += f.rawCarbs;
        fTotal += f.rawFat;
      });
    });

    setMeals(loadedMeals);
    setDailyTotal(cTotal);
    setTotalProtein(pTotal);
    setTotalCarbs(carbTotal);
    setTotalFat(fTotal);
  }, [selectedDay, weeklyMeals]);

  const getFilteredFoods = () => {
    const query = foodSearch.trim().toLowerCase();
    if (!query) {
      return foodDatabase[activeCategory] || [];
    }
    let allMatches = [];
    Object.keys(foodDatabase).forEach(cat => {
      const matches = (foodDatabase[cat] || []).filter(f => 
        (f.name || "").toLowerCase().includes(query)
      );
      allMatches = [...allMatches, ...matches];
    });
    return allMatches;
  };

  const displayedFoods = getFilteredFoods();

  return (
    <DashboardLayout>
      {/* TABS SELECT SWITCHER */}
      <div className="flex border-b border-[#5a2c1f] mb-8 gap-6">
        <button
          onClick={() => setActiveTab("my-plan")}
          className={`pb-4 px-2 text-sm font-semibold uppercase tracking-wider transition-all duration-300 relative ${
            activeTab === "my-plan"
              ? "text-orange-400 font-bold"
              : "text-gray-400 hover:text-gray-200"
          }`}
        >
          My Assigned Meal Plan
          {activeTab === "my-plan" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500 rounded-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("food-db")}
          className={`pb-4 px-2 text-sm font-semibold uppercase tracking-wider transition-all duration-300 relative ${
            activeTab === "food-db"
              ? "text-orange-400 font-bold"
              : "text-gray-400 hover:text-gray-200"
          }`}
        >
          Food Database Directory
          {activeTab === "food-db" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500 rounded-full" />
          )}
        </button>
      </div>

      {activeTab === "my-plan" ? (
        !hasCustomMealPlan ? (
          <div className="min-h-[50vh] flex items-center justify-center p-4">
            <div className="relative w-full max-w-2xl bg-gradient-to-br from-[#2a120d]/80 to-[#120401]/80 backdrop-blur-xl border border-orange-500/20 rounded-[36px] p-8 md:p-12 text-center overflow-hidden shadow-2xl animate-fadeIn">
              <div className="absolute -top-12 -left-12 w-48 h-48 bg-orange-500/10 rounded-full blur-3xl" />
              <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-orange-600/10 rounded-full blur-3xl" />
              
              <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-3xl shadow-xl shadow-orange-500/10 animate-bounce mb-8">
                🍃
              </div>
              
              <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-tight mb-4 tracking-wide">
                Awaiting Custom Meal Plan
              </h1>
              
              <p className="text-gray-300 text-sm md:text-base max-w-md mx-auto leading-relaxed mb-8">
                Your personalized nutrition list and dietician-published meal plan will appear here once your assigned clinical dietician publishes your customized plan.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <span className="inline-flex items-center justify-center bg-[#4a1f15]/50 border border-orange-500/20 text-orange-300 font-semibold px-6 py-3 rounded-2xl text-sm">
                  💬 Dietician Consultation Active
                </span>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
              <div>
                <h1 className="text-4xl font-bold">{planTitle}</h1>
                <p className="text-gray-400 mt-2">
                  {planDescription}
                </p>
              </div>

              <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-2xl px-6 py-4">
                <p className="text-gray-400 text-sm">Daily Total</p>
                <h2 className="text-2xl font-bold text-orange-400">
                  {dailyTotal} kcal
                </h2>
              </div>
            </div>

            {/* WEEKDAY TABS */}
            <div className="flex flex-wrap gap-2.5 mb-8 p-1.5 bg-[#24110d]/50 border border-[#3a1d15] rounded-2xl w-fit">
              {dayNames.map((d) => {
                const isActive = selectedDay === d.value;
                const isToday = d.value === (new Date().getDay() === 0 ? 7 : new Date().getDay());
                return (
                  <button
                    key={d.value}
                    onClick={() => setSelectedDay(d.value)}
                    className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition duration-300 flex items-center gap-1.5 ${
                      isActive
                        ? "bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-md shadow-orange-500/10"
                        : "text-gray-400 hover:text-white hover:bg-[#341912]/50"
                    }`}
                  >
                    {d.label}
                    {isToday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* MEALS */}
            <div className="space-y-8">
              {meals.map((meal, index) => (
                <div
                  key={index}
                  className="bg-[#2a120d] border border-[#5a2c1f] rounded-3xl overflow-hidden"
                >
                  {/* TOP BAR */}
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-6 py-4 border-b border-[#5a2c1f] bg-[#331710]">
                    <div className="flex items-center gap-3">
                      <div className="bg-[#4b2418] p-2 rounded-lg">{meal.icon}</div>
                      <h2 className="text-2xl font-bold text-orange-400">
                        {meal.title}
                      </h2>
                    </div>

                    <p className="text-gray-400 font-medium">Total: {meal.total}</p>
                  </div>

                  {/* FOOD ITEMS */}
                  <div>
                    {meal.foods.map((food, i) => (
                      <div
                        key={i}
                        className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 p-5 border-b border-[#442016] last:border-none hover:bg-[#341912] transition"
                      >
                        {/* LEFT */}
                        <div className="flex items-center gap-5">
                          {/* IMAGE */}
                          <img
                            src={food.image}
                            alt={food.name}
                            className="w-20 h-20 rounded-2xl object-cover border border-[#5a2c1f]"
                          />

                          {/* DETAILS */}
                          <div>
                            <h3 className="text-xl font-semibold">{food.name}</h3>

                            {/* TAGS */}
                            <div className="flex flex-wrap gap-2 mt-2">
                              {food.tags.map((tag, idx) => (
                                <span
                                  key={idx}
                                  className="bg-orange-500/10 text-orange-300 text-xs px-3 py-1 rounded-full border border-orange-500/20"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* RIGHT */}
                        <div className="grid grid-cols-4 gap-6">
                          <NutritionCard title="Carbs" value={food.carbs} />

                          <NutritionCard title="Protein" value={food.protein} />

                          <NutritionCard title="Fat" value={food.fat} />

                          <NutritionCard
                            title="Calories"
                            value={food.calories}
                            orange
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* EXTRA FEATURES */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mt-10">
              {/* TOTAL PROTEIN */}
              <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-3xl p-6">
                <div className="bg-orange-500/20 w-fit p-3 rounded-xl">
                  <Flame className="text-orange-400" />
                </div>

                <h3 className="text-3xl font-bold mt-5">{totalProtein}g</h3>

                <p className="text-gray-400 mt-2">Protein Intake</p>

                <div className="w-full h-3 bg-[#4b2418] rounded-full mt-6 overflow-hidden">
                  <div
                    className="h-full bg-orange-500 rounded-full"
                    style={{ width: `${Math.min(100, (totalProtein / 150) * 100)}%` }}
                  />
                </div>
              </div>

              {/* CARBS */}
              <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-3xl p-6">
                <div className="bg-blue-500/20 w-fit p-3 rounded-xl">
                  <Apple className="text-blue-400" />
                </div>

                <h3 className="text-3xl font-bold mt-5">{totalCarbs}g</h3>

                <p className="text-gray-400 mt-2">Carbohydrates</p>

                <div className="w-full h-3 bg-[#4b2418] rounded-full mt-6 overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${Math.min(100, (totalCarbs / 250) * 100)}%` }}
                  />
                </div>
              </div>

              {/* FAT */}
              <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-3xl p-6">
                <div className="bg-yellow-500/20 w-fit p-3 rounded-xl">
                  <Sun className="text-yellow-400" />
                </div>

                <h3 className="text-3xl font-bold mt-5">{totalFat}g</h3>

                <p className="text-gray-400 mt-2">Healthy Fats</p>

                <div className="w-full h-3 bg-[#4b2418] rounded-full mt-6 overflow-hidden">
                  <div
                    className="h-full bg-yellow-500 rounded-full"
                    style={{ width: `${Math.min(100, (totalFat / 80) * 100)}%` }}
                  />
                </div>
              </div>

              {/* WATER */}
              <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-3xl p-6">
                <div className="bg-blue-500/20 w-fit p-3 rounded-xl">
                  <Droplets className="text-blue-400" />
                </div>

                <h3 className="text-3xl font-bold mt-5">{waterIntake.toFixed(1)}L</h3>

                <p className="text-gray-400 mt-2">Logged Today (Goal: 2.5L)</p>

                <div className="w-full h-3 bg-[#4b2418] rounded-full mt-6 overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (waterIntake / 2.5) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </>
        )
      ) : (
        /* FOOD DATABASE DIRECTORY TAB */
        <div className="space-y-6 animate-fadeIn">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white">Food Database Directory</h2>
              <p className="text-gray-400 text-sm mt-1">
                Browse verified foods and nutrition data managed by administrators.
              </p>
            </div>

            {/* SEARCH INPUT */}
            <div className="relative w-full md:w-[320px]">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search food database..."
                value={foodSearch}
                onChange={(e) => setFoodSearch(e.target.value)}
                className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-2xl py-3 pl-11 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-orange-500 transition-all duration-300"
              />
            </div>
          </div>

          {/* CATEGORY TABS */}
          {!foodSearch.trim() && (
            <div className="flex flex-wrap gap-2 pb-4 border-b border-[#5a2c1f]">
              {Object.keys(foodDatabase)
                .filter(catName => !["breakfast", "lunch", "dinner", "snacks"].includes(catName.toLowerCase()))
                .map((catName) => (
                  <button
                    key={catName}
                    onClick={() => setActiveCategory(catName)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
                      activeCategory === catName
                        ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                        : "bg-[#2a120d] text-gray-300 hover:bg-[#341912] border border-[#5a2c1f]"
                    }`}
                  >
                    {catName} ({foodDatabase[catName]?.length || 0})
                  </button>
                ))
              }
            </div>
          )}

          {/* GRID OF FOODS */}
          {foodLoading ? (
            <div className="text-center py-20 text-gray-500">Loading food database...</div>
          ) : displayedFoods.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedFoods.map((food) => (
                <div
                  key={food.id}
                  className="bg-[#2a120d] border border-[#5a2c1f] rounded-[28px] overflow-hidden hover:border-orange-500/40 transition-all duration-300 group flex flex-col shadow-lg hover:shadow-orange-500/5 animate-fadeIn"
                >
                  <div className="relative h-44 overflow-hidden border-b border-[#5a2c1f]">
                    <img
                      src={food.image}
                      alt={food.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        e.target.src = "https://images.unsplash.com/photo-1505253758473-96b7015fcd40?q=80&w=400";
                      }}
                    />
                    <div className="absolute top-4 left-4 bg-[#120401]/85 backdrop-blur-md text-orange-300 text-xs px-3 py-1.5 rounded-full border border-orange-500/20 font-medium">
                      {food.category}
                    </div>
                  </div>

                  <div className="p-5 flex-grow flex flex-col justify-between">
                    <h3 className="text-base font-bold mb-4 text-white group-hover:text-orange-400 transition-colors duration-300 line-clamp-2">
                      {food.name}
                    </h3>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-[#1c0c09] border border-[#5a2c1f]/40 rounded-2xl p-2.5 text-center">
                        <span className="text-gray-400 text-[10px] block mb-0.5 uppercase tracking-wider font-medium">Calories</span>
                        <span className="text-orange-400 font-bold text-sm">{food.calories} kcal</span>
                      </div>
                      <div className="bg-[#1c0c09] border border-[#5a2c1f]/40 rounded-2xl p-2.5 text-center">
                        <span className="text-gray-400 text-[10px] block mb-0.5 uppercase tracking-wider font-medium">Protein</span>
                        <span className="text-green-400 font-bold text-sm">{food.protein}g</span>
                      </div>
                      <div className="bg-[#1c0c09] border border-[#5a2c1f]/40 rounded-2xl p-2.5 text-center">
                        <span className="text-gray-400 text-[10px] block mb-0.5 uppercase tracking-wider font-medium">Carbs</span>
                        <span className="text-blue-400 font-bold text-sm">{food.carbs}g</span>
                      </div>
                      <div className="bg-[#1c0c09] border border-[#5a2c1f]/40 rounded-2xl p-2.5 text-center">
                        <span className="text-gray-400 text-[10px] block mb-0.5 uppercase tracking-wider font-medium">Fat</span>
                        <span className="text-yellow-400 font-bold text-sm">{food.fat}g</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 text-gray-500 bg-[#2a120d]/40 rounded-3xl border border-[#5a2c1f]/40">
              No matching food database items found.
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}

/* SMALL CARD */
function NutritionCard({ title, value, orange }) {
  return (
    <div className="text-center min-w-[70px]">
      <h4
        className={`text-xl font-bold ${
          orange ? "text-orange-400" : "text-white"
        }`}
      >
        {value}
      </h4>

      <p className="text-gray-500 text-sm mt-1">
        {title}
      </p>
    </div>
  );
}

export default MealPlan;