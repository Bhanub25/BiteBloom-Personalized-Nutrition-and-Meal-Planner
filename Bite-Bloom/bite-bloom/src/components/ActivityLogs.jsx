import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import {
  User,
  Shield,
  Activity,
  Eye,
  X,
  Search,
  Download,
  Calendar,
} from "lucide-react";
import {
  getAdminUsers,
  getAdminDieticians,
  getAdminGoals,
  getFoodItems,
  getAdminAppointments,
  getAdminDietPlans,
  getAdminConsultationNotes,
  getAdminRecommendations,
  getAdminReports,
  getArticles,
  getUserCalorieHistory,
  getUserWeightHistory
} from "../services/api";
import { jsPDF } from "jspdf";

const parseJavaDateTime = (dt) => {
  if (!dt) return new Date(0);
  if (typeof dt === 'string') return new Date(dt);
  if (Array.isArray(dt)) {
    const [y, m, d, hr = 0, min = 0, sec = 0] = dt;
    return new Date(y, m - 1, d, hr, min, sec);
  }
  return new Date(dt);
};

const parseLocalDate = (dStr) => {
  if (!dStr) return new Date();
  if (typeof dStr === 'string') {
    const parts = dStr.split('-');
    if (parts.length === 3) {
      return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
  }
  return new Date(dStr);
};

const getObjectIdTimestamp = (id) => {
  if (id && id.length === 24) {
    return new Date(parseInt(id.substring(0, 8), 16) * 1000);
  }
  return new Date(0);
};

const getWeekRange = () => {
  const now = new Date();
  const currentDay = now.getDay();
  // Get Monday of current week
  const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday, 0, 0, 0, 0);
  const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday + 6, 23, 59, 59, 999);
  return { start: monday, end: sunday };
};

function ActivityLogs() {
  const [search, setSearch] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);
  const [allLogs, setAllLogs] = useState([]);
  const [clearedTime, setClearedTime] = useState(0);

  const { start: weekStart, end: weekEnd } = getWeekRange();
  const startStr = weekStart.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const endStr = weekEnd.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

  const downloadLogsAsPDF = (logs, periodStartStr, periodEndStr) => {
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(34, 16, 13);
    doc.text("Bite-Bloom Weekly Activity Report", 14, 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(120, 120, 120);
    doc.text(`Period: ${periodStartStr} - ${periodEndStr}`, 14, 27);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 32);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(50, 50, 50);
    doc.text("User", 14, 45);
    doc.text("Role", 50, 45);
    doc.text("Action", 80, 45);
    doc.text("Type", 145, 45);
    doc.text("Time", 170, 45);

    doc.setLineWidth(0.5);
    doc.setDrawColor(200, 200, 200);
    doc.line(14, 47, 196, 47);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);

    let y = 54;
    logs.forEach(log => {
      if (y > 275) {
        doc.addPage();
        y = 20;
        doc.setFont("helvetica", "bold");
        doc.text("Bite-Bloom Weekly Activity Report (Continued)", 14, 12);
        doc.line(14, 14, 196, 14);
        doc.setFont("helvetica", "normal");
        y = 20;
      }

      doc.text(log.name || "", 14, y);
      doc.text(log.role || "", 50, y);
      
      const splitAction = doc.splitTextToSize(log.action || "", 60);
      doc.text(splitAction, 80, y);
      
      doc.text(log.type || "", 145, y);
      doc.text(log.time || "", 170, y);

      y += Math.max(splitAction.length * 4.5, 7);
    });

    doc.save(`bitebloom_weekly_activity_${periodStartStr}_to_${periodEndStr}.pdf`);
  };

  useEffect(() => {
    // Load cleared time from localStorage
    const savedCleared = localStorage.getItem("bitebloom_logs_cleared_at");
    if (savedCleared) {
      setClearedTime(new Date(savedCleared).getTime());
    }

    const loadLogs = async () => {
      try {
        const users = await getAdminUsers();
        const dieticians = await getAdminDieticians();
        const goals = await getAdminGoals();
        const foods = await getFoodItems();
        
        let appts = [];
        try {
          appts = await getAdminAppointments();
        } catch (ex) {
          console.error("Failed to load appointments for activity logs:", ex);
        }

        let dietPlans = [];
        try {
          dietPlans = await getAdminDietPlans();
        } catch (ex) {
          console.error("Failed to load diet plans:", ex);
        }

        let consultationNotes = [];
        try {
          consultationNotes = await getAdminConsultationNotes();
        } catch (ex) {
          console.error("Failed to load consultation notes:", ex);
        }

        let recommendations = [];
        try {
          recommendations = await getAdminRecommendations();
        } catch (ex) {
          console.error("Failed to load recommendations:", ex);
        }

        let reports = [];
        try {
          reports = await getAdminReports();
        } catch (ex) {
          console.error("Failed to load reports:", ex);
        }

        let articles = [];
        try {
          articles = await getArticles();
        } catch (ex) {
          console.error("Failed to load articles:", ex);
        }

        const list = [];

        // 1. User registrations
        users.forEach(u => {
          const timestamp = parseJavaDateTime(u.createdAt);
          list.push({
            id: `u-reg-${u.id}`,
            name: u.username || u.name || "User",
            role: "user",
            action: `Registered as a user on Bite-Bloom with email ${u.email}`,
            type: "Registration",
            ip: `192.168.1.${u.id % 255}`,
            timestamp: timestamp,
            time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            icon: "U",
            color: "bg-blue-500",
            badge: "bg-blue-500/20 text-blue-400",
            email: u.email,
            device: "Windows 11",
            browser: "Chrome"
          });

          // 2. User Goal activations
          if (u.activeGoal) {
            const goalTimestamp = new Date(timestamp.getTime() + 60000); // 1 minute offset
            list.push({
              id: `u-goal-${u.id}`,
              name: u.username || u.name || "User",
              role: "user",
              action: `Activated fitness goal: ${u.activeGoal}`,
              type: "Goal Setting",
              ip: `192.168.1.${u.id % 255}`,
              timestamp: goalTimestamp,
              time: goalTimestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
              icon: "U",
              color: "bg-blue-500",
              badge: "bg-orange-500/20 text-orange-400",
              email: u.email,
              device: "Windows 11",
              browser: "Chrome"
            });
          }
        });

        // 3. Dietician registrations
        dieticians.forEach(d => {
          const timestamp = parseJavaDateTime(d.createdAt) || getObjectIdTimestamp(d.id);
          list.push({
            id: `d-reg-${d.id}`,
            name: d.name || "Specialist",
            role: "dietician",
            action: `Joined as a Specialist dietician in ${d.specialty || 'Nutrition'}`,
            type: "Registration",
            ip: `192.168.2.${d.id ? d.id.charCodeAt(d.id.length - 1) % 255 : 10}`,
            timestamp: timestamp,
            time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            icon: "D",
            color: "bg-green-500",
            badge: "bg-green-500/20 text-green-400",
            email: d.email,
            device: "MacBook Pro",
            browser: "Safari"
          });
        });

        // 4. Admin custom goals
        goals.forEach(g => {
          if (!g.isDefault) {
            const timestamp = parseJavaDateTime(g.createdAt) || getObjectIdTimestamp(g.id);
            list.push({
              id: `g-add-${g.id}`,
              name: "System Admin",
              role: "admin",
              action: `Published custom goal: "${g.title}" (assigned to ${g.assignedTo})`,
              type: "Goal Creation",
              ip: "192.168.1.1",
              timestamp: timestamp,
              time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
              icon: "S",
              color: "bg-purple-500",
              badge: "bg-purple-500/20 text-purple-400",
              email: "admin@adminbitebloom.com",
              device: "Linux Server",
              browser: "Firefox"
            });
          }
        });

        // 5. Food item additions
        foods.forEach(f => {
          const timestamp = getObjectIdTimestamp(f.id);
          list.push({
            id: `f-add-${f.id}`,
            name: "System Admin",
            role: "admin",
            action: `Added food item: ${f.name} (${f.calories} kcal) to database`,
            type: "Food Database",
            ip: "192.168.1.1",
            timestamp: timestamp,
            time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            icon: "S",
            color: "bg-purple-500",
            badge: "bg-yellow-500/20 text-yellow-400",
            email: "admin@adminbitebloom.com",
            device: "Linux Server",
            browser: "Firefox"
          });
        });

        // 6. User appointments booked
        appts.forEach(appt => {
          const timestamp = parseJavaDateTime(appt.appointmentDate);
          list.push({
            id: `appt-${appt.id}`,
            name: appt.username || "User",
            role: "user",
            action: `Booked appointment for ${appt.reason} with dietician ID ${appt.dieticianId}`,
            type: "Appointment",
            ip: `192.168.1.${appt.userId % 255}`,
            timestamp: timestamp,
            time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            icon: "U",
            color: "bg-blue-500",
            badge: "bg-teal-500/20 text-teal-400",
            email: "user@bitebloom.com",
            device: "Chrome Browser",
            browser: "Chrome"
          });
        });

        // 7. Diet plans and food assignments
        dietPlans.forEach(dp => {
          const timestamp = parseJavaDateTime(dp.updatedAt || dp.createdAt) || getObjectIdTimestamp(dp.id);
          const clientStr = dp.assignedUserIds ? dp.assignedUserIds.join(', ') : 'none';
          list.push({
            id: `dp-create-${dp.id}`,
            name: dp.dieticianName || "Specialist",
            role: "dietician",
            action: `Created/Updated diet plan: "${dp.title}" (assigned to ${clientStr})`,
            type: "Diet Plan",
            ip: `192.168.2.11`,
            timestamp: timestamp,
            time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            icon: "D",
            color: "bg-green-500",
            badge: "bg-emerald-500/20 text-emerald-400",
            email: dp.dieticianEmail || "specialist@dieticianbitebloom.com",
            device: "MacBook Pro",
            browser: "Chrome"
          });

          if (Array.isArray(dp.meals)) {
            dp.meals.forEach((m, idx) => {
              list.push({
                id: `dp-food-${dp.id}-${idx}`,
                name: dp.dieticianName || "Specialist",
                role: "dietician",
                action: `Added food: "${m.foodName}" (${m.calories} kcal) for ${m.mealType || 'Meal'} to client ${clientStr}`,
                type: "Food Assignment",
                ip: `192.168.2.11`,
                timestamp: timestamp,
                time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
                icon: "D",
                color: "bg-green-500",
                badge: "bg-yellow-500/20 text-yellow-400",
                email: dp.dieticianEmail || "specialist@dieticianbitebloom.com",
                device: "MacBook Pro",
                browser: "Chrome"
              });
            });
          }
        });

        // 8. Consultation notes
        consultationNotes.forEach(cn => {
          const timestamp = parseJavaDateTime(cn.createdAt) || getObjectIdTimestamp(cn.id);
          list.push({
            id: `cn-create-${cn.id}`,
            name: cn.clientName || "Specialist",
            role: "dietician",
            action: `Added ${cn.type || 'consultation'} note: "${cn.note ? cn.note.substring(0, 40) + '...' : ''}"`,
            type: "Consultation Note",
            ip: `192.168.2.12`,
            timestamp: timestamp,
            time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            icon: "D",
            color: "bg-green-500",
            badge: "bg-lime-500/20 text-lime-400",
            email: cn.clientEmail || "specialist@dieticianbitebloom.com",
            device: "iPad Pro",
            browser: "Safari"
          });
        });

        // 9. Nutrition recommendations
        recommendations.forEach(r => {
          const timestamp = parseJavaDateTime(r.createdAt) || getObjectIdTimestamp(r.id);
          list.push({
            id: `rec-create-${r.id}`,
            name: r.userName || "Specialist",
            role: "dietician",
            action: `Assigned nutrition recommendation: "${r.recommendation}" to user ${r.userName || r.userId}`,
            type: "Recommendation",
            ip: `192.168.2.13`,
            timestamp: timestamp,
            time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            icon: "D",
            color: "bg-green-500",
            badge: "bg-indigo-500/20 text-indigo-400",
            email: "specialist@dieticianbitebloom.com",
            device: "MacBook Pro",
            browser: "Chrome"
          });
        });

        // 10. Reports generated
        reports.forEach(rep => {
          const timestamp = parseJavaDateTime(rep.createdAt) || getObjectIdTimestamp(rep.id);
          const isAdmin = rep.generatedBy === "System Admin" || (rep.generatedBy && rep.generatedBy.toLowerCase().includes("admin"));
          list.push({
            id: `rep-create-${rep.id}`,
            name: rep.generatedBy || "Admin/Specialist",
            role: isAdmin ? "admin" : "dietician",
            action: `Generated/Published report: "${rep.title}" (Category: ${rep.category})`,
            type: "Report Generation",
            ip: `192.168.1.1`,
            timestamp: timestamp,
            time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            icon: isAdmin ? "S" : "D",
            color: isAdmin ? "bg-purple-500" : "bg-green-500",
            badge: "bg-pink-500/20 text-pink-400",
            email: "admin@adminbitebloom.com",
            device: "Linux Server",
            browser: "Firefox"
          });
        });

        // 11. Articles published
        articles.forEach(art => {
          const timestamp = parseJavaDateTime(art.createdAt) || getObjectIdTimestamp(art.id);
          list.push({
            id: `art-create-${art.id}`,
            name: "System Admin",
            role: "admin",
            action: `Published article: "${art.title}" under category ${art.category}`,
            type: "Article Creation",
            ip: `192.168.1.1`,
            timestamp: timestamp,
            time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            icon: "S",
            color: "bg-purple-500",
            badge: "bg-cyan-500/20 text-cyan-400",
            email: "admin@adminbitebloom.com",
            device: "Linux Server",
            browser: "Firefox"
          });
        });

        // 12. User calorie logs & weight logs
        await Promise.all(users.map(async (u) => {
          try {
            const calories = await getUserCalorieHistory(u.id);
            if (Array.isArray(calories)) {
              calories.forEach(c => {
                const timestamp = parseLocalDate(c.date);
                list.push({
                  id: `u-cal-${c.id}`,
                  name: u.username || u.name || "User",
                  role: "user",
                  action: `Logged meal: ${c.foodName} (${c.calories} kcal) for ${c.mealType}`,
                  type: "Calorie Log",
                  ip: `192.168.1.${u.id % 255}`,
                  timestamp: timestamp,
                  time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric" }),
                  icon: "U",
                  color: "bg-blue-500",
                  badge: "bg-amber-500/20 text-amber-400",
                  email: u.email,
                  device: "Mobile Phone",
                  browser: "BiteBloom App"
                });
              });
            }
          } catch (ex) {
            console.error(`Failed to load calorie logs for user ${u.id}:`, ex);
          }

          try {
            const weights = await getUserWeightHistory(u.id);
            if (Array.isArray(weights)) {
              weights.forEach(w => {
                const timestamp = parseLocalDate(w.date);
                list.push({
                  id: `u-weight-${w.id}`,
                  name: u.username || u.name || "User",
                  role: "user",
                  action: `Logged weight progress: ${w.weight} kg (BMI: ${w.bmi})`,
                  type: "Weight Log",
                  ip: `192.168.1.${u.id % 255}`,
                  timestamp: timestamp,
                  time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric" }),
                  icon: "U",
                  color: "bg-blue-500",
                  badge: "bg-violet-500/20 text-violet-400",
                  email: u.email,
                  device: "Mobile Phone",
                  browser: "BiteBloom App"
                });
              });
            }
          } catch (ex) {
            console.error(`Failed to load weight history for user ${u.id}:`, ex);
          }
        }));

        // 13. Contact Us Messages
        try {
          const contactMsgs = JSON.parse(localStorage.getItem("bitebloom_contact_messages") || "[]");
          contactMsgs.forEach(msg => {
            const timestamp = new Date(msg.createdAt);
            list.push({
              id: `contact-${msg.id}`,
              name: msg.name || "Guest",
              role: "user",
              action: `Submitted Contact Form: "${msg.message.substring(0, 50)}${msg.message.length > 50 ? '...' : ''}"`,
              type: "Contact Inquiry",
              ip: `192.168.1.${msg.id.substring(msg.id.length - 3) || 100}`,
              timestamp: timestamp,
              time: timestamp.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
              icon: "C",
              color: "bg-orange-500",
              badge: "bg-red-500/20 text-red-400",
              email: msg.email || "guest@example.com",
              device: "Browser",
              browser: "Web Client"
            });
          });
        } catch (ex) {
          console.error("Failed to load contact messages:", ex);
        }

        // Sort descending by timestamp
        list.sort((a, b) => b.timestamp - a.timestamp);
        setAllLogs(list);

      } catch (err) {
        console.error("Error loading activity logs:", err);
      }
    };

    loadLogs();
  }, [clearedTime]);

  // Week boundary transition checker
  useEffect(() => {
    if (allLogs.length === 0) return;

    const { start: currentWeekStart } = getWeekRange();
    const storedWeekStartStr = localStorage.getItem("bitebloom_active_week_start");

    if (!storedWeekStartStr) {
      localStorage.setItem("bitebloom_active_week_start", currentWeekStart.toISOString());
      return;
    }

    const storedWeekStart = new Date(storedWeekStartStr);

    // If stored week start is before current week start, a week has passed!
    if (storedWeekStart.getTime() < currentWeekStart.getTime()) {
      const prevWeekStart = storedWeekStart;
      const prevWeekEnd = new Date(prevWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);
      
      const prevWeekLogs = allLogs.filter(log => {
        const t = log.timestamp.getTime();
        return t >= prevWeekStart.getTime() && t <= prevWeekEnd.getTime() && t > clearedTime;
      });

      if (prevWeekLogs.length > 0) {
        const prevStartStr = prevWeekStart.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
        const prevEndStr = prevWeekEnd.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
        
        // Auto download
        downloadLogsAsPDF(prevWeekLogs, prevStartStr, prevEndStr);

        alert(`A new week has started! The activity report for the previous week (${prevStartStr} - ${prevEndStr}) has been automatically downloaded, and logs have been cleared.`);
      }

      const nowTime = new Date().getTime();
      localStorage.setItem("bitebloom_logs_cleared_at", new Date().toISOString());
      localStorage.setItem("bitebloom_active_week_start", currentWeekStart.toISOString());
      setClearedTime(nowTime);
    }
  }, [allLogs]);

  const filteredLogs = allLogs.filter(log => {
    const logTime = log.timestamp.getTime();
    const inWeeklyRange = logTime >= weekStart.getTime() && logTime <= weekEnd.getTime();
    const isNotCleared = logTime > clearedTime;
    const searchMatch =
      log.name.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.type.toLowerCase().includes(search.toLowerCase());

    return inWeeklyRange && isNotCleared && searchMatch;
  });

  const handleDownloadAndClearWeek = () => {
    if (filteredLogs.length === 0) {
      alert("No activities to log for this week.");
      return;
    }

    downloadLogsAsPDF(filteredLogs, startStr, endStr);

    const nowTime = new Date().getTime();
    localStorage.setItem("bitebloom_logs_cleared_at", new Date().toISOString());
    setClearedTime(nowTime);
    alert("Weekly activity logs downloaded as PDF and cleared for the next week!");
  };

  const handleView = (log) => {
    setSelectedLog(log);
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#140705] text-white px-5 py-4">

        {/* HEADER */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-5 border-b border-[#3a1b15] pb-5">

          <div>
            <h1 className="text-[28px] font-bold tracking-wide">
              Activity Logs
            </h1>

            <p className="text-gray-400 text-sm mt-1">
              Current Logging Week: <span className="text-orange-400 font-semibold">{startStr}</span> to <span className="text-orange-400 font-semibold">{endStr}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* DOWNLOAD AND CLEAR WEEK BUTTON */}
            <button
              onClick={handleDownloadAndClearWeek}
              className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 px-5 py-2.5 rounded-2xl text-xs font-bold uppercase shadow-lg transition duration-200 hover:scale-[1.02] active:scale-95"
            >
              <Download size={14} /> Download PDF &amp; Clear Week
            </button>

            {/* SEARCH */}
            <div className="relative w-full sm:w-[260px]">

              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />

              <input
                type="text"
                placeholder="Search logs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#22100d] border border-[#3d1e18] rounded-2xl py-2 pl-10 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* TABLE CONTAINER */}
        <div className="bg-[#1f0d09] border border-[#3a1b15] rounded-3xl overflow-hidden shadow-2xl">

          {/* TOP BAR */}
          <div className="px-5 py-4 border-b border-[#3a1b15] bg-[#22100d]">

            <div className="flex items-center gap-2 text-[16px] font-semibold text-white">

              <Activity className="w-5 h-5 text-blue-400" />

              Current Week Activity Logs

            </div>
          </div>

          {/* TABLE HEADER */}
          <div className="hidden lg:grid grid-cols-7 gap-4 px-5 py-4 text-[13px] text-gray-400 border-b border-[#3a1b15] font-medium">

            <p>User</p>

            <p>Role</p>

            <p>Action</p>

            <p>Type</p>

            <p>IP</p>

            <p>Timestamp</p>

            <p className="text-center">View</p>
          </div>

          {/* LOGS */}
          <div>
            {filteredLogs.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                No active logs found for this week.
              </div>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="grid grid-cols-1 lg:grid-cols-7 gap-4 px-5 py-5 border-b border-[#2b1611] hover:bg-[#2a140f] transition-all duration-200"
                >

                  {/* USER */}
                  <div className="flex items-center gap-3">

                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white ${log.color}`}
                    >
                      {log.icon}
                    </div>

                    <p className="font-medium text-[15px]">
                      {log.name}
                    </p>
                  </div>

                  {/* ROLE */}
                  <div className="flex items-center gap-2 text-sm">

                    {log.role === "admin" ? (
                      <Shield className="w-4 h-4 text-purple-400" />
                    ) : (
                      <User className="w-4 h-4 text-blue-400" />
                    )}

                    <span
                      className={`capitalize text-[14px] ${
                        log.role === "dietician"
                          ? "text-green-400"
                          : log.role === "admin"
                          ? "text-purple-400"
                          : "text-blue-400"
                      }`}
                    >
                      {log.role}
                    </span>
                  </div>

                  {/* ACTION */}
                  <div className="text-gray-300 text-[14px] leading-relaxed">
                    {log.action}
                  </div>

                  {/* TYPE */}
                  <div>
                    <span
                      className={`px-3 py-1 rounded-full text-[12px] font-semibold ${log.badge}`}
                    >
                      {log.type}
                    </span>
                  </div>

                  {/* IP */}
                  <div className="text-gray-400 text-[14px]">
                    {log.ip}
                  </div>

                  {/* TIME */}
                  <div className="text-gray-400 text-[14px]">
                    {log.time}
                  </div>

                  {/* VIEW BUTTON */}
                  <div className="flex justify-start lg:justify-center">

                    <button
                      onClick={() => handleView(log)}
                      className="flex items-center gap-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 px-3 py-2 rounded-xl text-blue-400 text-sm transition-all duration-300"
                    >

                      <Eye className="w-4 h-4" />

                      View

                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* DETAILS MODAL */}
        {selectedLog && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">

            <div className="bg-[#1c0b08] border border-[#3d1e18] rounded-3xl w-full max-w-md p-6">

              {/* TOP */}
              <div className="flex items-center justify-between mb-5">

                <h2 className="text-[20px] font-semibold">
                  Activity Details
                </h2>

                <button
                  onClick={() => setSelectedLog(null)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* USER */}
              <div className="flex items-center gap-3 mb-5">

                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-white ${selectedLog.color}`}
                >
                  {selectedLog.icon}
                </div>

                <div>
                  <h3 className="text-[17px] font-semibold">
                    {selectedLog.name}
                  </h3>

                  <p className="text-sm text-gray-400 capitalize">
                    {selectedLog.role}
                  </p>
                </div>
              </div>

              {/* DETAILS */}
              <div className="space-y-4 text-sm">

                <div>
                  <p className="text-gray-400 mb-1">
                    Action
                  </p>

                  <p className="text-white">
                    {selectedLog.action}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 mb-1">
                    Activity Type
                  </p>

                  <span
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold ${selectedLog.badge}`}
                  >
                    {selectedLog.type}
                  </span>
                </div>

                <div>
                  <p className="text-gray-400 mb-1">
                    Email
                  </p>

                  <p className="text-white">
                    {selectedLog.email}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 mb-1">
                    IP Address
                  </p>

                  <p className="text-white">
                    {selectedLog.ip}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 mb-1">
                    Device
                  </p>

                  <p className="text-white">
                    {selectedLog.device}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 mb-1">
                    Browser
                  </p>

                  <p className="text-white">
                    {selectedLog.browser}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 mb-1">
                    Timestamp
                  </p>

                  <p className="text-white">
                    {selectedLog.time}
                  </p>
                </div>
              </div>

              {/* CLOSE BUTTON */}
              <button
                onClick={() => setSelectedLog(null)}
                className="w-full mt-6 bg-blue-500 hover:bg-blue-600 py-3 rounded-2xl text-sm font-semibold transition-all duration-300"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default ActivityLogs;