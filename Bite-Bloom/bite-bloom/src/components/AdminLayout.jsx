import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  UserCog,
  Database,
  BarChart3,
  FileText,
  Shield,
  ClipboardList,
  LogOut,
  BookOpen,
  User,
  Target,
} from "lucide-react";

function AdminLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState({
    name: "System Admin",
    email: "admin@adminbitebloom.com",
    role: "admin"
  });

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [modalName, setModalName] = useState("");
  const [modalEmail, setModalEmail] = useState("");

  useEffect(() => {
    const userStr = localStorage.getItem("bitebloom_user");
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        setCurrentUser(parsed);
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const openProfileModal = () => {
    setModalName(currentUser.name);
    setModalEmail(currentUser.email);
    setShowProfileModal(true);
  };

  const handleSaveProfile = () => {
    if (!modalName.trim()) {
      alert("Name cannot be empty!");
      return;
    }
    const updated = { ...currentUser, name: modalName, email: modalEmail };
    localStorage.setItem("bitebloom_user", JSON.stringify(updated));
    setCurrentUser(updated);
    setShowProfileModal(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("bitebloom_user");
    navigate("/");
  };

  const menuItems = [
    {
      title: "Dashboard",
      icon: <LayoutDashboard size={18} />,
      path: "/admin-dashboard",
    },

    {
      title: "Manage Users",
      icon: <Users size={18} />,
      path: "/manage-users",
    },

    {
      title: "Manage Dieticians",
      icon: <UserCog size={18} />,
      path: "/manage-dieticians",
    },

    {
      title: "Food Database",
      icon: <Database size={18} />,
      path: "/food-database",
    },

    {
      title: "Reports",
      icon: <FileText size={18} />,
      path: "/admin-reports",
    },

    {
      title: "Subscriptions",
      icon: <Shield size={18} />,
      path: "/subscriptions",
    },

    {
      title: "Activity Logs",
      icon: <ClipboardList size={18} />,
      path: "/activity-logs",
    },
    {
      title: "Manage Articles",
      icon: <BookOpen size={18} />,
      path: "/manage-articles",
    },
    {
      title: "Create Goal",
      icon: <Target size={18} />,
      path: "/admin-goals",
    },
  ];

  return (
    <div className="min-h-screen flex bg-[#120401] text-white overflow-hidden">

      {/* SIDEBAR */}
      <aside className="w-[220px] bg-[#1a0703] border-r border-[#3a1a10] fixed left-0 top-0 h-screen flex flex-col justify-between z-50">

        {/* TOP */}
        <div>

          {/* LOGO */}
          <div className="h-[74px] px-5 flex items-center border-b border-[#3a1a10]">
    

            {/* LOGO WRAPPER */}
            <div className="flex items-center gap-3">

              {/* LOGO CIRCLE */}
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 via-orange-500 to-cyan-500 flex items-center justify-center shadow-md overflow-hidden">
                <span className="text-[20px]">
                  🍃
                </span>

               
              </div>

              {/* LOGO TEXT */}
              <h1 className="text-[15px] font-extrabold tracking-wide whitespace-nowrap leading-none">
                
                <span className="text-white">
                  BITE
                </span>{" "}

                <span className="text-[#3b82f6]">
                  BLOOM
                </span>

              </h1>

            </div>

          </div>

          {/* MENU */}
          <div className="px-3 py-5 space-y-1">

            {menuItems.map((item, index) => {
              const active = location.pathname === item.path;

              return (
                <Link
                  key={index}
                  to={item.path}
                  className={`group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                    active
                      ? "bg-[#25110d] text-blue-500"
                      : "text-white hover:bg-[#25110d]"
                  }`}
                >

                  {/* ICON */}
                  <div
                    className={`transition-all duration-300 ${
                      active
                        ? "text-blue-500"
                        : "text-gray-300 group-hover:text-white"
                    }`}
                  >
                    {item.icon}
                  </div>

                  {/* TEXT */}
                  <span className="text-[14px] font-medium tracking-wide">
                    {item.title}
                  </span>

                </Link>
              );
            })}

          </div>

        </div>

        {/* BOTTOM */}
        <div className="border-t border-[#3a1a10] p-5">
          {/* ADMIN INFO */}
          <div 
            onClick={openProfileModal}
            className="flex items-center gap-3 mb-5 cursor-pointer hover:bg-[#25110d] p-2 rounded-xl -m-2 transition duration-300 group"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold shadow-md group-hover:scale-105 transition-transform">
              {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : "A"}
            </div>
            <div className="overflow-hidden">
              <h2 className="text-sm font-semibold text-white truncate group-hover:text-blue-400 transition-colors">
                {currentUser.name}
              </h2>
              <p className="text-[10px] text-gray-400 truncate">
                {currentUser.email}
              </p>
            </div>
          </div>

          {/* LOGOUT */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 text-gray-300 hover:text-orange-400 transition-all duration-300 w-full text-left mt-3"
          >
            <LogOut size={18} />
            <span className="text-[14px] font-medium">
              Logout
            </span>
          </button>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 ml-[220px] bg-[#140705] min-h-screen p-6 overflow-y-auto">
        {children}
      </main>

      {/* PROFILE EDIT MODAL */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#1c0905] border border-[#3a1a10] rounded-3xl w-full max-w-md p-6 shadow-2xl relative">
            <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
              <User className="text-blue-400" size={20} />
              Edit Admin Profile
            </h2>
            <p className="text-gray-400 text-xs mb-5">
              Update your personal details below.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  value={modalName}
                  onChange={(e) => setModalName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#2a120d] text-white border border-[#3a1a10] outline-none focus:border-blue-500 transition text-sm"
                />
              </div>
              <div>
                <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={modalEmail}
                  onChange={(e) => setModalEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#2a120d] text-white border border-[#3a1a10] outline-none focus:border-blue-500 transition text-sm"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowProfileModal(false)}
                className="flex-1 bg-[#2a120d] border border-[#3a1a10] hover:bg-[#3a1d15] text-white py-3 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProfile}
                className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white py-3 rounded-xl text-xs font-semibold transition shadow-lg shadow-blue-500/10"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminLayout;