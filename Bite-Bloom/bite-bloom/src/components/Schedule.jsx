import { useState, useEffect } from "react";
import DieticianLayout from "./DieticianLayout";
import {
  Calendar,
  Clock3,
  Check,
  X,
  Trash2
} from "lucide-react";
import { getDieticianDashboard, updateAppointmentStatus, getCommonUsers } from "../services/api";

function Schedule() {
  const [dieticianName, setDieticianName] = useState("Dietician");
  const [dieticianId, setDieticianId] = useState("");
  const [clients, setClients] = useState([]);
  const [appointments, setAppointments] = useState([]);

  // FORM STATE
  const [formData, setFormData] = useState({
    client: "",
    date: "",
    time: "",
    type: "Follow-up",
    duration: "30 min",
  });

  const loadBackendAppointments = async () => {
    try {
      const dash = await getDieticianDashboard();
      if (dash) {
        if (dash.profile) {
          setDieticianName(dash.profile.name || "Dietician");
          setDieticianId(dash.profile.id);
        }

        const allAppts = dash.appointments || [];
        const currentDietId = dash.profile?.id;

        // Filter appointments for this specific dietitian from database
        const filtered = allAppts.filter(a => String(a.dieticianId) === String(currentDietId));

        // Map backend appointment fields correctly
        const mapped = filtered.map(a => {
          let formattedDate = a.appointmentDate ? a.appointmentDate.split("T")[0] : "N/A";
          let formattedTime = "N/A";
          try {
            if (a.appointmentDate) {
              const d = new Date(a.appointmentDate);
              formattedTime = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            }
          } catch (e) {}
          
          return {
            id: a.id,
            userName: a.username || "Client",
            userEmail: a.userEmail,
            date: formattedDate,
            time: formattedTime,
            duration: a.notes?.includes("Duration:") ? a.notes.split("Duration: ")[1]?.split(".")[0] || "30 min" : "30 min",
            type: a.reason || "Follow-up",
            status: a.status || "PENDING",
            rawDateTime: a.appointmentDate
          };
        });

        // Sort so Pending requests are at the top, then Approved
        mapped.sort((a, b) => {
          const statusA = String(a.status).toLowerCase();
          const statusB = String(b.status).toLowerCase();
          if (statusA === "pending" && statusB !== "pending") return -1;
          if (statusA !== "pending" && statusB === "pending") return 1;
          return new Date(a.date) - new Date(b.date);
        });

        setAppointments(mapped);
      }

      // Load clients to populate dropdown
      const allUsers = await getCommonUsers();
      const assignedEmails = dash?.profile?.assignedUserIds || [];
      const assignedClientsList = allUsers.filter(u => assignedEmails.includes(u.email));
      const clientOptions = assignedClientsList.map(c => ({
        name: c.username || c.name || "Client",
        email: c.email
      }));
      setClients(clientOptions);
      if (clientOptions.length > 0) {
        setFormData(prev => ({ ...prev, client: clientOptions[0].name }));
      }
    } catch (e) {
      console.error("Error loading appointments in Scheduler", e);
    }
  };

  useEffect(() => {
    loadBackendAppointments();
  }, []);

  // HANDLE INPUT CHANGE
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // ACCEPT APPOINTMENT REQUEST
  const handleAccept = async (apptId) => {
    try {
      await updateAppointmentStatus(apptId, "APPROVED");
      alert("Appointment Approved successfully!");
      loadBackendAppointments();
    } catch (e) {
      console.error(e);
      alert("Failed to approve appointment: " + e.message);
    }
  };

  // REJECT/DECLINE APPOINTMENT REQUEST
  const handleReject = async (apptId) => {
    const confirmReject = await window.customConfirm("Are you sure you want to decline this appointment request?");
    if (!confirmReject) {
      return;
    }
    try {
      await updateAppointmentStatus(apptId, "REJECTED");
      alert("Appointment Declined successfully!");
      loadBackendAppointments();
    } catch (e) {
      console.error(e);
      alert("Failed to decline appointment: " + e.message);
    }
  };

  // PURGE/REMOVE AN APPOINTMENT PERMANENTLY
  const handleRemove = async (apptId) => {
    const confirmRemove = await window.customConfirm("Are you sure you want to permanently cancel this appointment record?");
    if (!confirmRemove) {
      return;
    }
    try {
      await updateAppointmentStatus(apptId, "CANCELLED");
      alert("Appointment record cancelled successfully!");
      loadBackendAppointments();
    } catch (e) {
      console.error(e);
      alert("Failed to cancel appointment: " + e.message);
    }
  };

  // CONFIRM NEW APPOINTMENT (Created by dietician directly)
  const handleAppointment = () => {
    alert("Consultations must be scheduled directly by clients under their profiles to sync properly with database calendars. Please advise your patient to request a slot in their account.");
  };

  // Helper to format date string nicely
  const formatDateForDisplay = (dateStr) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr + "T00:00:00");
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
    } catch (e) {
      return dateStr;
    }
  };

  const now = new Date();
  const pendingAppointments = appointments.filter(a => String(a.status).toLowerCase() === "pending");
  const approvedAppointments = appointments.filter(a => {
    if (String(a.status).toLowerCase() !== "approved") return false;
    if (a.rawDateTime) {
      const scheduledTime = new Date(a.rawDateTime);
      // Remove if current time is more than 15 minutes past the start time
      const cutoffTime = new Date(scheduledTime.getTime() + 15 * 60 * 1000);
      return now <= cutoffTime;
    }
    return true;
  });

  return (
    <DieticianLayout>
      <div className="min-h-screen bg-[#140502] text-white">
        {/* MAIN CONTENT */}
        <div className="p-5 lg:p-6 animate-fadeIn">
          {/* TOP HEADER */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold">
                Consultation Scheduler
              </h1>
              <p className="text-gray-400 text-sm mt-1">
                Manage appointment requests and coordinate your direct patient consultations.
              </p>
            </div>
            <div className="mt-4 md:mt-0 flex gap-2">
              <span className="bg-orange-500/10 text-orange-400 px-5 py-2.5 rounded-full border border-orange-500/20 text-sm font-semibold tracking-wide">
                🧑‍⚕️ {dieticianName}
              </span>
            </div>
          </div>

          {/* GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
            {/* PENDING REQUESTS CARD */}
            <div className="bg-[#2a120d] rounded-[28px] border border-[#4a1f15] overflow-hidden">
              <div className="p-6 border-b border-[#4a1f15] bg-gradient-to-r from-orange-950/20 to-transparent flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-orange-400">
                    Pending Client Requests
                  </h2>
                  <p className="text-gray-400 text-xs mt-1">
                    Approve or decline consultation requests from your assigned clients.
                  </p>
                </div>
                <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs px-3 py-1 rounded-full font-bold">
                  {pendingAppointments.length} Pending
                </span>
              </div>

              <div className="divide-y divide-[#3a1d15]">
                {pendingAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition hover:bg-[#3a1d15]/10"
                  >
                    <div className="flex items-center gap-4">
                      {/* AVATAR */}
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-lg font-bold text-white shadow-md shadow-orange-500/10">
                        {appt.userName?.charAt(0) || "U"}
                      </div>

                      {/* DETAILS */}
                      <div>
                        <h3 className="text-lg font-semibold text-white">
                          {appt.userName}
                        </h3>
                        <p className="text-gray-400 text-xs mt-1">
                          <span className="text-orange-400 font-semibold">{formatDateForDisplay(appt.date)}</span>
                          {" • "}
                          <span className="text-gray-300">{appt.time}</span>
                          {" • "}
                          <span>{appt.duration}</span>
                        </p>
                        <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#4a1f15] text-orange-300 border border-[#5c2a1f]">
                          {appt.type}
                        </span>
                      </div>
                    </div>

                    {/* ACTIONS */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleAccept(appt.id)}
                        className="flex-1 sm:flex-initial bg-green-400 hover:bg-green-300 text-black font-bold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs transition active:scale-95"
                      >
                        <Check size={14} /> Accept
                      </button>
                      <button
                        onClick={() => handleReject(appt.id)}
                        className="flex-1 sm:flex-initial bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-bold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs transition active:scale-95"
                      >
                        <X size={14} /> Decline
                      </button>
                    </div>
                  </div>
                ))}
                {pendingAppointments.length === 0 && (
                  <div className="p-10 text-center text-gray-500 text-sm">
                    No pending client requests at the moment.
                  </div>
                )}
              </div>
            </div>

            {/* APPROVED SCHEDULE CARD */}
            <div className="bg-[#2a120d] rounded-[28px] border border-[#4a1f15] overflow-hidden">
              <div className="p-6 border-b border-[#4a1f15] flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">
                    Upcoming Approved Sessions
                  </h2>
                  <p className="text-gray-400 text-xs mt-1">
                    Your officially confirmed consultation schedule.
                  </p>
                </div>
                <span className="bg-green-500/20 text-green-300 border border-green-500/30 text-xs px-3 py-1 rounded-full font-bold">
                  {approvedAppointments.length} Confirmed
                </span>
              </div>

              <div className="divide-y divide-[#3a1d15]">
                {approvedAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition hover:bg-[#3a1d15]/10"
                  >
                    <div className="flex items-center gap-4">
                      {/* AVATAR */}
                      <div className="w-12 h-12 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center text-lg font-bold text-green-400">
                        {appt.userName?.charAt(0) || "U"}
                      </div>

                      {/* DETAILS */}
                      <div>
                        <h3 className="text-lg font-semibold text-white">
                          {appt.userName}
                        </h3>
                        <p className="text-gray-400 text-xs mt-1">
                          <span className="text-green-400 font-semibold">{formatDateForDisplay(appt.date)}</span>
                          {" • "}
                          <span className="text-gray-300">{appt.time}</span>
                          {" • "}
                          <span>{appt.duration}</span>
                        </p>
                        <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#3a1d15] text-green-300 border border-[#4a1f15]">
                          {appt.type}
                        </span>
                      </div>
                    </div>

                    {/* CANCEL/DELETE ACTION */}
                    <button
                      onClick={() => handleRemove(appt.id)}
                      className="bg-transparent hover:bg-red-500/10 text-gray-400 hover:text-red-400 p-2.5 rounded-xl transition flex items-center justify-center border border-transparent hover:border-red-500/20 active:scale-95"
                      title="Delete Appointment Record"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                {approvedAppointments.length === 0 && (
                  <div className="p-10 text-center text-gray-500 text-sm">
                    No approved sessions scheduled.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DieticianLayout>
  );
}

export default Schedule;