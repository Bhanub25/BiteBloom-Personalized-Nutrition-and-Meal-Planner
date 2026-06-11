import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getProfile, getMyAppointments, getBackendSubscription, saveBackendSubscription } from "../services/api";
import UserSubscription from "./UserSubscription";

import {
  LayoutDashboard,
  User,
  Target,
  Utensils,
  Activity,
  BarChart3,
  MessageSquare,
  BookOpen,
  LogOut,
  Crown,
  Lock,
} from "lucide-react";

function DashboardLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(() => {
    const userStr = localStorage.getItem("bitebloom_user");
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (e) {
        console.error(e);
      }
    }
    return {
      name: "Alex Johnson",
      email: "alex@bitebloom.com",
      role: "user",
      profileImage: null
    };
  });

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [modalName, setModalName] = useState("");
  const [modalEmail, setModalEmail] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const userStr = localStorage.getItem("bitebloom_user");
    let initialUser = null;
    if (userStr) {
      try {
        initialUser = JSON.parse(userStr);
        
        // Update lastSeen in local storage fallback
        const systemUsersStr = localStorage.getItem("bitebloom_system_users");
        if (systemUsersStr) {
          const systemUsers = JSON.parse(systemUsersStr);
          const userIndex = systemUsers.findIndex(u => u.email && u.email.toLowerCase() === initialUser.email.toLowerCase());
          if (userIndex !== -1) {
            systemUsers[userIndex].lastSeen = new Date().toISOString();
            localStorage.setItem("bitebloom_system_users", JSON.stringify(systemUsers));
          }
        }
      } catch (e) {
        console.error(e);
      }
    }

    const loadFreshProfile = async () => {
      try {
        const data = await getProfile();
        if (data) {
          setCurrentUser(prev => ({
            ...prev,
            name: data.username || prev.name,
            email: data.email || prev.email,
            profileImage: data.profileImage || null
          }));
        }
      } catch (err) {
        console.error("Failed to load profile in layout", err);
        if (err.status === 403 || err.message?.toLowerCase().includes("blocked")) {
          localStorage.removeItem("bitebloom_user");
          navigate("/login");
          alert("Your account has been blocked by the administrator.");
        } else if (err.status === 404 || err.message?.toLowerCase().includes("not found")) {
          localStorage.removeItem("bitebloom_user");
          navigate("/login");
          alert("Your account has been deleted by the administrator.");
        }
      }
    };
    loadFreshProfile();
  }, []);

  useEffect(() => {
    const checkUnread = () => {
      const userStr = localStorage.getItem("bitebloom_user");
      let uName = "Alex Johnson";
      if (userStr) {
        try {
          const parsed = JSON.parse(userStr);
          uName = parsed.name || "Alex Johnson";
        } catch (e) {
          console.error(e);
        }
      }
      const chatStr = localStorage.getItem(`bitebloom_chat_${uName}`);
      if (chatStr) {
        try {
          const chat = JSON.parse(chatStr);
          const count = chat.filter(m => (m.sender === "dietician" || m.sender === "doctor") && !m.read).length;
          setUnreadCount(count);
        } catch (e) {
          console.error(e);
        }
      }
    };
    checkUnread();
    const interval = setInterval(checkUnread, 10000);
    return () => clearInterval(interval);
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

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    const checkSub = async () => {
      if (currentUser && currentUser.email) {
        let activeSub = null;
        let backendChecked = false;
        try {
          const res = await getBackendSubscription(currentUser.email);
          if (res) {
            backendChecked = true;
            if (res.subscriptionData) {
              activeSub = JSON.parse(res.subscriptionData);
            }
          }
        } catch (e) {
          console.warn("Failed to check backend sub in layout", e);
        }

        if (!activeSub && !backendChecked) {
          const subStr = localStorage.getItem(`bitebloom_subscription_${currentUser.email}`);
          if (subStr) {
            try {
              activeSub = JSON.parse(subStr);
            } catch (e) {
              console.error(e);
            }
          }
        }

        if (activeSub && activeSub.active) {
          // If basic plan, check if they completed their one-time consultation
          if (activeSub.planId === "basic") {
            try {
              const appts = await getMyAppointments();
              if (Array.isArray(appts) && appts.length > 0) {
                const now = new Date();
                const completedAppt = appts.find(appt => {
                  if (!appt.appointmentDate || appt.status !== "APPROVED") return false;
                  const apptTime = new Date(appt.appointmentDate);
                  // 30 minutes consultation duration
                  return now > new Date(apptTime.getTime() + 30 * 60 * 1000);
                });

                if (completedAppt) {
                  // Consultation is completed! Close the subscription.
                  activeSub = {
                    ...activeSub,
                    active: false,
                    expiredReason: "Trial consultation completed"
                  };
                  localStorage.setItem(`bitebloom_subscription_${currentUser.email}`, JSON.stringify(activeSub));
                  try {
                    await saveBackendSubscription(currentUser.email, activeSub);
                  } catch (err) {
                    console.error("Failed to sync closed basic sub to backend", err);
                  }
                }
              }
            } catch (err) {
              console.error("Failed to fetch appointments to validate trial subscription expiry", err);
            }
          }
        }

        setSubscription(activeSub);
        setIsSubscribed(!!(activeSub && activeSub.active));
      } else {
        setSubscription(null);
        setIsSubscribed(false);
      }
    };
    checkSub();
  }, [currentUser]);

  const getRequiredPlanForPath = (path) => {
    if (["/meal-plan", "/reports"].includes(path)) return "premium";
    return null;
  };

  const isPathLocked = (path) => {
    if (path === "/subscription") return false;
    if (!isSubscribed) return true; // everything locked if not subscribed

    let plansList = [];
    const saved = localStorage.getItem("bitebloom_subscription_plans");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        plansList = parsed.map(p => {
          if (p.id === "basic" && p.locks && p.locks.includes("My Goals")) {
            return { ...p, locks: p.locks.filter(l => l !== "My Goals") };
          }
          return p;
        });
      } catch (e) {}
    }
    if (!plansList || plansList.length === 0) {
      plansList = [
        { id: "basic", locks: ["Meal Plan", "Reports"] },
        { id: "premium", locks: [] }
      ];
    }

    const activePlan = plansList.find(p => p.id === subscription?.planId);
    if (!activePlan) return false;

    const pathToLock = {
      "/my-goals": "My Goals",
      "/meal-plan": "Meal Plan",
      "/reports": "Reports"
    };

    const lockName = pathToLock[path];
    if (!lockName) return false;

    return activePlan.locks ? activePlan.locks.includes(lockName) : false;
  };

  // MENU ITEMS
  const baseMenuItems = [
    {
      title: "Dashboard",
      icon: <LayoutDashboard size={18} />,
      path: "/user-dashboard",
    },

    {
      title: "Health Profile",
      icon: <User size={18} />,
      path: "/health-profile",
    },

    {
      title: "My Goals",
      icon: <Target size={18} />,
      path: "/my-goals",
    },

    {
      title: "Meal Plan",
      icon: <Utensils size={18} />,
      path: "/meal-plan",
    },

    {
      title: "Nutrition",
      icon: <Activity size={18} />,
      path: "/nutrition",
    },

    {
      title: "Reports",
      icon: <BarChart3 size={18} />,
      path: "/reports",
    },

    {
      title: "Chat",
      icon: <MessageSquare size={18} />,
      path: "/chat",
    },

    {
      title: "Articles",
      icon: <BookOpen size={18} />,
      path: "/articles-page",
    },
  ];

  const menuItems = [
    ...baseMenuItems,
    {
      title: isSubscribed ? "My Subscription" : "Subscribe to Unlock",
      icon: <Crown size={18} className="text-orange-400" />,
      path: "/subscription",
    }
  ];

  const renderUpgradeRequired = (path) => {
    const required = getRequiredPlanForPath(path);
    const planName = "Premium Plan";
    const currentPlanName = subscription ? subscription.name : "Free Trial Plan";

    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="bg-[#2a120d]/80 border border-[#5a2c1f] p-8 md:p-10 rounded-[32px] w-full max-w-lg text-center shadow-2xl backdrop-blur-md relative overflow-hidden animate-fadeIn">
          {/* Decorative glows */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl -z-10" />
          
          <div className="w-16 h-16 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mx-auto mb-6">
            <Lock className="text-orange-450 w-8 h-8" />
          </div>
          
          <h2 className="text-2xl font-extrabold tracking-wide text-white">
            Feature Locked
          </h2>
          
          <p className="text-gray-300 text-sm mt-4 leading-relaxed">
            This module requires a <span className="font-bold text-orange-450">{planName}</span> subscription. 
            Your current plan is <span className="font-semibold text-gray-400">{currentPlanName}</span>.
          </p>

          <div className="bg-[#3a1d15]/40 border border-[#5a2c1f]/40 p-4 rounded-xl mt-6 text-left text-xs text-gray-455">
            <span className="font-bold text-orange-400 block mb-1">Why upgrade to {planName}?</span>
            <p>Premium members unlock direct dietician chat, personalized goals setup, custom calorie-check meal plans, progress analytics reports, and BMI mapping.</p>
          </div>
          
          <button
            onClick={() => navigate("/subscription")}
            className="w-full mt-8 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-extrabold text-sm py-4 rounded-xl transition active:scale-[0.98] shadow-lg shadow-orange-500/10"
          >
            Upgrade Plan Now
          </button>
        </div>
      </div>
    );
  };

  return (

    <div className="min-h-screen flex bg-[#120401] text-white overflow-hidden">

      {/* SIDEBAR */}
      <aside className="w-[235px] bg-[#1a0703] border-r border-[#3a1a10] fixed left-0 top-0 h-screen flex flex-col justify-between z-50">

        {/* TOP SECTION */}
        <div>

          {/* LOGO */}
          <div className="h-[72px] px-5 flex items-center border-b border-[#3a1a10]">

            <div className="flex items-center gap-3">

              {/* LOGO ICON */}
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#d8d0cf] via-[#c98b63] to-[#ff7a18] flex items-center justify-center shadow-md">

                <span className="text-lg">
                  🍃
                </span>

              </div>

              {/* LOGO TEXT */}
              <h1 className="text-[17px] font-extrabold tracking-wide">

                <span className="text-white">
                  BITE
                </span>{" "}

                <span className="text-orange-500">
                  BLOOM
                </span>

              </h1>

            </div>

          </div>

          <div className="px-3 py-4 space-y-1">
            {menuItems.map((item, index) => {
              const active = location.pathname === item.path;
              const locked = isPathLocked(item.path);

              return (
                <Link
                  key={index}
                  to={item.path}
                  className={`group flex items-center gap-3 px-4 py-[11px] rounded-xl transition-all duration-300 ${
                    active
                      ? "bg-[#25110d] text-orange-500"
                      : locked
                      ? "text-gray-450 hover:bg-[#25110d]/50 opacity-60"
                      : "text-white hover:bg-[#25110d]"
                  }`}
                >
                  {/* ICON */}
                  <div
                    className={`transition-all duration-300 ${
                      active
                        ? "text-orange-500"
                        : "text-gray-300 group-hover:text-white"
                    }`}
                  >
                    {item.icon}
                  </div>

                  {/* TEXT */}
                  <span className="text-[14px] font-medium tracking-wide flex-grow">
                    {item.title}
                  </span>

                  {locked && (
                    <Lock size={12} className="text-orange-500/50 group-hover:text-orange-400 transition" />
                  )}

                  {item.title === "Chat" && unreadCount > 0 && !locked && (
                    <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* BOTTOM SECTION */}
        <div className="border-t border-[#3a1a10] p-5">
          {/* USER INFO */}
          <div 
            onClick={() => navigate("/health-profile")}
            className="flex items-center gap-3 mb-4 cursor-pointer hover:bg-[#25110d] p-2 rounded-xl -m-2 transition duration-300 group"
          >
            {currentUser.profileImage ? (
              <img
                src={currentUser.profileImage}
                alt={currentUser.name}
                className="w-10 h-10 rounded-full object-cover border border-orange-500 shadow-md group-hover:scale-105 transition-transform"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#d79a6b] to-[#ff7a18] flex items-center justify-center text-white font-bold shadow-md group-hover:scale-105 transition-transform">
                {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : "U"}
              </div>
            )}
            <div className="overflow-hidden">
              <h2 className="text-sm font-semibold text-white truncate group-hover:text-orange-400 transition-colors">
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
      <main className="flex-1 ml-[235px] bg-[#140705] min-h-screen p-6 overflow-y-auto">
        {!isSubscribed && location.pathname !== "/subscription" ? (
          <UserSubscription paywallMode={true} />
        ) : isPathLocked(location.pathname) ? (
          renderUpgradeRequired(location.pathname)
        ) : (
          children
        )}
      </main>

    </div>

  );
}

export default DashboardLayout;