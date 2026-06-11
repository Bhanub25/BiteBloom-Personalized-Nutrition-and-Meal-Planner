import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import {
  Users,
  Activity,
  TrendingUp,
  Boxes,
  MessageSquare,
  Bell,
  X,
} from "lucide-react";

import {
  getAdminDashboard,
  getAdminUsers,
  getAdminDieticians,
  getFoodItems,
  getAdminNotifications,
  createAdminNotification,
  dismissAdminNotification,
} from "../services/api";



const getMonthsSinceStart = (users, dieticians) => {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // Start the chart timeline exactly from May 2026
  const earliestDate = new Date(2026, 4, 1);
  
  const months = [];
  const now = new Date();
  let current = new Date(earliestDate.getFullYear(), earliestDate.getMonth(), 1);
  
  while (current <= now) {
    months.push({
      key: `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`,
      month: `${monthNames[current.getMonth()]} ${String(current.getFullYear()).substring(2)}`,
      users: 0,
      dieticians: 0,
    });
    current.setMonth(current.getMonth() + 1);
  }
  
  return months;
};

const parseJavaDateTime = (dt) => {
  if (!dt) return new Date(0);
  if (Array.isArray(dt)) {
    const [y, m, d, hr = 0, min = 0, sec = 0] = dt;
    return new Date(y, m - 1, d, hr, min, sec);
  }
  if (typeof dt === 'string') {
    let d = new Date(dt);
    if (!isNaN(d.getTime())) return d;
    try {
      const parts = dt.split('T');
      const dateParts = parts[0].split('-');
      const year = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10) - 1;
      const day = parseInt(dateParts[2], 10);
      let hours = 0, minutes = 0, seconds = 0, ms = 0;
      if (parts[1]) {
        const timeSubparts = parts[1].split('.');
        const timeParts = timeSubparts[0].split(':');
        hours = parseInt(timeParts[0], 10) || 0;
        minutes = parseInt(timeParts[1], 10) || 0;
        seconds = parseInt(timeParts[2], 10) || 0;
        if (timeSubparts[1]) {
          ms = parseInt(timeSubparts[1].substring(0, 3), 10) || 0;
        }
      }
      return new Date(year, month, day, hours, minutes, seconds, ms);
    } catch (e) {
      return new Date(0);
    }
  }
  return new Date(dt);
};

const getObjectIdTimestamp = (id) => {
  if (id && id.length === 24) {
    return new Date(parseInt(id.substring(0, 8), 16) * 1000);
  }
  return null;
};

function AdminDashboard() {
  const navigate = useNavigate();

  // Dynamic state for statistics
  const [stats, setStats] = useState([
    {
      title: "Total Users",
      value: "0",
      growth: "+0% this month",
      icon: <Users size={18} />,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      path: "/manage-users",
    },
    {
      title: "Active Plans",
      value: "2",
      growth: "Free Trial & Premium",
      icon: <Activity size={18} />,
      color: "text-green-400",
      bg: "bg-green-500/10",
      path: "/subscriptions",
    },
    {
      title: "Dieticians",
      value: "0",
      growth: "+0 this month",
      icon: <TrendingUp size={18} />,
      color: "text-orange-400",
      bg: "bg-orange-500/10",
      path: "/manage-dieticians",
    },
    {
      title: "Food Items",
      value: "0",
      growth: "+0 this month",
      icon: <Boxes size={18} />,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
      path: "/food-database",
    },
  ]);

  const [userGrowthData, setUserGrowthData] = useState(getMonthsSinceStart());
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const [goalDistribution, setGoalDistribution] = useState([
    { name: "Weight Loss", value: 33, color: "#fb923c" },
    { name: "Muscle Gain", value: 33, color: "#4ade80" },
    { name: "Maintenance", value: 34, color: "#60a5fa" },
  ]);

  const [activities, setActivities] = useState([]);

  useEffect(() => {
    const loadAdminDashboard = async () => {
      try {
        const dash = await getAdminDashboard();
        const users = await getAdminUsers();
        const dieticians = await getAdminDieticians();
        const foods = await getFoodItems();

        const uCount = users.length;
        const dCount = dieticians.length;
        const fCount = foods.length;

        // Collect all users who already have a dietician assigned
        const assignedUserEmails = new Set();
        dieticians.forEach(d => {
          if (d.assignedUserIds && Array.isArray(d.assignedUserIds)) {
            d.assignedUserIds.forEach(email => assignedUserEmails.add(email));
          }
        });

        // Count active subscriptions from localStorage
        let localBasicCount = 0;
        let localPremiumCount = 0;

        // Sync: detect new subscriptions from localStorage and push to backend DB
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith("bitebloom_subscription_")) {
            try {
              const sub = JSON.parse(localStorage.getItem(key));
              const email = key.replace("bitebloom_subscription_", "");
              const userObj = users.find(u => u.email === email);

              if (sub && sub.active) {
                if (sub.planId === "basic") localBasicCount++;
                else if (sub.planId === "premium") localPremiumCount++;

                // If user has no dietician assigned, create a backend notification
                if (userObj && !assignedUserEmails.has(email)) {
                  const planLabel = sub.planId === "basic" ? "Free Trial (1 Rs)" : "Premium";
                  await createAdminNotification({
                    userEmail: email,
                    message: `User ${userObj.username || email} subscribed to the ${planLabel} plan. Action required: Assign a dietician.`,
                    planId: sub.planId,
                  });
                }
              }
            } catch (e) {}
          }
        }

        // Load notifications from backend database
        const dbNotifications = await getAdminNotifications();
        setNotifications(dbNotifications || []);

        const basicPlansCount = Math.max(localBasicCount, dash.basicSubscriptions || 0);
        const premiumPlansCount = Math.max(localPremiumCount, dash.premiumSubscriptions || 0);

        // Update stats
        setStats([
          {
            title: "Total Users",
            value: String(uCount),
            growth: `+${uCount > 0 ? "15" : "0"}% this month`,
            icon: <Users size={18} />,
            color: "text-blue-400",
            bg: "bg-blue-500/10",
            path: "/manage-users",
          },
          {
            title: "Active Plans",
            value: "2",
            growth: "Free Trial & Premium",
            icon: <Activity size={18} />,
            color: "text-green-400",
            bg: "bg-green-500/10",
            path: "/subscriptions",
          },
          {
            title: "Dieticians",
            value: String(dCount),
            growth: "+0 this month",
            icon: <TrendingUp size={18} />,
            color: "text-orange-400",
            bg: "bg-orange-500/10",
            path: "/manage-dieticians",
          },
          {
            title: "Food Items",
            value: String(fCount),
            growth: "+0 this month",
            icon: <Boxes size={18} />,
            color: "text-purple-400",
            bg: "bg-purple-500/10",
            path: "/food-database",
          },
        ]);

        // Monthly growth
        const growthData = getMonthsSinceStart(users, dieticians);
        
        users.forEach(u => {
          const dt = parseJavaDateTime(u.createdAt);
          if (dt && dt.getTime() > 0) {
            const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
            const target = growthData.find(g => g.key === key);
            if (target) {
              target.users++;
            }
          }
        });

        dieticians.forEach(d => {
          const dt = parseJavaDateTime(d.createdAt);
          if (dt && dt.getTime() > 0) {
            const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
            const target = growthData.find(g => g.key === key);
            if (target) {
              target.dieticians++;
            }
          }
        });

        setUserGrowthData(growthData);

        // Goal distribution
        if (users.length > 0) {
          const counts = {};
          users.forEach(u => {
            const goal = u.activeGoal || "Maintenance";
            const formattedGoal = goal.split(' ')
              .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
              .join(' ');
            counts[formattedGoal] = (counts[formattedGoal] || 0) + 1;
          });
          
          const total = Object.values(counts).reduce((a, b) => a + b, 0);
          const colors = ["#fb923c", "#4ade80", "#60a5fa", "#a78bfa", "#f472b6", "#2dd4bf", "#fb7185"];
          
          if (total > 0) {
            const distribution = Object.keys(counts).map((name, index) => ({
              name: name,
              value: Math.round((counts[name] / total) * 100),
              color: colors[index % colors.length]
            }));
            setGoalDistribution(distribution);
          }
        }

        // Construct dynamic recent activity list
        const list = [];
        
        users.forEach(u => {
          list.push({
            name: u.username || u.name || "User",
            text: `Registered as a user on Bite-Bloom.`,
            timestamp: parseJavaDateTime(u.createdAt),
            type: "user"
          });
        });

        dieticians.forEach(d => {
          list.push({
            name: d.name || "Specialist",
            text: `Joined as a Specialist dietician in ${d.specialty || 'Nutrition'}.`,
            timestamp: parseJavaDateTime(d.createdAt),
            type: "dietician"
          });
        });

        foods.forEach(f => {
          const timestamp = getObjectIdTimestamp(f.id) || new Date(0);
          list.push({
            name: f.name || "Food Item",
            text: `New food added: ${f.calories} kcal per serving.`,
            timestamp: timestamp,
            type: "food"
          });
        });

        // Sort descending by timestamp
        list.sort((a, b) => b.timestamp - a.timestamp);

        // Format relative time for first 5 items
        const formattedActivities = list.slice(0, 5).map(act => {
          const dt = act.timestamp;
          let timeStr = "Recently";
          if (dt && dt.getTime() > 0) {
            const now = new Date();
            const diffMs = now - dt;
            const diffMins = Math.floor(diffMs / 60000);
            if (diffMins < 1) timeStr = "Just now";
            else if (diffMins < 60) timeStr = `${diffMins}m ago`;
            else {
              const diffHours = Math.floor(diffMins / 60);
              if (diffHours < 24) timeStr = `${diffHours}h ago`;
              else {
                const diffDays = Math.floor(diffHours / 24);
                if (diffDays === 1) timeStr = "Yesterday";
                else if (diffDays < 7) timeStr = `${diffDays}d ago`;
                else timeStr = dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
              }
            }
          }
          return {
            name: act.name,
            text: act.text,
            time: timeStr,
            type: act.type
          };
        });

        setActivities(formattedActivities);
      } catch (err) {
        console.error("Error loading admin dashboard stats", err);
      }
    };
    loadAdminDashboard();
  }, []);

  return (
    <AdminLayout>
      {/* HEADER */}
      <div className="mb-7 flex justify-between items-center relative">
        <div>
          <h1 className="text-4xl font-bold">
            Admin Dashboard
          </h1>
          <p className="text-gray-400 mt-1">
            Platform overview and statistics
          </p>
        </div>

        {/* NOTIFICATIONS */}
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-3 bg-[#22100d] border border-[#43211a] rounded-full hover:bg-[#2a130f] transition-all relative"
          >
            <Bell size={24} className="text-orange-500" />
            {notifications.length > 0 && (
              <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-[#140705]">
                {notifications.length}
              </span>
            )}
          </button>

          {/* NOTIFICATION DROPDOWN */}
          {showNotifications && (
            <div className="absolute top-14 right-0 w-80 bg-[#1c0905] border border-[#43211a] rounded-2xl shadow-2xl z-50 overflow-hidden animate-fadeIn">
              <div className="p-4 border-b border-[#43211a] bg-[#22100d] flex justify-between items-center">
                <h3 className="font-bold text-white">Notifications</h3>
                <span className="bg-orange-500/20 text-orange-400 text-xs px-2 py-1 rounded-md font-semibold">
                  {notifications.length} New
                </span>
              </div>
              
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-gray-500 text-sm">
                    No new subscription notifications.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div key={notif.id} className="p-4 border-b border-[#311712] hover:bg-[#22100d] transition-colors group relative">
                      <div className="flex gap-3 cursor-pointer" onClick={() => navigate('/manage-dieticians')}>
                        <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-1">
                          <Activity size={14} className="text-blue-400" />
                        </div>
                        <div className="flex-1 pr-6">
                          <p className="text-sm text-gray-200 leading-snug">
                            {notif.message}
                          </p>
                          <p className="text-xs text-orange-500 mt-2 font-semibold">
                            Click to Assign Dietician &rarr;
                          </p>
                        </div>
                      </div>
                      {/* DISMISS BUTTON */}
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            await dismissAdminNotification(notif.id);
                            setNotifications(prev => prev.filter(n => n.id !== notif.id));
                          } catch (err) {
                            console.error("Failed to dismiss notification", err);
                          }
                        }}
                        className="absolute top-3 right-3 w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center text-red-400 hover:bg-red-500/40 hover:text-red-300 transition opacity-0 group-hover:opacity-100"
                        title="Dismiss notification"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((item, index) => (
          <div
            key={index}
            onClick={() => navigate(item.path)}
            className="bg-[#22100d] border border-[#43211a] rounded-2xl p-5 cursor-pointer hover:border-orange-500/50 hover:scale-[1.02] transition-all duration-300 shadow-md hover:shadow-orange-500/5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                {item.title}
              </p>
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${item.bg} ${item.color}`}
              >
                {item.icon}
              </div>
            </div>
            <h2 className="text-5xl font-bold mt-5">
              {item.value}
            </h2>
            <p className={`text-sm mt-2 ${item.color}`}>
              {item.growth}
            </p>
          </div>
        ))}
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mt-6">
        {/* BAR CHART */}
        <div className="xl:col-span-2 bg-[#22100d] border border-[#43211a] rounded-2xl p-5">
          <h2 className="font-semibold mb-6">
            Monthly Growth: Users & Specialists
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={userGrowthData} margin={{ top: 10, right: 10, left: -20, bottom: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3d1e18" vertical={false} />
                <XAxis 
                  dataKey="month" 
                  stroke="#9ca3af" 
                  tick={{ fill: '#9ca3af', fontSize: 11 }}
                  label={{ value: 'Months', position: 'insideBottom', offset: -5, fill: '#9ca3af', fontSize: 12 }}
                />
                <YAxis 
                  stroke="#9ca3af" 
                  tick={{ fill: '#9ca3af', fontSize: 11 }}
                  label={{ value: 'Registrations', angle: -90, position: 'insideLeft', offset: 10, fill: '#9ca3af', fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#22100d", border: "1px solid #43211a", borderRadius: "12px", color: "white" }} 
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 12 }} />
                <Bar 
                  dataKey="users" 
                  name="Users" 
                  fill="#60a5fa" 
                  radius={[6, 6, 0, 0]} 
                />
                <Bar 
                  dataKey="dieticians" 
                  name="Specialists" 
                  fill="#fb923c" 
                  radius={[6, 6, 0, 0]} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* DONUT CHART */}
        <div className="bg-[#22100d] border border-[#43211a] rounded-2xl p-5 flex flex-col justify-between">
          <h2 className="font-semibold mb-4">
            Goal Distribution
          </h2>
          <div className="h-52 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={goalDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {goalDistribution.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "#22100d", border: "1px solid #43211a", color: "white", borderRadius: "8px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* LEGENDS WITH VALUES NEAR NAMES */}
          <div className="flex flex-col gap-2 mt-4 text-xs">
            {goalDistribution.map((entry, index) => (
              <div key={index} className="flex items-center justify-between bg-[#2a130f]/60 border border-[#3d1a12] px-4 py-2.5 rounded-xl">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></span>
                  <span className="text-gray-300 font-medium">{entry.name}</span>
                </div>
                <span className="font-bold text-white bg-white/5 border border-white/10 px-2 py-0.5 rounded-md">
                  {entry.value}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminDashboard;