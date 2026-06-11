/* SMALL FONT VERSION */

import AdminLayout from "./AdminLayout";

import {
  Users,
  Activity,
  TrendingDown,
  Target,
} from "lucide-react";

import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Legend,
} from "recharts";

import { useState, useEffect } from "react";
import { getAdminUsers, getAdminDashboard } from "../services/api";

const parseJavaDateTime = (dt) => {
  if (!dt) return new Date(0);
  if (typeof dt === 'string') return new Date(dt);
  if (Array.isArray(dt)) {
    const [y, m, d, hr = 0, min = 0, sec = 0] = dt;
    return new Date(y, m - 1, d, hr, min, sec);
  }
  return new Date(dt);
};

function Statistics() {
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [activePlansCount, setActivePlansCount] = useState(0);
  const [pctActiveGoals, setPctActiveGoals] = useState(0);
  const [avgWeightLoss, setAvgWeightLoss] = useState("0.0");

  const [bmiData, setBmiData] = useState([]);
  const [goalData, setGoalData] = useState([
    { name: "Weight Loss", value: 0, color: "#fb923c" },
    { name: "Muscle Gain", value: 0, color: "#4ade80" },
    { name: "Maintenance", value: 0, color: "#60a5fa" },
  ]);
  const [weightMetrics, setWeightMetrics] = useState([]);

  useEffect(() => {
    const loadStatistics = async () => {
      try {
        const users = await getAdminUsers();
        const dashboard = await getAdminDashboard();

        setTotalUsersCount(users.length);
        setActivePlansCount(dashboard.totalDietPlans || 0);

        // 1. Calculate percentage of users with active goals
        const goalsCount = users.filter(u => u.activeGoal && u.activeGoal.trim() !== "").length;
        const pctGoals = users.length > 0 ? Math.round((goalsCount / users.length) * 100) : 0;
        setPctActiveGoals(pctGoals);

        // 2. Calculate average weight loss
        let lossSum = 0;
        let lossCount = 0;
        users.forEach(u => {
          const sw = parseFloat(u.startingWeight);
          const cw = parseFloat(u.weight);
          if (!isNaN(sw) && !isNaN(cw) && sw > 0 && cw > 0) {
            lossSum += (sw - cw);
            lossCount++;
          }
        });
        const avgLossVal = lossCount > 0 ? (lossSum / lossCount).toFixed(1) : "0.0";
        setAvgWeightLoss(avgLossVal);

        // 3. BMI Area Chart Data (Running Average)
        const now = new Date();
        const months = [];
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        for (let i = 5; i >= 0; i--) {
          const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
          months.push({
            key: `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`,
            month: `${monthNames[m.getMonth()]} ${String(m.getFullYear()).substring(2)}`,
            users: [],
            bmi: 25.0,
          });
        }

        users.forEach(u => {
          const dt = parseJavaDateTime(u.createdAt);
          const bmiVal = parseFloat(u.bmi);
          if (dt && dt.getTime() > 0 && !isNaN(bmiVal) && bmiVal > 0) {
            months.forEach(m => {
              const [mYear, mMonth] = m.key.split("-").map(Number);
              if (dt <= new Date(mYear, mMonth, 0)) {
                m.users.push(bmiVal);
              }
            });
          }
        });

        months.forEach(m => {
          if (m.users.length > 0) {
            const sum = m.users.reduce((a, b) => a + b, 0);
            m.bmi = parseFloat((sum / m.users.length).toFixed(1));
          } else {
            const allBmis = users.map(u => parseFloat(u.bmi)).filter(b => !isNaN(b) && b > 0);
            if (allBmis.length > 0) {
              const avg = allBmis.reduce((a, b) => a + b, 0) / allBmis.length;
              m.bmi = parseFloat(avg.toFixed(1));
            }
          }
        });
        setBmiData(months);

        // 4. Goal Distribution Pie Chart Data
        let weightLoss = 0;
        let muscleGain = 0;
        let maintenance = 0;
        users.forEach(u => {
          const goal = (u.activeGoal || "").toLowerCase();
          if (goal.includes("loss") || goal.includes("weight")) {
            weightLoss++;
          } else if (goal.includes("gain") || goal.includes("muscle")) {
            muscleGain++;
          } else {
            maintenance++;
          }
        });
        const total = weightLoss + muscleGain + maintenance;
        if (total > 0) {
          setGoalData([
            { name: "Weight Loss", value: Math.round((weightLoss / total) * 100), color: "#fb923c" },
            { name: "Muscle Gain", value: Math.round((muscleGain / total) * 100), color: "#4ade80" },
            { name: "Maintenance", value: Math.round((maintenance / total) * 100), color: "#60a5fa" },
          ]);
        }

        // 5. Weight Metrics Bar Chart Data (grouped by Goal Type)
        const categories = [
          { name: "Weight Loss", keys: ["loss", "weight"] },
          { name: "Muscle Gain", keys: ["gain", "muscle"] },
          { name: "Maintenance", keys: ["maintenance"] }
        ];

        const metrics = categories.map(cat => {
          const catUsers = users.filter(u => {
            const goal = (u.activeGoal || "").toLowerCase();
            if (cat.name === "Maintenance") {
              return goal.includes("maintenance") || (!goal.includes("loss") && !goal.includes("weight") && !goal.includes("gain") && !goal.includes("muscle"));
            }
            return cat.keys.some(k => goal.includes(k));
          });

          let sumStarting = 0, countStarting = 0;
          let sumCurrent = 0, countCurrent = 0;
          let sumTarget = 0, countTarget = 0;

          catUsers.forEach(u => {
            const sw = parseFloat(u.startingWeight);
            if (!isNaN(sw) && sw > 0) {
              sumStarting += sw;
              countStarting++;
            }
            const cw = parseFloat(u.weight);
            if (!isNaN(cw) && cw > 0) {
              sumCurrent += cw;
              countCurrent++;
            }
            const tw = parseFloat(u.targetWeight);
            if (!isNaN(tw) && tw > 0) {
              sumTarget += tw;
              countTarget++;
            }
          });

          return {
            name: cat.name,
            "Starting Weight": countStarting > 0 ? parseFloat((sumStarting / countStarting).toFixed(1)) : 0,
            "Current Weight": countCurrent > 0 ? parseFloat((sumCurrent / countCurrent).toFixed(1)) : 0,
            "Target Weight": countTarget > 0 ? parseFloat((sumTarget / countTarget).toFixed(1)) : 0
          };
        });
        setWeightMetrics(metrics);

      } catch (err) {
        console.error("Error fetching admin statistics:", err);
      }
    };

    loadStatistics();
  }, []);

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#140705] text-white px-5 py-4">
        
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-wide">
            Platform Statistics
          </h1>

          <p className="text-gray-400 mt-1 text-xs">
            Analyze user health trends and nutrition performance.
          </p>
        </div>

        {/* Top Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
          
          {/* Total Users */}
          <div className="bg-[#22100d] border border-[#3d1e18] rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between">
              
              <div>
                <h2 className="text-3xl font-bold text-blue-400">
                  {totalUsersCount}
                </h2>

                <p className="text-gray-400 mt-1 text-xs">
                  Total Users
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-400" />
              </div>
            </div>
          </div>

          {/* Active Plans */}
          <div className="bg-[#22100d] border border-[#3d1e18] rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between">
              
              <div>
                <h2 className="text-3xl font-bold text-green-400">
                  {activePlansCount}
                </h2>

                <p className="text-gray-400 mt-1 text-xs">
                  Active Diet Plans
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-green-500/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-green-400" />
              </div>
            </div>
          </div>

          {/* Adherence */}
          <div className="bg-[#22100d] border border-[#3d1e18] rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between">
              
              <div>
                <h2 className="text-3xl font-bold text-orange-400">
                  {pctActiveGoals}%
                </h2>

                <p className="text-gray-400 mt-1 text-xs">
                  Users with Active Goals
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-orange-500/10 flex items-center justify-center">
                <Target className="w-5 h-5 text-orange-400" />
              </div>
            </div>
          </div>

          {/* BMI Reduction */}
          <div className="bg-[#22100d] border border-[#3d1e18] rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between">
              
              <div>
                <h2 className="text-3xl font-bold text-purple-400">
                  {avgWeightLoss} kg
                </h2>

                <p className="text-gray-400 mt-1 text-xs">
                  Avg. Weight Loss
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-purple-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
          
          {/* BMI Chart */}
          <div className="bg-[#22100d] border border-[#3d1e18] rounded-2xl p-4 shadow-xl">
            
            <h2 className="text-sm font-semibold mb-4">
              Monthly Health Trend (Avg BMI)
            </h2>

            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={bmiData}>
                <defs>
                  <linearGradient id="bmiFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="#60a5fa"
                      stopOpacity={0.4}
                    />
                    <stop
                      offset="95%"
                      stopColor="#60a5fa"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#3d1e18"
                />

                <XAxis
                  dataKey="month"
                  stroke="#9ca3af"
                  tick={{ fontSize: 10 }}
                />

                <YAxis
                  stroke="#9ca3af"
                  tick={{ fontSize: 10 }}
                />

                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f0d09",
                    border: "1px solid #3d1e18",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="bmi"
                  stroke="#60a5fa"
                  strokeWidth={2}
                  fill="url(#bmiFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Goal Distribution */}
          <div className="bg-[#22100d] border border-[#3d1e18] rounded-2xl p-4 shadow-xl">
            
            <h2 className="text-sm font-semibold mb-4">
              Goal Distribution
            </h2>

            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={goalData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  dataKey="value"
                >
                  {goalData.map((entry, index) => (
                    <Cell
                      key={index}
                      fill={entry.color}
                    />
                  ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f0d09",
                    border: "1px solid #3d1e18",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Labels */}
            <div className="flex flex-wrap justify-center gap-4 mt-2">
              {goalData.map((goal, index) => (
                <div
                  key={index}
                  className="flex items-center gap-1"
                >
                  <div
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: goal.color }}
                  />

                  <span className="text-[11px] text-gray-300">
                    {goal.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Chart */}
        <div className="bg-[#22100d] border border-[#3d1e18] rounded-2xl p-4 shadow-xl">
          
          <h2 className="text-sm font-semibold mb-4">
            Average User Weight Metrics by Goal (kg)
          </h2>

          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={weightMetrics} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#3d1e18"
                vertical={false}
              />

              <XAxis
                dataKey="name"
                stroke="#9ca3af"
                tick={{ fill: '#9ca3af', fontSize: 11 }}
              />

              <YAxis
                stroke="#9ca3af"
                tick={{ fill: '#9ca3af', fontSize: 11 }}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#1f0d09",
                  border: "1px solid #3d1e18",
                  borderRadius: "10px",
                  fontSize: "12px",
                  color: "white"
                }}
              />

              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 11 }} />

              <Bar
                dataKey="Starting Weight"
                name="Starting Weight"
                fill="#94a3b8"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="Current Weight"
                name="Current Weight"
                fill="#60a5fa"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="Target Weight"
                name="Target Weight"
                fill="#fb923c"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </AdminLayout>
  );
}

export default Statistics;