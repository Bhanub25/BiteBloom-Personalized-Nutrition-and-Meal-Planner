import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DieticianLayout from "./DieticianLayout";
import { Search, Eye } from "lucide-react";
import { getDieticianDashboard, getCommonUsers } from "../services/api";

function AssignedClients() {
  const navigate = useNavigate();
  const [clients, setClients] = useState([
    {
      name: "Alex Johnson",
      age: 28,
      goal: "Weight Loss",
      bmi: 26.1,
      condition: "None",
      progress: 78,
      status: "Active",
      lastSeen: "Today",
    },
    {
      name: "Maya Patel",
      age: 31,
      goal: "Muscle Gain",
      bmi: 22.1,
      condition: "None",
      progress: 92,
      status: "Active",
      lastSeen: "Yesterday",
    }
  ]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    async function loadClients() {
      try {
        const dash = await getDieticianDashboard();
        const allUsers = await getCommonUsers();
        const assignedEmails = dash?.profile?.assignedUserIds || [];

        // Filter actual assigned users by email
        const assignedClientsList = allUsers.filter(u => assignedEmails.includes(u.email));

        const parseWeight = (val) => {
          const num = Number(val);
          return !isNaN(num) && num > 0 ? num : 0;
        };

        const mapped = assignedClientsList.map((c, index) => {
          let clientBmi = c.bmi || 24.5;
          // Format goal name nicely
          let formattedGoal = "Weight Loss";
          if (c.activeGoal) {
            const g = c.activeGoal.toUpperCase().replace("-", "_");
            if (g === "WEIGHT_LOSS" || g === "WEIGHT-LOSS") formattedGoal = "Weight Loss";
            else if (g === "MUSCLE_GAIN" || g === "MUSCLE-GAIN") formattedGoal = "Muscle Gain";
            else if (g === "MAINTENANCE") formattedGoal = "Maintenance";
            else formattedGoal = c.activeGoal;
          }

          const current = parseWeight(c.weight);
          const starting = parseWeight(c.startingWeight) || current;
          const target = parseWeight(c.targetWeight) || current;
          
          let progressVal = 0;
          if (starting > 0 && target > 0 && current > 0) {
            if (starting !== target) {
              const diff = Math.abs(starting - current);
              const totalDiff = Math.abs(starting - target);
              progressVal = Math.min(100, Math.round((diff / totalDiff) * 100));
            } else {
              progressVal = 100;
            }
          }

          return {
            name: c.username || c.name || "Client",
            age: c.age || (28 + (index * 3)),
            goal: formattedGoal,
            bmi: clientBmi,
            condition: c.healthCondition || c.condition || "None",
            progress: progressVal,
            status: c.blocked ? "Blocked" : (c.status || "Active"),
            lastSeen: index === 0 ? "Today" : "Yesterday"
          };
        });
        setClients(mapped);
        return;
      } catch (e) {
        console.error("Failed to load assigned clients from backend api, falling back to local storage:", e);
      }

      // Local storage fallback
      const usersStr = localStorage.getItem("bitebloom_system_users");
      if (usersStr) {
        try {
          const uList = JSON.parse(usersStr).filter(u => u.role.toLowerCase() === "user");
          const mapped = uList.map((u, index) => {
            // Attempt to load live BMI from profile
            let clientBmi = 24.5;
            if (u.name === "Alex Johnson") {
              const profileStr = localStorage.getItem("bitebloom_user_profile");
              if (profileStr) {
                const p = JSON.parse(profileStr);
                if (p.height && p.weight) {
                  clientBmi = Number((p.weight / ((p.height / 100) ** 2)).toFixed(1));
                }
              }
            }
            // Format goal name nicely
            let formattedGoal = "Weight Loss";
            if (u.goal) {
              const g = u.goal.toUpperCase().replace("-", "_");
              if (g === "WEIGHT_LOSS" || g === "WEIGHT-LOSS") formattedGoal = "Weight Loss";
              else if (g === "MUSCLE_GAIN" || g === "MUSCLE-GAIN") formattedGoal = "Muscle Gain";
              else if (g === "MAINTENANCE") formattedGoal = "Maintenance";
              else formattedGoal = u.goal;
            }
            return {
              name: u.name,
              age: 28 + (index * 3),
              goal: formattedGoal,
              bmi: clientBmi,
              condition: u.name === "Alex Johnson" ? "None" : "None",
              progress: 75 + (index * 10),
              status: u.status || "Active",
              lastSeen: index === 0 ? "Today" : "Yesterday"
            };
          });
          setClients(mapped);
        } catch (e) {
          console.error(e);
        }
      }
    }
    loadClients();
  }, []);

  const filteredClients = clients.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "All" || c.status === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <DieticianLayout>
      <div className="animate-fadeIn">
        {/* PAGE TITLE */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold">Assigned Clients</h1>
          <p className="text-gray-400 mt-2">Manage and view the health progress of your connected patients.</p>
        </div>

        {/* SEARCH + FILTER */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 mb-8">
          {/* SEARCH */}
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-4 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search clients by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#24110c] border border-[#3b1f18] rounded-2xl py-3.5 pl-12 pr-4 outline-none focus:border-green-500 text-white text-sm"
            />
          </div>

          {/* FILTERS */}
          <div className="flex gap-3">
            {["All", "Active", "Blocked"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-5 py-2 rounded-xl text-sm font-medium border transition ${
                  filter === f
                    ? "bg-green-500/20 border-green-500/40 text-green-400"
                    : "bg-[#24110c] border-[#3b1f18] hover:border-green-500/30 text-gray-300"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-[#1c0b07]/80 backdrop-blur-md border border-[#3b1f18] rounded-3xl overflow-hidden shadow-2xl">
          <table className="w-full">
            {/* TABLE HEADER */}
            <thead className="bg-[#24110c] text-gray-400 text-sm">
              <tr>
                <th className="text-left px-6 py-5 font-medium">Client</th>
                <th className="text-left px-6 py-5 font-medium">Age</th>
                <th className="text-left px-6 py-5 font-medium">Goal</th>
                <th className="text-left px-6 py-5 font-medium">BMI</th>
                <th className="text-left px-6 py-5 font-medium">Conditions</th>
                <th className="text-left px-6 py-5 font-medium">Progress</th>
                <th className="text-left px-6 py-5 font-medium">Status</th>
                <th className="text-left px-6 py-5 font-medium">Last Seen</th>
                <th className="text-left px-6 py-5 font-medium">Action</th>
              </tr>
            </thead>

            {/* TABLE BODY */}
            <tbody>
              {filteredClients.map((client, index) => (
                <tr
                  key={index}
                  className="border-t border-[#3b1f18] hover:bg-[#24110c]/50 transition"
                >
                  {/* CLIENT */}
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center font-bold text-white shadow-md">
                        {client.name.charAt(0)}
                      </div>
                      <p className="font-semibold text-sm">{client.name}</p>
                    </div>
                  </td>

                  <td className="px-6 py-5 text-sm text-gray-300">{client.age}</td>
                  <td className="px-6 py-5 text-sm text-gray-300">{client.goal}</td>
                  <td className="px-6 py-5 text-green-400 font-bold text-sm">{client.bmi}</td>
                  <td className="px-6 py-5 text-sm text-gray-300">{client.condition}</td>

                  {/* PROGRESS */}
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 bg-[#3b1f18] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-400 rounded-full"
                          style={{
                            width: `${client.progress}%`,
                          }}
                        />
                      </div>
                      <span className="text-green-400 text-sm font-semibold">
                        {client.progress}%
                      </span>
                    </div>
                  </td>

                  {/* STATUS */}
                  <td className="px-6 py-5">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold
                      ${
                        client.status === "Active"
                          ? "bg-green-500/15 text-green-400 border border-green-500/10"
                          : client.status === "Review"
                          ? "bg-orange-500/15 text-orange-400 border border-orange-500/10"
                          : "bg-red-500/15 text-red-400 border border-red-500/10"
                      }`}
                    >
                      {client.status}
                    </span>
                  </td>

                  {/* LAST SEEN */}
                  <td className="px-6 py-5 text-gray-400 text-xs">{client.lastSeen}</td>

                  {/* VIEW ACTION */}
                  <td className="px-6 py-5">
                    <button 
                      onClick={() => navigate("/progress-analytics", { state: { selectedClientName: client.name } })}
                      className="flex items-center gap-1.5 text-green-400 hover:text-green-300 font-bold text-xs uppercase tracking-wider transition"
                    >
                      <Eye size={14} /> View
                    </button>
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan="9" className="text-center py-8 text-gray-500 text-xs">
                    No matching clients found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DieticianLayout>
  );
}

export default AssignedClients;