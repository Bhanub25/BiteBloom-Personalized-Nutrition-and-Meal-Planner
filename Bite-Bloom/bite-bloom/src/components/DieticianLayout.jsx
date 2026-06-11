import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  UtensilsCrossed,
  BarChart3,
  ClipboardList,
  CalendarDays,
  LogOut,
  MessageSquare,
  User,
  Star,
} from "lucide-react";
import { getDieticianDashboard } from "../services/api";

function DieticianLayout({ children }) {

  const location = useLocation();
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState({
    name: "Dr. Sarah Mitchell",
    email: "sarah@dieticianbitebloom.com",
    role: "dietician",
  });

  const [dieticianProfile, setDieticianProfile] = useState(null);

  const [showProfileModal, setShowProfileModal] =
    useState(false);

  const [modalName, setModalName] =
    useState("");

  const [modalEmail, setModalEmail] =
    useState("");

  const [unreadCount, setUnreadCount] =
    useState(0);

  useEffect(() => {

    const userStr =
      localStorage.getItem("bitebloom_user");

    if (userStr) {

      try {

        const parsed = JSON.parse(userStr);

        setCurrentUser(parsed);

      } catch (e) {

        console.error(e);

      }

    }

    async function fetchProfile() {
      try {
        const data = await getDieticianDashboard();
        if (data && data.profile) {
          setDieticianProfile(data.profile);
        }
      } catch (err) {
        console.error("Failed to load dietician profile in layout", err);
      }
    }
    fetchProfile();

  }, []);

  useEffect(() => {

    const checkUnread = () => {

      let count = 0;

      for (
        let i = 0;
        i < localStorage.length;
        i++
      ) {

        const key = localStorage.key(i);

        if (
          key &&
          key.startsWith("bitebloom_chat_")
        ) {

          try {

            const chatStr =
              localStorage.getItem(key);

            if (chatStr) {

              const chat =
                JSON.parse(chatStr);

              count += chat.filter(
                (m) =>
                  m.sender === "user" &&
                  !m.read
              ).length;

            }

          } catch (e) {

            console.error(e);

          }

        }

      }

      setUnreadCount(count);

    };

    checkUnread();

    const interval =
      setInterval(checkUnread, 10000);

    return () =>
      clearInterval(interval);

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

    const updated = {
      ...currentUser,
      name: modalName,
      email: modalEmail,
    };

    localStorage.setItem(
      "bitebloom_user",
      JSON.stringify(updated)
    );

    setCurrentUser(updated);
    if (dieticianProfile) {
      setDieticianProfile({
        ...dieticianProfile,
        name: modalName,
        email: modalEmail,
      });
    }

    setShowProfileModal(false);

  };

  const handleLogout = () => {

    localStorage.removeItem(
      "bitebloom_user"
    );

    navigate("/");

  };

  const activeMenu =
    "flex items-center gap-3 px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 transition duration-300";

  const normalMenu =
    "flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[#2a120d] transition duration-300 text-white";

  return (

    <div className="flex bg-[#140502] text-white min-h-screen">

      {/* SIDEBAR */}
      <aside className="w-[235px] bg-[#1a0703] border-r border-[#32120c] fixed left-0 top-0 h-screen flex flex-col justify-between z-[9999]">

        {/* TOP */}
        <div>

          {/* LOGO */}
          <div className="h-[72px] px-5 flex items-center border-b border-[#32120c]">

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 via-orange-400 to-orange-600 flex items-center justify-center shadow-lg">

                🍃

              </div>

              <h1 className="text-[17px] font-extrabold tracking-wide whitespace-nowrap">

                <span className="text-white">
                  BITE
                </span>{" "}

                <span className="text-green-400">
                  BLOOM
                </span>

              </h1>

            </div>

          </div>

          {/* MENU */}
          <nav className="flex flex-col gap-2 px-3 py-4">

            <Link
              to="/dietician-dashboard"
              className={
                location.pathname ===
                "/dietician-dashboard"
                  ? activeMenu
                  : normalMenu
              }
            >
              <LayoutDashboard size={18} />
              Dashboard
            </Link>

            <Link
              to="/assigned-clients"
              className={
                location.pathname ===
                "/assigned-clients"
                  ? activeMenu
                  : normalMenu
              }
            >
              <Users size={18} />
              Assigned Clients
            </Link>

            <Link
              to="/create-meal-plan"
              className={
                location.pathname ===
                "/create-meal-plan"
                  ? activeMenu
                  : normalMenu
              }
            >
              <UtensilsCrossed size={18} />
              Create Meal Plan
            </Link>

            <Link
              to="/progress-analytics"
              className={
                location.pathname ===
                "/progress-analytics"
                  ? activeMenu
                  : normalMenu
              }
            >
              <BarChart3 size={18} />
              Progress Analytics
            </Link>

            <Link
              to="/consultation-notes"
              className={
                location.pathname ===
                "/consultation-notes"
                  ? activeMenu
                  : normalMenu
              }
            >
              <ClipboardList size={18} />
              Consultation Notes
            </Link>

            <Link
              to="/schedule"
              className={
                location.pathname ===
                "/schedule"
                  ? activeMenu
                  : normalMenu
              }
            >
              <CalendarDays size={18} />
              Schedule
            </Link>

            <Link
              to="/dietician-chat"
              className={
                location.pathname ===
                "/dietician-chat"
                  ? activeMenu
                  : normalMenu
              }
            >
              <MessageSquare size={18} />

              <span className="flex-1">
                Chat
              </span>

              {unreadCount > 0 && (
                <span className="bg-green-500 text-white text-[10px] px-2 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </Link>

          </nav>

        </div>

        {/* PROFILE */}
        <div className="border-t border-[#32120c] p-5">

          <div
            onClick={openProfileModal}
            className="flex items-center gap-3 mb-4 cursor-pointer hover:bg-[#2a120d] p-2 rounded-xl transition"
          >
            {dieticianProfile?.imageUrl ? (
              <img
                src={dieticianProfile.imageUrl}
                alt={currentUser.name}
                className="w-10 h-10 rounded-full object-cover border border-orange-500/30"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-green-700 flex items-center justify-center font-bold text-white">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="overflow-hidden">

              <p className="font-semibold text-sm truncate">

                {currentUser.name}

              </p>

              <p className="text-[10px] text-gray-400 truncate">

                {currentUser.email}

              </p>

            </div>

          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 text-sm hover:text-red-400 transition"
          >

            <LogOut size={18} />

            Logout

          </button>

        </div>

      </aside>

      {/* PAGE CONTENT */}
      <main className="flex-1 ml-[235px] min-h-screen bg-[#140705] p-6 relative z-0 overflow-x-hidden">

        {children}

      </main>

      {/* MODAL */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10000] p-4 backdrop-blur-sm">
          <div className="bg-[#1c0905] border border-[#4d2316] rounded-[32px] w-full max-w-md p-6 shadow-2xl relative overflow-hidden animate-fadeIn">
            {/* Background design elements */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl -z-10" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-green-500/5 rounded-full blur-3xl -z-10" />

            <h2 className="text-xl font-bold mb-6 text-center tracking-wide border-b border-[#4d2316] pb-3 text-white">
              Profile Details
            </h2>

            {/* Profile Image & Rating Area */}
            <div className="flex flex-col items-center text-center mb-6">
              {dieticianProfile?.imageUrl ? (
                <img
                  src={dieticianProfile.imageUrl}
                  alt={currentUser.name}
                  className="w-24 h-24 rounded-full object-cover border-2 border-orange-500 shadow-xl shadow-orange-950/20 mb-3"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green-400 to-green-700 flex items-center justify-center text-4xl font-extrabold mb-3 shadow-xl">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
              )}

              {/* Rating Section */}
              <div className="mt-1">
                {dieticianProfile?.clientRatings && dieticianProfile.clientRatings.length > 0 ? (
                  <div className="flex flex-col items-center">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const score = dieticianProfile.rating || 0;
                        return (
                          <Star
                            key={star}
                            size={14}
                            fill={star <= Math.round(score) ? "#f97316" : "transparent"}
                            stroke="#f97316"
                          />
                        );
                      })}
                      <span className="text-sm font-bold text-orange-400 ml-1">
                        {(dieticianProfile.rating || 0).toFixed(1)}
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-400 mt-0.5">
                      Based on {dieticianProfile.clientRatings.length} client {dieticianProfile.clientRatings.length === 1 ? 'rating' : 'ratings'}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-gray-500 bg-[#2a120d] border border-[#4d2316] px-3 py-1 rounded-full">
                    No Ratings Yet
                  </span>
                )}
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <div>
                <label className="text-[10px] text-orange-400 font-bold uppercase tracking-wider block mb-1">Name</label>
                <input
                  type="text"
                  value={modalName}
                  onChange={(e) => setModalName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#2a120d] border border-[#4d2316] text-white focus:border-orange-500 focus:outline-none transition duration-200 text-sm"
                  placeholder="Enter full name"
                />
              </div>

              <div>
                <label className="text-[10px] text-orange-400 font-bold uppercase tracking-wider block mb-1">Email Address</label>
                <input
                  type="email"
                  value={modalEmail}
                  onChange={(e) => setModalEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#2a120d] border border-[#4d2316] text-white focus:border-orange-500 focus:outline-none transition duration-200 text-sm"
                  placeholder="Enter email address"
                />
              </div>

              {/* Read-Only Stats Badges */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="bg-[#2a120d] border border-[#4d2316] rounded-xl p-3 text-center">
                  <span className="text-[9px] text-gray-400 font-semibold block uppercase tracking-wider mb-0.5">Specialty</span>
                  <span className="text-xs font-bold text-white truncate block">
                    {dieticianProfile?.specialty || "N/A"}
                  </span>
                </div>
                <div className="bg-[#2a120d] border border-[#4d2316] rounded-xl p-3 text-center">
                  <span className="text-[9px] text-gray-400 font-semibold block uppercase tracking-wider mb-0.5">Assigned Clients</span>
                  <span className="text-xs font-bold text-white block">
                    {dieticianProfile?.clients || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowProfileModal(false)}
                className="flex-1 bg-[#2a120d]/80 hover:bg-[#321711] border border-[#4d2316] py-3 rounded-xl text-sm font-semibold transition active:scale-95 text-gray-300"
              >
                Cancel
              </button>

              <button
                onClick={handleSaveProfile}
                className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 py-3 rounded-xl text-sm font-bold shadow-lg shadow-green-950/20 active:scale-95 transition"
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

export default DieticianLayout;