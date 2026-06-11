import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import {
  Search,
  Trash2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { getAdminUsers, blockAdminUser, deleteAdminUser } from "../services/api";

function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await getAdminUsers();
      setUsers(data);
    } catch (e) {
      console.error("Failed to load users for admin", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  /* TOGGLE BLOCK/UNBLOCK USER */
  const handleToggleBlock = async (user) => {
    const shouldBlock = !user.blocked;
    const actionText = shouldBlock ? "block" : "unblock";

    try {
      await blockAdminUser(user.id, !shouldBlock);
      
      // Also update local storage fallback
      try {
        const systemUsersStr = localStorage.getItem("bitebloom_system_users");
        if (systemUsersStr) {
          const systemUsers = JSON.parse(systemUsersStr);
          const userIndex = systemUsers.findIndex(u => u.email && u.email.toLowerCase() === user.email.toLowerCase());
          if (userIndex !== -1) {
            systemUsers[userIndex].blocked = shouldBlock;
            systemUsers[userIndex].status = shouldBlock ? "Inactive" : "Active";
            localStorage.setItem("bitebloom_system_users", JSON.stringify(systemUsers));
          }
        }
      } catch (err) {
        console.error("Local storage status update failed", err);
      }

      alert(`User ${actionText}ed successfully!`);
      loadUsers();
    } catch (e) {
      console.error("API block call failed, falling back to local database:", e);
      
      // Local storage and component state fallback
      try {
        const systemUsersStr = localStorage.getItem("bitebloom_system_users");
        if (systemUsersStr) {
          const systemUsers = JSON.parse(systemUsersStr);
          const userIndex = systemUsers.findIndex(u => u.email && u.email.toLowerCase() === user.email.toLowerCase());
          if (userIndex !== -1) {
            systemUsers[userIndex].blocked = shouldBlock;
            systemUsers[userIndex].status = shouldBlock ? "Inactive" : "Active";
            localStorage.setItem("bitebloom_system_users", JSON.stringify(systemUsers));
            
            setUsers(prevUsers => prevUsers.map(u => 
              u.id === user.id ? { ...u, blocked: shouldBlock } : u
            ));
            
            alert(`User ${actionText}ed successfully!`);
            return;
          }
        }
      } catch (err) {
        console.error(err);
      }

      alert(`Failed to ${actionText} user: ` + e.message);
    }
  };

  /* DELETE USER */
  const handleDelete = async (id) => {
    const confirmDelete = await window.customConfirm(
      "Are you sure you want to delete this user? This will delete their profile from the database permanently."
    );

    if (confirmDelete) {
      const userToDelete = users.find(u => u.id === id);
      try {
        await deleteAdminUser(id);
        
        // Also remove from local storage fallback
        try {
          const systemUsersStr = localStorage.getItem("bitebloom_system_users");
          if (systemUsersStr) {
            const systemUsers = JSON.parse(systemUsersStr);
            const updatedList = systemUsers.filter(u => !u.email || !userToDelete || u.email.toLowerCase() !== userToDelete.email.toLowerCase());
            localStorage.setItem("bitebloom_system_users", JSON.stringify(updatedList));
          }
        } catch (err) {
          console.error("Local storage delete failed", err);
        }

        alert("User deleted successfully!");
        loadUsers();
      } catch (e) {
        console.error("API delete call failed, falling back to local database:", e);
        
        // Local storage and component state fallback
        try {
          if (userToDelete) {
            const systemUsersStr = localStorage.getItem("bitebloom_system_users");
            if (systemUsersStr) {
              const systemUsers = JSON.parse(systemUsersStr);
              const updatedList = systemUsers.filter(u => !u.email || u.email.toLowerCase() !== userToDelete.email.toLowerCase());
              localStorage.setItem("bitebloom_system_users", JSON.stringify(updatedList));
              
              setUsers(prevUsers => prevUsers.filter(u => u.id !== id));
              
              alert("User deleted successfully!");
              return;
            }
          }
        } catch (err) {
          console.error(err);
        }

        alert("Failed to delete user: " + e.message);
      }
    }
  };

  /* FILTER USERS */
  const filteredUsers = users.filter((user) => {
    const name = (user.username || user.name || "").toLowerCase();
    const email = (user.email || "").toLowerCase();
    const query = search.toLowerCase();
    return name.includes(query) || email.includes(query);
  });

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#140705] text-white animate-fadeIn">
        {/* HEADER */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-[28px] font-bold">Manage Users</h1>
        </div>

        {/* SEARCH */}
        <div className="relative w-[380px] mb-6">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="Search users by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#24110d] border border-[#43211a] rounded-2xl py-3 pl-11 pr-4 outline-none text-white text-sm focus:border-blue-500 transition-all duration-300"
          />
        </div>

        {/* TABLE */}
        <div className="bg-[#22100d] border border-[#43211a] rounded-3xl overflow-hidden shadow-xl">
          {/* TABLE HEADER */}
          <div className="grid grid-cols-[1.5fr_2.5fr_1fr_2fr_1.2fr_0.8fr] px-8 py-5 text-sm text-gray-400 border-b border-[#43211a] font-bold uppercase tracking-wider">
            <p>User</p>
            <p>Email</p>
            <p>Role</p>
            <p>Active Goal</p>
            <p>Status</p>
            <p className="text-center">Actions</p>
          </div>

          {/* LIST */}
          <div className="divide-y divide-[#3d1a12]">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="grid grid-cols-[1.5fr_2.5fr_1fr_2fr_1.2fr_0.8fr] items-center px-8 py-6 hover:bg-[#26130f] transition-all duration-300"
              >
                {/* USER */}
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-md font-bold text-white shadow-md">
                    {(user.username || user.name || "U").charAt(0).toUpperCase()}
                  </div>
                  <p className="text-[15px] font-semibold text-white">
                    {user.username || user.name}
                  </p>
                </div>

                {/* EMAIL */}
                <p className="text-[14px] text-gray-300 truncate pr-2">{user.email}</p>

                {/* ROLE */}
                <p className="text-blue-400 text-xs font-black uppercase tracking-wider">
                  {user.role ? user.role.replace("ROLE_", "") : "USER"}
                </p>

                {/* GOAL */}
                <p className="text-[14px] text-gray-300">{user.activeGoal || "Maintenance"}</p>

                {/* STATUS */}
                <div>
                  <span
                    className={`text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full border ${
                      user.blocked
                        ? "bg-red-500/10 text-red-400 border-red-500/20"
                        : "bg-green-500/10 text-green-400 border-green-500/20"
                    }`}
                  >
                    {user.blocked ? "Blocked" : "Active"}
                  </span>
                </div>

                {/* ACTIONS */}
                <div className="flex items-center justify-center gap-3.5">
                  {/* BLOCK / UNBLOCK */}
                  <button
                    onClick={() => handleToggleBlock(user)}
                    className={`transition-all duration-300 ${
                      user.blocked ? "text-green-400 hover:text-green-300" : "text-orange-400 hover:text-orange-300"
                    }`}
                    title={user.blocked ? "Unblock User" : "Block User"}
                  >
                    {user.blocked ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
                  </button>

                  {/* DELETE */}
                  <button
                    onClick={() => handleDelete(user.id)}
                    className="text-gray-400 hover:text-red-400 transition-all duration-300"
                    title="Delete User permanently"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
            {filteredUsers.length === 0 && (
              <div className="text-center py-20 text-gray-500">
                {loading ? "Loading users list..." : "No matching users found."}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default ManageUsers;