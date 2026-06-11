import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DieticianLayout from "./DieticianLayout";

import {
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { getConsultationNotes, deleteConsultationNote, getCommonUsers, getChatHistory, getDieticianDashboard } from "../services/api";

function ConsultationNotes() {
  const navigate = useNavigate();

  /* NOTES STATE */
  const [notes, setNotes] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotesAndSchedules = async () => {
    try {
      setLoading(true);
      const data = await getConsultationNotes();
      setNotes(data);

      const dash = await getDieticianDashboard();
      if (dash && dash.profile) {
        const dieticianId = dash.profile.id;
        const allAppts = dash.appointments || [];
        
        const now = new Date();
        // Filter and map actual appointments for this specific dietitian from the database
        const realSchedule = allAppts
          .filter(appt => {
            if (String(appt.dieticianId) !== String(dieticianId)) return false;
            if (!appt.appointmentDate) return true;
            const apptTime = new Date(appt.appointmentDate);
            const cutoffTime = new Date(apptTime.getTime() + 15 * 60 * 1000);
            return now <= cutoffTime;
          })
          .sort((a, b) => new Date(a.appointmentDate) - new Date(b.appointmentDate))
          .map(appt => {
            let dateStr = "N/A";
            try {
              if (appt.appointmentDate) {
                const d = new Date(appt.appointmentDate);
                dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + 
                          " • " + 
                          d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
              }
            } catch (e) {
              dateStr = appt.appointmentDate || "N/A";
            }
            
            return {
              name: appt.username || "Client",
              time: dateStr,
              type: appt.reason || "Consultation",
              status: appt.status || "PENDING"
            };
          });
          
        setSchedules(realSchedule);
      }
    } catch (e) {
      console.error("Failed to load dietician consultation notes and schedules", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotesAndSchedules();
  }, []);

  /* ADD NOTE */
  const handleAddNote = () => {
    navigate("/write-notes");
  };

  /* DELETE NOTE */
  const handleDeleteNote = async (id) => {
    const confirmDelete = await window.customConfirm("Are you sure you want to delete this consultation note?");
    if (!confirmDelete) return;
    try {
      await deleteConsultationNote(id);
      alert("Note deleted successfully!");
      loadNotesAndSchedules();
    } catch (e) {
      console.error(e);
      alert("Failed to delete note: " + e.message);
    }
  };

  const getColorClass = (type) => {
    const t = String(type).toLowerCase();
    if (t.includes("follow")) return "bg-orange-500/20 text-orange-400";
    if (t.includes("progress")) return "bg-green-500/20 text-green-400";
    if (t.includes("medical")) return "bg-red-500/20 text-red-400";
    return "bg-blue-500/20 text-blue-400";
  };

  return (
    <DieticianLayout>
      {/* MAIN CONTENT */}
      <div className="flex-1 p-6 overflow-y-auto bg-[#140502] text-white min-h-screen">
        {/* TOP BAR */}
        <div className="flex items-center justify-between mb-8 animate-fadeIn">
          <h1 className="text-4xl font-bold">Consultation Notes</h1>
          <button
            onClick={handleAddNote}
            className="bg-green-500 hover:bg-green-600 transition px-6 py-3 rounded-2xl flex items-center gap-2 font-semibold shadow-lg shadow-green-500/10 active:scale-95"
          >
            <Plus size={18} /> Add Note
          </button>
        </div>

        {/* CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* NOTES LIST */}
          <div className="lg:col-span-2 space-y-4">
            {notes.map((note) => (
              <div
                key={note.id}
                className="bg-[#24110d] border border-[#3a1d15] rounded-2xl p-5 hover:border-green-400/30 transition duration-300"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 mr-4">
                    <div className="flex items-center gap-3 mb-3 flex-wrap">
                      <h2 className="font-bold text-lg">{note.clientName || note.clientEmail}</h2>
                      <span className={`text-xs px-3 py-1 rounded-full ${getColorClass(note.type)}`}>
                        {note.type}
                      </span>
                    </div>
                    <div 
                      className="text-gray-300 leading-relaxed text-sm rich-text"
                      dangerouslySetInnerHTML={{ __html: note.note }}
                    />
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    <p className="text-gray-400 text-xs whitespace-nowrap">
                      {note.date ? new Date(note.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : ""}
                    </p>
                    {/* EDIT & DELETE BUTTONS */}
                    <div className="flex gap-2.5">
                      <button
                        onClick={() => {
                          localStorage.setItem("bitebloom_temp_selected_client", note.clientName);
                          navigate("/write-notes");
                        }}
                        className="text-gray-400 hover:text-green-400 transition"
                        title="Rewrite Note"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="text-gray-400 hover:text-red-400 transition"
                        title="Delete Note"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {notes.length === 0 && (
              <div className="text-center py-20 text-gray-500 text-sm">
                No consultation notes recorded yet. Write your first note above!
              </div>
            )}
          </div>

          {/* UPCOMING SCHEDULE */}
          <div className="bg-[#24110d] border border-[#3a1d15] rounded-2xl p-5 h-fit">
            <h2 className="text-2xl font-semibold mb-6">Upcoming Schedule</h2>
            <div className="space-y-4">
              {schedules.map((item, index) => (
                <div
                  key={index}
                  className="bg-[#2b1611] border border-[#4a261d] rounded-xl p-4 transition-all duration-300 hover:border-green-500/20"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-sm">{item.name}</h3>
                    <div className="flex items-center gap-1.5">
                      <span className="bg-green-500/10 text-green-400 text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
                        {item.type}
                      </span>
                      <span className={`text-[9px] px-2 py-0.5 rounded-md font-extrabold uppercase tracking-wider ${
                        String(item.status).toLowerCase() === "approved" 
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                          : "bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse"
                      }`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400">{item.time}</p>
                </div>
              ))}
              {schedules.length === 0 && (
                <div className="text-center py-10 text-gray-500 text-xs">
                  No upcoming scheduled consultations.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DieticianLayout>
  );
}

export default ConsultationNotes;