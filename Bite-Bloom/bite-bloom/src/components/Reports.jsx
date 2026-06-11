import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import { jsPDF } from "jspdf";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import {
  Download,
  FileText,
  TrendingDown,
  Activity,
  Scale,
  Lock,
} from "lucide-react";

import {
  getProfile,
  getWeightHistory,
  getCalorieHistory,
  getTodayCalorieSummary,
  getActiveGoal,
  getMyDietPlans,
  getBackendSubscription,
} from "../services/api";

function Reports() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [calorieLogs, setCalorieLogs] = useState([]);
  const [weightLogs, setWeightLogs] = useState([]);
  const [activeGoal, setActiveGoal] = useState(null);
  const [dietPlans, setDietPlans] = useState([]);
  const [isProUser, setIsProUser] = useState(false);
  const [loading, setLoading] = useState(true);
  // Assigned plan target (for bar chart target line)
  const [assignedMealTarget, setAssignedMealTarget] = useState(0);
  const [assignedMacros, setAssignedMacros] = useState({ protein: 0, carbs: 0, fat: 0 });
  // Today's actual consumed calories (for pie chart)
  const [todayConsumedCalories, setTodayConsumedCalories] = useState(0);

  const [selectedDay, setSelectedDay] = useState("All");
  const [selectedMonth, setSelectedMonth] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");

  const days = Array.from({ length: 31 }, (_, i) =>
    (i + 1).toString()
  );

  const months = [
    "Jan","Feb","Mar","Apr","May","Jun",
    "Jul","Aug","Sep","Oct","Nov","Dec"
  ];

  const years = ["2025", "2026", "2027"];

  useEffect(() => {
    // 1. Get user details from session
    const userStr = localStorage.getItem("bitebloom_user");
    let currentUserObj = null;
    if (userStr) {
      try {
        currentUserObj = JSON.parse(userStr);
        setUser(currentUserObj);
      } catch (e) {
        console.error(e);
      }
    }

    async function loadData() {
      try {
        setLoading(true);
        // 2. Fetch Profile Info
        const profileData = await getProfile();
        setProfile(profileData);

        // 3. Fetch Weight History
        const wHistory = await getWeightHistory();
        if (Array.isArray(wHistory)) {
          // Sort by date ascending to ensure proper delta calculation
          const sortedHistory = [...wHistory].sort((a, b) => new Date(a.date) - new Date(b.date));
          setWeightLogs(sortedHistory);
        }

        // 4. Fetch Calorie Logs
        const rawCalories = await getCalorieHistory();
        if (Array.isArray(rawCalories)) {
          // Group by date (day-wise) for the bar chart
          const grouped = {};
          rawCalories.forEach(log => {
            const dateStr = log.date;
            if (!grouped[dateStr]) {
              grouped[dateStr] = 0;
            }
            grouped[dateStr] += log.calories;
          });

          // target will be patched after diet plans load; store 0 for now
          const parsedCalories = Object.keys(grouped).map(dateStr => ({
            date: dateStr,
            intake: grouped[dateStr],
            target: 0   // will be replaced below once assignedMealTarget is known
          })).sort((a, b) => new Date(a.date) - new Date(b.date));

          setCalorieLogs(parsedCalories);
        }

        // 5. Fetch Active Goal
        try {
          const actGoal = await getActiveGoal();
          setActiveGoal(actGoal);
        } catch (err) {
          console.error("Error fetching active goal:", err);
        }

        // 6. Fetch Diet Plans & compute assigned macros/target
        let mealTarget = 0;
        let macros = { protein: 0, carbs: 0, fat: 0 };
        try {
          const plans = await getMyDietPlans();
          if (Array.isArray(plans)) {
            setDietPlans(plans);
            const activePlan = plans.find(p => p.status === "ACTIVE") || plans[0];
            if (activePlan && Array.isArray(activePlan.meals)) {
              activePlan.meals.forEach(m => {
                mealTarget += Number(m.calories) || 0;
                macros.protein += Number(m.protein) || 0;
                macros.carbs += Number(m.carbs) || 0;
                macros.fat += Number(m.fat) || 0;
              });
            }
          }
        } catch (err) {
          console.error("Error fetching diet plans:", err);
        }
        setAssignedMealTarget(mealTarget);
        setAssignedMacros(macros);

        // 7. Fetch today's consumed calories for pie chart
        try {
          const todaySummary = await getTodayCalorieSummary();
          setTodayConsumedCalories(todaySummary?.consumedCalories || 0);
        } catch (err) {
          console.error("Error fetching today calorie summary:", err);
        }

        // Check if user is Premium
        let isPro = false;
        const uParsed = currentUserObj || (userStr ? JSON.parse(userStr) : null);
        if (uParsed && uParsed.email) {
          try {
            const sub = await getBackendSubscription(uParsed.email);
            if (sub && sub.active && sub.subscriptionData) {
              const data = JSON.parse(sub.subscriptionData);
              if (data && data.planId === "premium") {
                isPro = true;
              }
            }
          } catch (e) {
            console.warn("Failed to check backend subscription, falling back to local storage:", e);
          }

          if (!isPro) {
            const subStr = localStorage.getItem(`bitebloom_subscription_${uParsed.email}`);
            if (subStr) {
              try {
                const sub = JSON.parse(subStr);
                if (sub && sub.active && sub.planId === "premium") {
                  isPro = true;
                }
              } catch (err) {
                console.error(err);
              }
            }
          }
        }
        setIsProUser(isPro);
      } catch (e) {
        console.error("Error loading reports data:", e);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const filterDateMatch = (dateStr) => {
    if (!dateStr) return false;

    const [year, monthStr, dayStr] = dateStr.split("-");

    const day = parseInt(dayStr, 10).toString();
    const month = parseInt(monthStr, 10);

    const monthName = months[month - 1];

    const matchDay =
      selectedDay === "All" || day === selectedDay;

    const matchMonth =
      selectedMonth === "All" ||
      monthName === selectedMonth;

    const matchYear =
      selectedYear === "All" || year === selectedYear;

    return matchDay && matchMonth && matchYear;
  };

  // Patch calorie logs target once assignedMealTarget is set
  const patchedCalorieLogs = calorieLogs.map(log => ({
    ...log,
    target: assignedMealTarget
  }));

  const filteredCalorieLogs = patchedCalorieLogs.filter((log) =>
    filterDateMatch(log.date)
  );

  const filteredWeightLogs = weightLogs.filter((log) =>
    filterDateMatch(log.date)
  );

  const avgCal =
    filteredCalorieLogs.length > 0
      ? Math.round(
          filteredCalorieLogs.reduce(
            (sum, log) => sum + log.intake,
            0
          ) / filteredCalorieLogs.length
        )
      : 0;

  const calculatedWeightLost = (() => {
    if (profile && profile.startingWeight > 0 && profile.weight > 0) {
      const delta = (profile.startingWeight - profile.weight).toFixed(1);
      return Number(delta) > 0 ? delta : "0.0";
    }
    if (filteredWeightLogs.length > 1) {
      const delta = (filteredWeightLogs[0].weight - filteredWeightLogs[filteredWeightLogs.length - 1].weight).toFixed(1);
      return Number(delta) > 0 ? delta : "0.0";
    }
    return "0.0";
  })();

  const weightLost = calculatedWeightLost;

  const metTargetCount = filteredCalorieLogs.filter(
    (log) => log.intake <= log.target
  ).length;

  const adherenceRate =
    filteredCalorieLogs.length > 0
      ? Math.round(
          (metTargetCount /
            filteredCalorieLogs.length) *
            100
        )
      : 100;

  const getBmiStatus = (val) => {
    const num = Number(val);
    if (num < 18.5) return { status: "Underweight", color: "text-blue-400" };
    if (num < 25) return { status: "Healthy", color: "text-green-400" };
    if (num < 30) return { status: "Overweight", color: "text-orange-400" };
    return { status: "Obese", color: "text-red-400" };
  };

  const calculatedBmiChange = (() => {
    if (profile && profile.startingWeight > 0 && profile.weight > 0 && profile.height > 0) {
      const hM = profile.height / 100;
      const startBmi = profile.startingWeight / (hM * hM);
      const currBmi = profile.weight / (hM * hM);
      const diff = (currBmi - startBmi).toFixed(1);
      return Number(diff) < 0 ? diff : `+${diff}`;
    }
    if (filteredWeightLogs.length > 1) {
      const diff = (filteredWeightLogs[filteredWeightLogs.length - 1].bmi - filteredWeightLogs[0].bmi).toFixed(1);
      return Number(diff) < 0 ? diff : `+${diff}`;
    }
    return "0.0";
  })();

  const bmiChange = calculatedBmiChange;

  // Day-wise bar chart: one bar per day, X-axis = date label
  const getChartData = () => {
    return filteredCalorieLogs.map((log) => {
      let dayLabel = log.date;
      try {
        const d = new Date(log.date + "T00:00:00");
        dayLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      } catch (e) {
        dayLabel = log.date;
      }
      return {
        day: dayLabel,
        intake: log.intake,
        target: log.target,
      };
    });
  };

  const chartData = getChartData();

  // Macro pie chart: use today's consumed calories with same formula as Nutrition page
  const getMacroData = () => {
    const cal = todayConsumedCalories;
    // Same estimation formula as Nutrition.jsx
    const protein = Math.round(cal * 0.08);
    const carbs   = Math.round(cal * 0.12);
    const fat     = Math.round(cal * 0.03);
    const fiber   = Math.round(cal * 0.015);
    const total   = protein + carbs + fat + fiber;

    if (total === 0) {
      return [
        { name: "Carbohydrates", value: 0, grams: 0, pct: 0, color: "#60A5FA" },
        { name: "Protein",       value: 0, grams: 0, pct: 0, color: "#4ADE80" },
        { name: "Fats",          value: 0, grams: 0, pct: 0, color: "#FB923C" },
        { name: "Fiber",         value: 0, grams: 0, pct: 0, color: "#C084FC" },
      ];
    }
    const pct = (v) => Math.round((v / total) * 100);
    return [
      { name: "Carbohydrates", value: carbs,   grams: carbs,   pct: pct(carbs),   color: "#60A5FA" },
      { name: "Protein",       value: protein, grams: protein, pct: pct(protein), color: "#4ADE80" },
      { name: "Fats",          value: fat,     grams: fat,     pct: pct(fat),     color: "#FB923C" },
      { name: "Fiber",         value: fiber,   grams: fiber,   pct: pct(fiber),   color: "#C084FC" },
    ];
  };

  const macroData = getMacroData();

  // Custom label rendered inside/near pie slices
  const renderPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, pct }) => {
    if (pct === 0) return null;
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
      <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central"
        fontSize={11} fontWeight="bold">
        {pct}%
      </text>
    );
  };

  /* =========================
     CUSTOMIZED DYNAMIC PDF DOWNLOADS
  ========================= */

  const downloadMonthlyDietReport = () => {
    const doc = new jsPDF();

    // Dark Background Page
    doc.setFillColor(18, 4, 1);
    doc.rect(0, 0, 210, 297, "F");

    // Title
    doc.setTextColor(255, 140, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("MONTHLY DIET & NUTRITION REPORT", 20, 25);

    // Decorative divider line
    doc.setDrawColor(90, 44, 31);
    doc.setLineWidth(0.5);
    doc.line(20, 32, 190, 32);

    // User metadata section
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Patient Name: ${user?.name || "N/A"}`, 20, 42);
    doc.text(`Email Address: ${user?.email || "N/A"}`, 20, 49);
    doc.text(`Report Period: ${selectedMonth} ${selectedYear}`, 120, 42);
    doc.text(`Target Calorie Goal: ${profile?.targetCalories || 2000} kcal`, 120, 49);

    // Stats Cards inside PDF
    // Card 1: Avg Daily Cal
    doc.setFillColor(42, 18, 13);
    doc.roundedRect(20, 60, 80, 22, 3, 3, "F");
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(9);
    doc.text("AVG DAILY CALORIES", 25, 67);
    doc.setTextColor(255, 140, 50);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`${avgCal} kcal`, 25, 75);

    // Card 2: Adherence Rate
    doc.setFillColor(42, 18, 13);
    doc.roundedRect(110, 60, 80, 22, 3, 3, "F");
    doc.setTextColor(200, 200, 200);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("CALORIE ADHERENCE RATE", 115, 67);
    doc.setTextColor(255, 140, 50);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`${adherenceRate}%`, 115, 75);

    // Macro distributions info
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Macro-Nutrient Target Distribution:", 20, 95);
    
    let macroX = 20;
    macroData.forEach(macro => {
      doc.setTextColor(200, 200, 200);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`${macro.name}: `, macroX, 104);
      doc.setTextColor(255, 140, 50);
      doc.setFont("helvetica", "bold");
      doc.text(`${macro.value}%`, macroX + 26, 104);
      macroX += 50;
    });

    // Calorie Intake Log Table
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Daily Intake Logs:", 20, 120);

    // Header Table Row
    doc.setFillColor(58, 29, 21);
    doc.rect(20, 126, 170, 10, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Date", 25, 132);
    doc.text("Daily Intake", 75, 132);
    doc.text("Target Budget", 125, 132);
    doc.text("Status", 165, 132);

    let y = 144;
    filteredCalorieLogs.forEach((log) => {
      // Alternating row background for visual contrast
      doc.setFillColor(31, 13, 9);
      doc.rect(20, y - 6, 170, 10, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text(log.date, 25, y);
      doc.text(`${log.intake} kcal`, 75, y);
      doc.text(`${log.target} kcal`, 125, y);

      const withinBudget = log.intake <= log.target;
      if (withinBudget) {
        doc.setTextColor(74, 222, 128); // Green
        doc.text("On Track", 165, y);
      } else {
        doc.setTextColor(248, 113, 113); // Red
        doc.text("Exceeded", 165, y);
      }

      y += 12;

      // Page break check
      if (y > 275) {
        doc.addPage();
        doc.setFillColor(18, 4, 1);
        doc.rect(0, 0, 210, 297, "F");
        
        // Re-draw header row on new page
        doc.setFillColor(58, 29, 21);
        doc.rect(20, 20, 170, 10, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.text("Date", 25, 26);
        doc.text("Daily Intake", 75, 26);
        doc.text("Target Budget", 125, 26);
        doc.text("Status", 165, 26);
        
        y = 38;
      }
    });

    doc.save(`BiteBloom_Diet_Report_${selectedMonth}_${selectedYear}.pdf`);
  };

  const downloadProgressReport = () => {
    const doc = new jsPDF();

    // Dark Background Page
    doc.setFillColor(18, 4, 1);
    doc.rect(0, 0, 210, 297, "F");

    // Title
    doc.setTextColor(255, 140, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("FITNESS PROGRESS & BMI ANALYSIS", 20, 25);

    // Decorative divider line
    doc.setDrawColor(90, 44, 31);
    doc.setLineWidth(0.5);
    doc.line(20, 32, 190, 32);

    // User metadata section
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Patient Name: ${user?.name || "N/A"}`, 20, 42);
    doc.text(`Email Address: ${user?.email || "N/A"}`, 20, 49);
    doc.text(`Height: ${profile?.height || 0} cm`, 120, 42);
    doc.text(`Starting Weight: ${profile?.startingWeight || 0} kg`, 120, 49);

    // Stats Cards inside PDF
    // Card 1: Weight Lost
    doc.setFillColor(42, 18, 13);
    doc.roundedRect(20, 60, 80, 22, 3, 3, "F");
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(9);
    doc.text("WEIGHT CHANGE DELTA", 25, 67);
    doc.setTextColor(255, 140, 50);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`${calculatedWeightLost} kg`, 25, 75);

    // Card 2: BMI Change
    doc.setFillColor(42, 18, 13);
    doc.roundedRect(110, 60, 80, 22, 3, 3, "F");
    doc.setTextColor(200, 200, 200);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("BMI INDEX DELTA", 115, 67);
    doc.setTextColor(255, 140, 50);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`${calculatedBmiChange}`, 115, 75);

    // Weight Progress Table
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Weight Tracking History Logs:", 20, 95);

    // Header Table Row
    doc.setFillColor(58, 29, 21);
    doc.rect(20, 101, 170, 10, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Date", 25, 107);
    doc.text("Logged Weight", 70, 107);
    doc.text("Body Mass Index (BMI)", 115, 107);
    doc.text("Health Classification", 160, 107);

    let y = 119;
    filteredWeightLogs.forEach((log) => {
      // Alternating row background for visual contrast
      doc.setFillColor(31, 13, 9);
      doc.rect(20, y - 6, 170, 10, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text(log.date, 25, y);
      doc.text(`${log.weight} kg`, 70, y);
      doc.text(`${log.bmi}`, 115, y);

      const info = getBmiStatus(log.bmi);
      doc.setTextColor(info.status === "Healthy" ? 74 : 251, info.status === "Healthy" ? 222 : 140, info.status === "Healthy" ? 128 : 60);
      doc.text(info.status, 160, y);

      y += 12;

      // Page break check
      if (y > 275) {
        doc.addPage();
        doc.setFillColor(18, 4, 1);
        doc.rect(0, 0, 210, 297, "F");
        
        // Re-draw header row on new page
        doc.setFillColor(58, 29, 21);
        doc.rect(20, 20, 170, 10, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.text("Date", 25, 26);
        doc.text("Logged Weight", 70, 26);
        doc.text("Body Mass Index (BMI)", 115, 26);
        doc.text("Health Classification", 160, 26);
        
        y = 38;
      }
    });

    doc.save(`BiteBloom_Progress_Report_${selectedMonth}_${selectedYear}.pdf`);
  };

  const downloadMealPlanReport = () => {
    const doc = new jsPDF();

    // Dark Background Page
    doc.setFillColor(18, 4, 1);
    doc.rect(0, 0, 210, 297, "F");

    // Title
    doc.setTextColor(255, 140, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("PERSONALIZED MEAL PLAN DETAILS", 20, 25);

    // Decorative divider line
    doc.setDrawColor(90, 44, 31);
    doc.setLineWidth(0.5);
    doc.line(20, 32, 190, 32);

    // User metadata section
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Patient Name: ${user?.name || "N/A"}`, 20, 42);
    doc.text(`Email Address: ${user?.email || "N/A"}`, 20, 49);
    
    let goalName = "Balanced Nutrition";
    const goalStr = activeGoal?.goalType || "BALANCED_NUTRITION";
    if (goalStr === "WEIGHT_LOSS") goalName = "Weight Loss";
    else if (goalStr === "MUSCLE_GAIN") goalName = "Muscle Gain";
    else if (goalStr === "KETO_DIET") goalName = "Keto Diet";
    else if (goalStr === "VEGAN_PLAN") goalName = "Vegan Plan";
    else if (goalStr === "DIABETIC_CARE") goalName = "Diabetic Care";
    else if (goalStr === "BALANCED_NUTRITION") goalName = "Balanced Nutrition";

    doc.text(`Activated Goal: ${goalName}`, 120, 42);
    doc.text(`Calorie Budget: ${profile?.targetCalories || 2000} kcal`, 120, 49);

    // Guidelines for the plan
    doc.setTextColor(255, 140, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Dietary Guidelines & Focus Areas:", 20, 65);

    doc.setTextColor(240, 240, 240);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    
    let guidelines = [];
    if (goalStr === "WEIGHT_LOSS") {
      guidelines = [
        "Calorie deficit plan (approx. 500 kcal deficit)",
        "High-fiber & complex carbohydrates to maintain satiety",
        "Lean protein focus to preserve lean muscle mass",
        "Hydration tracking target: 2.5L+ daily"
      ];
    } else if (goalStr === "MUSCLE_GAIN") {
      guidelines = [
        "Caloric surplus plan (approx. 300-500 kcal surplus)",
        "High protein intake (1.6g - 2.2g per kg of bodyweight)",
        "Pre and post-workout nutritional timing",
        "Essential healthy fats for hormone regulation"
      ];
    } else if (goalStr === "KETO_DIET") {
      guidelines = [
        "Ultra-low carbohydrates (< 5% of daily calories)",
        "Premium healthy fats (avocado, olive oil, nuts, seeds)",
        "Moderate protein distribution to protect muscle",
        "Enhanced ketosis support & electrolyte guidelines"
      ];
    } else if (goalStr === "VEGAN_PLAN") {
      guidelines = [
        "100% plant-based ingredients (zero animal products)",
        "High micronutrient density and antioxidant levels",
        "Sustainable plant-based proteins (lentils, tofu, tempeh)",
        "Improved digestive and cardiovascular health support"
      ];
    } else if (goalStr === "DIABETIC_CARE") {
      guidelines = [
        "Low glycemic index (GI) food selections",
        "Blood sugar stabilization & glucose control",
        "High soluble fiber to slow glucose absorption",
        "Strictly controlled simple sugars and refined carbs"
      ];
    } else {
      guidelines = [
        "Balanced macro ratios (approx. 40% carbs, 30% protein, 30% fat)",
        "Complete essential vitamins profile",
        "Flexible and sustainable lifestyle guidelines",
        "Whole-food focused nutrition with minimal processing"
      ];
    }

    let guideY = 72;
    guidelines.forEach((g) => {
      doc.text(`- ${g}`, 22, guideY);
      guideY += 7;
    });

    // Meal Plan Section
    doc.setTextColor(255, 140, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Daily Meal Schedule:", 20, 115);

    // Header Table Row
    doc.setFillColor(58, 29, 21);
    doc.rect(20, 121, 170, 10, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Meal Category", 25, 127);
    doc.text("Recommended Foods / Meal Details", 65, 127);
    doc.text("Time", 145, 127);
    doc.text("Calories", 170, 127);

    // Let's resolve custom assigned meals
    let finalMeals = [];
    const activePlan = dietPlans.find(p => p.status === "ACTIVE") || dietPlans[0];
    if (activePlan && Array.isArray(activePlan.meals) && activePlan.meals.length > 0) {
      finalMeals = activePlan.meals.map(item => ({
        category: item.mealType || "Breakfast",
        name: item.foodName,
        time: item.time || "N/A",
        calories: `${item.calories} kcal`
      }));
    } else {
      // Goal specific meal layout template
      if (goalStr === "WEIGHT_LOSS") {
        finalMeals = [
          { category: "Breakfast", name: "Egg White Omelette with spinach & whole wheat toast", time: "7:30 AM", calories: "250 kcal" },
          { category: "Lunch", name: "Grilled Chicken Breast with broccoli & quinoa", time: "12:30 PM", calories: "350 kcal" },
          { category: "Snacks", name: "Apple slices with a handful of raw almonds", time: "4:00 PM", calories: "180 kcal" },
          { category: "Dinner", name: "Baked Salmon Fillet with mixed leafy green salad", time: "7:30 PM", calories: "320 kcal" }
        ];
      } else if (goalStr === "MUSCLE_GAIN") {
        finalMeals = [
          { category: "Breakfast", name: "Protein Oats with banana & scoop of whey protein", time: "7:30 AM", calories: "450 kcal" },
          { category: "Lunch", name: "Lean Turkey breast with brown rice and avocado slices", time: "12:30 PM", calories: "600 kcal" },
          { category: "Snacks", name: "Peanut Butter banana Greek yogurt shake", time: "4:00 PM", calories: "350 kcal" },
          { category: "Dinner", name: "Ribeye steak or Grilled Tofu with sweet potato fries & asparagus", time: "7:30 PM", calories: "500 kcal" }
        ];
      } else if (goalStr === "KETO_DIET") {
        finalMeals = [
          { category: "Breakfast", name: "Bacon and organic scrambled eggs cooked in grass-fed butter", time: "7:30 AM", calories: "400 kcal" },
          { category: "Lunch", name: "Avocado salad with cold pressed olive oil and grilled prawns", time: "12:30 PM", calories: "450 kcal" },
          { category: "Snacks", name: "Macadamia nuts & celery sticks with whipped cream cheese", time: "4:00 PM", calories: "250 kcal" },
          { category: "Dinner", name: "Pork chops with melted garlic herb butter and grilled broccoli", time: "7:30 PM", calories: "550 kcal" }
        ];
      } else if (goalStr === "VEGAN_PLAN") {
        finalMeals = [
          { category: "Breakfast", name: "Organic Tofu Scramble with spinach & whole wheat toast", time: "7:30 AM", calories: "280 kcal" },
          { category: "Lunch", name: "Chickpea quinoa bowl with tahini lemon dressing", time: "12:30 PM", calories: "400 kcal" },
          { category: "Snacks", name: "Fresh mixed organic berries with pumpkin seeds", time: "4:00 PM", calories: "150 kcal" },
          { category: "Dinner", name: "Green Lentil curry with steamed brown rice and broccoli", time: "7:30 PM", calories: "450 kcal" }
        ];
      } else if (goalStr === "DIABETIC_CARE") {
        finalMeals = [
          { category: "Breakfast", name: "Unsweetened Oatmeal topped with chia seeds & cinnamon", time: "7:30 AM", calories: "220 kcal" },
          { category: "Lunch", name: "Grilled organic Tofu salad with kale & boiled chick legumes", time: "12:30 PM", calories: "300 kcal" },
          { category: "Snacks", name: "Greek unsweetened yogurt or hummus with cucumber sticks", time: "4:00 PM", calories: "140 kcal" },
          { category: "Dinner", name: "Baked fresh cod with steamed brussels sprouts & cauliflower rice", time: "7:30 PM", calories: "280 kcal" }
        ];
      } else {
        finalMeals = [
          { category: "Breakfast", name: "Two whole eggs on rye toast with half a fresh avocado", time: "7:30 AM", calories: "320 kcal" },
          { category: "Lunch", name: "Chicken breast salad with olive oil and side of brown rice", time: "12:30 PM", calories: "450 kcal" },
          { category: "Snacks", name: "Baby carrots and organic low-fat string cheese", time: "4:00 PM", calories: "160 kcal" },
          { category: "Dinner", name: "Lean beef sirloin stir fry with bell peppers and jasmine rice", time: "7:30 PM", calories: "480 kcal" }
        ];
      }
    }

    let mealY = 138;
    finalMeals.forEach((meal) => {
      // Alternating row background for visual contrast
      doc.setFillColor(31, 13, 9);
      doc.rect(20, mealY - 6, 170, 10, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(meal.category, 25, mealY);
      
      // Make food name look neat
      doc.text(meal.name.length > 45 ? `${meal.name.substring(0, 42)}...` : meal.name, 65, mealY);
      
      doc.text(meal.time, 145, mealY);
      
      doc.setTextColor(255, 140, 50);
      doc.setFont("helvetica", "bold");
      doc.text(meal.calories, 170, mealY);
      
      mealY += 12;
    });

    doc.save(`BiteBloom_Meal_Plan_${goalName.replace(" ", "_")}.pdf`);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[70vh] text-orange-400">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
          <span className="ml-3 mt-4 font-semibold text-lg">Loading reports and analytics...</span>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-[#120401] text-white p-4 sm:p-6 lg:p-8">

        {/* Header */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6 mb-8 border-b border-[#3a1d15] pb-6">

          <div>
            <h1 className="text-3xl sm:text-4xl font-bold">
              Reports & Analytics
            </h1>

            <p className="text-gray-400 mt-1">
              Your diet progress summary
            </p>
          </div>

          <button
            onClick={downloadMonthlyDietReport}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 transition px-5 py-3 rounded-xl font-semibold"
          >
            <Download size={18} />
            Download Report
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

          <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-300 text-sm">
                Avg Daily Calories
              </h3>
              <Activity className="text-orange-400" />
            </div>

            <h2 className="text-3xl font-bold">
              {avgCal} kcal
            </h2>
          </div>

          <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-300 text-sm">
                Weight Delta
              </h3>
              <Scale className="text-orange-400" />
            </div>

            <h2 className="text-3xl font-bold">
              {weightLost} kg
            </h2>
          </div>

          <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-300 text-sm">
                Adherence
              </h3>
              <TrendingDown className="text-orange-400" />
            </div>

            <h2 className="text-3xl font-bold">
              {adherenceRate}%
            </h2>
          </div>

          <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-300 text-sm">
                BMI Change
              </h3>
              <Activity className="text-orange-400" />
            </div>

            <h2 className="text-3xl font-bold">
              {bmiChange}
            </h2>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">

          <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-2xl p-6">

            <h2 className="text-xl font-bold mb-6">
              Calorie Intake Summary
            </h2>

            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <XAxis
                    dataKey="day"
                    stroke="#9ca3af"
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis stroke="#9ca3af" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#3a1d15", border: "1px solid #5a2c1f", color: "white", borderRadius: 8 }}
                    formatter={(value, name) => [`${value} kcal`, name === "intake" ? "Consumed" : "Target"]}
                  />
                  <Bar dataKey="intake" fill="#f97316" name="Consumed" radius={[4,4,0,0]} />
                  <Bar dataKey="target" fill="#4b2a20" name="Target"  radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-2">Macronutrient Breakdown</h2>
            {todayConsumedCalories === 0 ? (
              <p className="text-gray-500 text-sm mt-2 mb-4">No meals logged today. Macros will appear as you check off meals.</p>
            ) : (
              <p className="text-gray-400 text-xs mb-4">Based on today's consumed calories ({todayConsumedCalories} kcal) — matches Today's Nutrients</p>
            )}
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={macroData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={95}
                    labelLine={false}
                    label={renderPieLabel}
                  >
                    {macroData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#3a1d15", border: "1px solid #5a2c1f", color: "white", borderRadius: 8 }}
                    formatter={(value, name) => [`${Math.round(value)}g (${macroData.find(m=>m.name===name)?.pct ?? 0}%)`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Macro legend with percentages */}
            <div className="flex flex-wrap justify-center gap-4 mt-3">
              {macroData.map((m) => (
                <div key={m.name} className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 rounded-full inline-block flex-shrink-0" style={{ backgroundColor: m.color }} />
                  <span className="text-gray-300">{m.name}</span>
                  <span className="font-bold text-white">{m.grams}g</span>
                  <span className="text-xs px-1.5 py-0.5 rounded-full font-semibold" style={{ backgroundColor: m.color + "33", color: m.color }}>
                    {m.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Export Reports */}
        <div className="bg-[#2a120d] border border-[#5a2c1f] rounded-2xl p-6">
          <h2 className="text-2xl font-bold mb-6">
            Export Reports
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* Monthly Diet Report */}
            <div className="bg-[#3a1a12] border border-[#5a2c1f] rounded-xl p-5 flex items-center justify-between hover:scale-[1.02] transition">
              
              <div className="flex items-center gap-4">
                <FileText className="text-orange-400" size={28} />

                <div>
                  <h3 className="font-semibold text-white">
                    Monthly Diet Report
                  </h3>

                  <p className="text-sm text-gray-400">
                    Full nutrition summary
                  </p>
                </div>
              </div>

              <button
                onClick={downloadMonthlyDietReport}
                className="bg-orange-500 hover:bg-orange-600 p-3 rounded-lg transition"
              >
                <Download size={20} className="text-white" />
              </button>
            </div>

            {/* Progress Report */}
            <div className="bg-[#3a1a12] border border-[#5a2c1f] rounded-xl p-5 flex items-center justify-between hover:scale-[1.02] transition">
              
              <div className="flex items-center gap-4">
                <FileText className="text-orange-400" size={28} />

                <div>
                  <h3 className="font-semibold text-white">
                    Progress Report
                  </h3>

                  <p className="text-sm text-gray-400">
                    Weight & BMI analysis
                  </p>
                </div>
              </div>

              <button
                onClick={downloadProgressReport}
                className="bg-orange-500 hover:bg-orange-600 p-3 rounded-lg transition"
              >
                <Download size={20} className="text-white" />
              </button>
            </div>

            {/* Meal Plan PDF */}
            <div className="bg-[#3a1a12] border border-[#5a2c1f] rounded-xl p-5 flex items-center justify-between hover:scale-[1.02] transition">
              
              <div className="flex items-center gap-4">
                <FileText className="text-orange-400" size={28} />

                <div>
                  <h3 className="font-semibold text-white">
                    Meal Plan PDF
                  </h3>

                  <p className="text-sm text-gray-400">
                    Weekly meal plan printable
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (isProUser) {
                    downloadMealPlanReport();
                  } else {
                    alert("Please upgrade to the Premium Plan to download the meal plan report!");
                  }
                }}
                className={`p-3 rounded-lg transition ${
                  isProUser
                    ? "bg-orange-500 hover:bg-orange-600"
                    : "bg-gray-700 cursor-not-allowed opacity-60"
                }`}
                title={isProUser ? "Download Meal Plan PDF" : "Premium subscription required"}
              >
                {isProUser ? (
                  <Download size={20} className="text-white" />
                ) : (
                  <Lock size={20} className="text-gray-400" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default Reports;