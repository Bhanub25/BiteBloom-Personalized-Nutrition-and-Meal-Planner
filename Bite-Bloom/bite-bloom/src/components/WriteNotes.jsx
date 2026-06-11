import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getCommonUsers, createConsultationNote, getDieticianDashboard } from "../services/api";
import { Editor } from "@tinymce/tinymce-react";

function WriteNotes() {
  const navigate = useNavigate();

  const [note, setNote] = useState("");
  const [clients, setClients] = useState([]);
  const [selectedClientEmail, setSelectedClientEmail] = useState("");
  const [selectedClientName, setSelectedClientName] = useState("");
  const [sessionType, setSessionType] = useState("Follow-up");
  const [sessionDate, setSessionDate] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    // Determine current date
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    setSessionDate(`${yyyy}-${mm}-${dd}`);

    const loggedUserStr = localStorage.getItem("bitebloom_user");
    if (loggedUserStr) {
      try {
        const loggedUser = JSON.parse(loggedUserStr);
        setCurrentUser(loggedUser);
      } catch (e) {}
    }

    const loadClients = async () => {
      try {
        const dash = await getDieticianDashboard();
        const assignedEmails = dash?.profile?.assignedUserIds || [];
        const users = await getCommonUsers();
        
        // Filter for assigned users only
        const userList = users.filter(
          (u) => (!u.role || u.role.toLowerCase() === "role_user" || u.role.toLowerCase() === "user") &&
                 assignedEmails.includes(u.email)
        );
        setClients(userList);
        
        const tempClient = localStorage.getItem("bitebloom_temp_selected_client");
        const foundTemp = userList.find(c => (c.username || c.name) === tempClient);
        if (foundTemp) {
          setSelectedClientEmail(foundTemp.email);
          setSelectedClientName(foundTemp.username || foundTemp.name);
          localStorage.removeItem("bitebloom_temp_selected_client");
        } else if (userList.length > 0) {
          setSelectedClientEmail(userList[0].email);
          setSelectedClientName(userList[0].username || userList[0].name);
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadClients();
  }, []);

  const handleClientChange = (email) => {
    setSelectedClientEmail(email);
    const clientObj = clients.find(c => c.email === email);
    if (clientObj) {
      setSelectedClientName(clientObj.username || clientObj.name);
    }
  };

  const handleSave = async () => {
    if (!note.trim()) {
      alert("Please enter note text");
      return;
    }

    try {
      const payload = {
        dieticianId: currentUser ? (currentUser.id || currentUser.userId) : "sarah_mitchell",
        clientEmail: selectedClientEmail,
        clientName: selectedClientName,
        type: sessionType,
        note: note,
        date: sessionDate, // LocalDate string YYYY-MM-DD
      };

      await createConsultationNote(payload);
      alert("Note Saved Successfully to Database!");
      navigate("/consultation-notes");
    } catch (e) {
      console.error(e);
      alert("Failed to save consultation note: " + e.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#140502] text-white p-10 animate-fadeIn">
      <div className="max-w-4xl mx-auto bg-[#24110d] border border-[#3a1d15] rounded-3xl p-8 shadow-2xl">
        <h1 className="text-4xl font-bold mb-2">Write Consultation Note</h1>
        <p className="text-gray-400 mb-8">Document and save a session note for one of your assigned connected clients.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {/* CLIENT SELECT */}
          <div>
            <label className="text-xs text-gray-300 block mb-2 font-semibold uppercase tracking-wider">
              Target Roster Client
            </label>
            <select
              value={selectedClientEmail}
              onChange={(e) => handleClientChange(e.target.value)}
              className="w-full bg-[#2b1611] border border-[#4a261d] rounded-xl px-4 py-3 outline-none text-white focus:border-green-500 transition text-sm cursor-pointer"
            >
              {clients.map((c, i) => (
                <option key={i} value={c.email}>
                  {c.username || c.name} ({c.email})
                </option>
              ))}
              {clients.length === 0 && <option value="">No patients assigned</option>}
            </select>
          </div>

          {/* SESSION TYPE */}
          <div>
            <label className="text-xs text-gray-300 block mb-2 font-semibold uppercase tracking-wider">
              Session Type
            </label>
            <select
              value={sessionType}
              onChange={(e) => setSessionType(e.target.value)}
              className="w-full bg-[#2b1611] border border-[#4a261d] rounded-xl px-4 py-3 outline-none text-white focus:border-green-500 transition text-sm cursor-pointer"
            >
              <option value="Follow-up">Follow-up</option>
              <option value="Progress">Progress</option>
              <option value="Medical">Medical</option>
              <option value="General">General</option>
            </select>
          </div>

          {/* DATE PICKER */}
          <div>
            <label className="text-xs text-gray-300 block mb-2 font-semibold uppercase tracking-wider">
              Session Date
            </label>
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="w-full bg-[#2b1611] border border-[#4a261d] rounded-xl px-4 py-3 outline-none text-white focus:border-green-500 transition text-sm"
            />
          </div>
        </div>

        {/* NOTE CONTENT */}
        <div className="mb-6">
          <label className="text-xs text-gray-300 block mb-2 font-semibold uppercase tracking-wider">
            Consultation Details & Recommendations
          </label>
          <div className="rounded-2xl overflow-hidden border border-[#4a261d]">
            <Editor
              tinymceScriptSrc="/tinymce/tinymce.min.js"
              value={note}
              onEditorChange={(newNote) => setNote(newNote)}
              init={{
                height: 350,
                menubar: false,
                branding: false,
                promotion: false,
                skin: "oxide-dark",
                content_css: "dark",
                plugins: [
                  "advlist autolink lists link image charmap print preview anchor",
                  "searchreplace visualblocks code fullscreen",
                  "insertdatetime media table paste code help wordcount"
                ],
                toolbar: "undo redo | formatselect | bold italic backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | removeformat | help",
                content_style: "body { font-family:Inter,Helvetica,Arial,sans-serif; font-size:14px; background-color: #2b1611; color: #fff; }"
              }}
            />
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleSave}
            className="bg-green-600 hover:bg-green-700 transition px-8 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-green-500/10 active:scale-95"
          >
            Save Note to Logs
          </button>

          <button
            onClick={() => navigate("/consultation-notes")}
            className="bg-[#3a1d15] hover:bg-[#4a261d] transition px-8 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default WriteNotes;