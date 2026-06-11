import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import {
  Search,
  Plus,
  Users,
  Pencil,
  Star,
  X,
  Trash2,
} from "lucide-react";
import {
  getAdminDieticians,
  createAdminDietician,
  updateAdminDietician,
  deleteAdminDietician,
  assignPatientsToDietician,
  getAdminUsers,
} from "../services/api";

const doesSpecialtyMatchGoal = (specialty, goal) => {
  if (!specialty || !goal) return false;
  const spec = specialty.toLowerCase().trim();
  const g = goal.toLowerCase().trim();
  
  const cleanTerm = (text) => {
    return text
      .replace(/management/g, "")
      .replace(/care/g, "")
      .replace(/plan/g, "")
      .replace(/diet/g, "")
      .replace(/nutrition/g, "")
      .replace(/[-\s_]+/g, " ")
      .trim();
  };

  const cleanSpec = cleanTerm(spec);
  const cleanGoal = cleanTerm(g);

  if (!cleanSpec || !cleanGoal) return false;

  return cleanSpec.includes(cleanGoal) || cleanGoal.includes(cleanSpec);
};

const getMatchingAssignedPatients = (assignedUserIds, specialty, systemUsers) => {
  if (!assignedUserIds || assignedUserIds.length === 0) return [];
  return assignedUserIds.filter(email => {
    const user = systemUsers.find(u => u.email && u.email.toLowerCase() === email.toLowerCase());
    return user && doesSpecialtyMatchGoal(specialty, user.activeGoal);
  });
};

function ManageDieticians() {

  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDietician, setSelectedDietician] = useState(null);
  
  const [systemUsers, setSystemUsers] = useState([]);
  const [checkedPatients, setCheckedPatients] = useState({});
  const [dieticians, setDieticians] = useState([]);
  const [loading, setLoading] = useState(true);

  // New dietician form state
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newSpecialty, setNewSpecialty] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const ds = await getAdminDieticians();
      setDieticians(ds);
      
      const us = await getAdminUsers();
      setSystemUsers(us.filter(u => (!u.role || u.role.toLowerCase() === "role_user" || u.role.toLowerCase() === "user") && !u.blocked));
    } catch (e) {
      console.error("Failed to load dieticians page data", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredDieticians = dieticians.filter((dietician) => {
    const name = (dietician.name || "").toLowerCase();
    const email = (dietician.email || "").toLowerCase();
    const specialty = (dietician.specialty || "").toLowerCase();
    const query = search.toLowerCase();
    return name.includes(query) || email.includes(query) || specialty.includes(query);
  });

  const handleAssignPatients = (dietician) => {
    setSelectedDietician(dietician);
    const checked = {};
    if (dietician.assignedUserIds) {
      dietician.assignedUserIds.forEach(email => {
        checked[email] = true;
      });
    }
    setCheckedPatients(checked);
    setShowAssignModal(true);
  };

  const handleEditProfile = (dietician) => {
    setSelectedDietician(dietician);
    setNewName(dietician.name || "");
    setNewEmail(dietician.email || "");
    setNewSpecialty(dietician.specialty || "");
    setNewImageUrl(dietician.imageUrl || "");
    setShowEditModal(true);
  };

  const handleAddDietician = () => {
    setNewName("");
    setNewEmail("");
    setNewSpecialty("");
    setNewImageUrl("");
    setShowAddModal(true);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file!");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert("Image size must be less than 2MB!");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setNewImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const submitAddDietician = async () => {
    if (!newName.trim() || !newEmail.trim() || !newSpecialty.trim()) {
      alert("All fields are required!");
      return;
    }
    if (!newEmail.trim().toLowerCase().endsWith("@dieticianbitebloom.com")) {
      alert("Invalid email! Dietician email must use the @dieticianbitebloom.com domain.");
      return;
    }
    try {
      await createAdminDietician({
        name: newName.trim(),
        email: newEmail.trim(),
        specialty: newSpecialty.trim(),
        imageUrl: newImageUrl.trim(),
      });
      alert("Dietician created successfully!");
      setShowAddModal(false);
      loadData();
    } catch (e) {
      console.error(e);
      alert("Failed to create dietician: " + e.message);
    }
  };

  const submitEditDietician = async () => {
    if (!newName.trim() || !newEmail.trim() || !newSpecialty.trim()) {
      alert("All fields are required!");
      return;
    }
    if (!newEmail.trim().toLowerCase().endsWith("@dieticianbitebloom.com")) {
      alert("Invalid email! Dietician email must use the @dieticianbitebloom.com domain.");
      return;
    }
    try {
      await updateAdminDietician(selectedDietician.id, {
        name: newName.trim(),
        email: newEmail.trim(),
        specialty: newSpecialty.trim(),
        imageUrl: newImageUrl.trim(),
      });
      alert("Dietician profile updated successfully!");
      setShowEditModal(false);
      loadData();
    } catch (e) {
      console.error(e);
      alert("Failed to update dietician: " + e.message);
    }
  };

  const handleDeleteDietician = async (id) => {
    const confirmDelete = await window.customConfirm("Are you sure you want to remove this dietician from the system?");
    if (confirmDelete) {
      try {
        await deleteAdminDietician(id);
        alert("Dietician removed successfully!");
        loadData();
      } catch (e) {
        console.error(e);
        alert("Failed to delete dietician: " + e.message);
      }
    }
  };

  const submitPatientAssignments = async () => {
    const visibleUsers = systemUsers.filter(user =>
      doesSpecialtyMatchGoal(selectedDietician.specialty, user.activeGoal)
    );
    const visibleEmails = visibleUsers.map(u => u.email);

    // Keep existing assignments for users that aren't visible (different goals)
    const previouslyAssignedNotVisible = (selectedDietician.assignedUserIds || []).filter(
      email => !visibleEmails.includes(email)
    );

    // Get checked users from the visible list
    const checkedVisible = Object.keys(checkedPatients).filter(
      email => checkedPatients[email] && visibleEmails.includes(email)
    );

    const finalAssignedEmails = [...previouslyAssignedNotVisible, ...checkedVisible];

    try {
      await assignPatientsToDietician(selectedDietician.id, finalAssignedEmails);
      alert("Patient assignments updated successfully!");
      setShowAssignModal(false);
      loadData();
    } catch (e) {
      console.error(e);
      alert("Failed to assign patients: " + e.message);
    }
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#140705] text-white px-5 py-4">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h1 className="text-[42px] font-bold leading-tight">
              Manage Dieticians
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              Manage all registered dieticians and nutrition experts.
            </p>
          </div>

          {/* ADD BUTTON */}
          <button
            onClick={handleAddDietician}
            className="mt-5 md:mt-0 flex items-center gap-2 bg-blue-500 hover:bg-blue-600 transition-all duration-300 px-7 py-4 rounded-3xl text-lg font-semibold shadow-xl"
          >
            <Plus className="w-5 h-5" />
            Add Dietician
          </button>
        </div>

        {/* SEARCH */}
        <div className="relative w-full md:w-[390px] mb-6">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search dieticians..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#22100d] border border-[#3d1e18] rounded-3xl py-4 pl-14 pr-5 text-lg text-white placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition-all duration-300"
          />
        </div>

        {/* LOADING INDICATOR */}
        {loading && (
          <div className="text-center py-20 text-gray-400">Loading dieticians database...</div>
        )}

        {/* DIETICIANS GRID */}
        {!loading && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {filteredDieticians.map((dietician) => (
              <div
                key={dietician.id}
                className="relative rounded-[32px] overflow-hidden border border-[#3d1e18] shadow-2xl"
              >
                {/* BACKGROUND IMAGE */}
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: `url(${dietician.imageUrl || "https://images.unsplash.com/photo-1594824476967-48c8b964273f?q=80&w=1200"})`,
                  }}
                />

                {/* OVERLAY */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-[#1a0b08]/75 to-[#1a0b08]" />

                {/* CONTENT */}
                <div className="relative z-10 p-5">
                  {/* TOP */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl">
                        {(dietician.name || "D").charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h2 className="text-[22px] font-bold text-white">
                          {dietician.name}
                        </h2>
                        <p className="text-sm text-gray-300">
                          {dietician.email}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* STATS */}
                  <div className="grid grid-cols-3 gap-4 mt-6">
                    {/* SPECIALTY */}
                    <div className="bg-[#2a140f]/90 border border-[#3d1e18] rounded-3xl p-5 text-center">
                      <p className="text-gray-400 text-xs mb-2">Specialty</p>
                      <h3 className="text-[14px] font-semibold truncate" title={dietician.specialty}>
                        {dietician.specialty}
                      </h3>
                    </div>

                    {/* CLIENTS */}
                    <div className="bg-[#2a140f]/90 border border-[#3d1e18] rounded-3xl p-5 text-center">
                      <p className="text-gray-400 text-xs mb-2">Clients</p>
                      <h3 className="text-lg font-semibold">
                        {getMatchingAssignedPatients(dietician.assignedUserIds, dietician.specialty, systemUsers).length}
                      </h3>
                    </div>

                    {/* RATING */}
                    <div className="bg-[#2a140f]/90 border border-[#3d1e18] rounded-3xl p-5 text-center">
                      <p className="text-gray-400 text-xs mb-2">Rating</p>
                      <div className="flex items-center justify-center gap-1">
                        {dietician.clientRatings && dietician.clientRatings.length > 0 ? (
                          <>
                            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                            <h3 className="text-lg font-semibold text-yellow-400">
                              {(dietician.rating || 0).toFixed(1)}
                            </h3>
                          </>
                        ) : (
                          <h3 className="text-sm font-semibold text-gray-400 py-0.5">
                            Not Rated
                          </h3>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ASSIGNED PATIENTS LIST */}
                  <div className="mt-5 p-4 bg-[#230f0b] border border-[#3d1e18] rounded-2xl">
                    <p className="text-xs text-orange-400 font-bold uppercase tracking-wider mb-1">
                      Assigned Patients:
                    </p>
                    <p className="text-xs text-gray-300 truncate">
                      {(() => {
                        const matching = getMatchingAssignedPatients(dietician.assignedUserIds, dietician.specialty, systemUsers);
                        return matching.length > 0 ? matching.join(", ") : "No patients assigned";
                      })()}
                    </p>
                  </div>

                  {/* BUTTONS */}
                  <div className="grid grid-cols-3 gap-4 mt-5">
                    {/* ASSIGN */}
                    <button
                      onClick={() => handleAssignPatients(dietician)}
                      className="flex items-center justify-center gap-1.5 bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 transition-all duration-300 py-3.5 rounded-3xl text-blue-400 text-sm font-semibold col-span-1"
                    >
                      <Users className="w-4.5 h-4.5" />
                      Assign
                    </button>

                    {/* EDIT */}
                    <button
                      onClick={() => handleEditProfile(dietician)}
                      className="flex items-center justify-center gap-1.5 bg-[#2a140f]/90 border border-[#3d1e18] hover:bg-[#382019] transition-all duration-300 py-3.5 rounded-3xl text-gray-300 text-sm font-semibold col-span-1"
                    >
                      <Pencil className="w-4.5 h-4.5" />
                      Edit
                    </button>

                    {/* DELETE */}
                    <button
                      onClick={() => handleDeleteDietician(dietician.id)}
                      className="flex items-center justify-center gap-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all duration-300 py-3.5 rounded-3xl text-red-400 text-sm font-semibold col-span-1"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredDieticians.length === 0 && (
              <div className="col-span-2 text-center text-gray-500 py-10">No matching dieticians found.</div>
            )}
          </div>
        )}

        {/* ADD DIETICIAN MODAL */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-[#1d0b08] border border-[#3d1e18] rounded-3xl p-8 w-[420px]">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Add Dietician</h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X />
                </button>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Dietician Name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white text-sm"
                />

                <input
                  type="email"
                  placeholder="Email Address"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white text-sm"
                />

                <input
                  type="text"
                  placeholder="Specialty"
                  value={newSpecialty}
                  onChange={(e) => setNewSpecialty(e.target.value)}
                  className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white text-sm"
                />

                <div className="flex items-center gap-4 bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-[#1d0b08] border border-[#43211a] flex-shrink-0 flex items-center justify-center">
                    {newImageUrl ? (
                      <img src={newImageUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-gray-500 text-[10px] font-semibold uppercase">No Image</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="inline-block bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl cursor-pointer transition active:scale-95">
                      Upload Picture
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                    {newImageUrl && (
                      <button
                        type="button"
                        onClick={() => setNewImageUrl("")}
                        className="ml-3 text-xs text-red-400 hover:text-red-300 font-bold uppercase"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <button
                  onClick={submitAddDietician}
                  className="w-full bg-blue-500 hover:bg-blue-600 py-3 rounded-2xl font-semibold transition-all duration-300 text-sm"
                >
                  Save Dietician
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ASSIGN PATIENTS MODAL */}
        {showAssignModal && selectedDietician && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-[#1c0905] border border-[#3a1a10] rounded-3xl p-6 w-full max-w-md shadow-2xl relative">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold">Assign Patients</h2>
                <button
                  onClick={() => setShowAssignModal(false)}
                  className="text-gray-400 hover:text-white p-1"
                >
                  <X />
                </button>
              </div>

              <p className="text-gray-300 mb-4 text-sm">
                Assign patients to{" "}
                <span className="text-blue-400 font-semibold">
                  {selectedDietician.name}
                </span>
              </p>

              <div className="bg-[#24110d] border border-[#3a1a10] rounded-2xl p-4 max-h-[220px] overflow-y-auto space-y-2 mb-5">
                {(() => {
                  const visibleUsers = systemUsers.filter(user =>
                    doesSpecialtyMatchGoal(selectedDietician.specialty, user.activeGoal)
                  );
                  if (visibleUsers.length === 0) {
                    return (
                      <p className="text-xs text-gray-400 text-center py-4">
                        No users have chosen a goal matching this dietician's specialty ({selectedDietician.specialty}).
                      </p>
                    );
                  }
                  return visibleUsers.map((user) => {
                    const isChecked = checkedPatients[user.email] || false;
                    return (
                      <label
                        key={user.id}
                        className="flex items-center gap-3 cursor-pointer p-2 rounded-xl hover:bg-[#341913] transition"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            setCheckedPatients({
                              ...checkedPatients,
                              [user.email]: e.target.checked
                            });
                          }}
                          className="w-4.5 h-4.5 rounded border-[#5a2c1f] text-blue-500 bg-[#2a120d] focus:ring-0 focus:ring-offset-0"
                        />
                        <div>
                          <p className="text-sm font-semibold text-white">{user.username || user.name}</p>
                          <p className="text-[10px] text-gray-400">{user.email} (Goal: {user.activeGoal})</p>
                        </div>
                      </label>
                    );
                  });
                })()}
              </div>


              <button
                onClick={submitPatientAssignments}
                className="w-full bg-blue-500 hover:bg-blue-600 py-3.5 rounded-2xl font-bold uppercase tracking-wider text-xs shadow-lg transition duration-300"
              >
                Save Patient Assignments
              </button>
            </div>
          </div>
        )}

        {/* EDIT PROFILE MODAL */}
        {showEditModal && selectedDietician && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-[#1d0b08] border border-[#3d1e18] rounded-3xl p-8 w-[450px]">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Edit Profile</h2>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X />
                </button>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Dietician Name"
                  className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white text-sm"
                />

                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white text-sm"
                />

                <input
                  type="text"
                  value={newSpecialty}
                  onChange={(e) => setNewSpecialty(e.target.value)}
                  placeholder="Specialty"
                  className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3 outline-none text-white text-sm"
                />

                <div className="flex items-center gap-4 bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-[#1d0b08] border border-[#43211a] flex-shrink-0 flex items-center justify-center">
                    {newImageUrl ? (
                      <img src={newImageUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-gray-500 text-[10px] font-semibold uppercase">No Image</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="inline-block bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl cursor-pointer transition active:scale-95">
                      Upload Picture
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                    {newImageUrl && (
                      <button
                        type="button"
                        onClick={() => setNewImageUrl("")}
                        className="ml-3 text-xs text-red-400 hover:text-red-300 font-bold uppercase"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <button
                  onClick={submitEditDietician}
                  className="w-full bg-blue-500 hover:bg-blue-600 py-3 rounded-2xl font-semibold transition-all duration-300 text-sm"
                >
                  Update Profile
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default ManageDieticians;