import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Chrome,
  Mail,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";

import {
  loginUser,
  loginAdmin,
  loginDietician,
  getUsersPublicList,
  getDieticians,
  simulateGoogleLogin,
} from "../services/api";
import { useToast } from "./Toast";

function UserLogin() {

  const navigate = useNavigate();
  const { showToast } = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [showOtherAccounts, setShowOtherAccounts] = useState(false);
  const [otherAccounts, setOtherAccounts] = useState([]);
  const [loadingOther, setLoadingOther] = useState(false);
  const [selectedAccountForPassword, setSelectedAccountForPassword] = useState(null);
  const [passwordInput, setPasswordInput] = useState("");

  // GOOGLE PRESETS
  const googlePresets = [

    {
      name: "Alex Johnson",
      email: "user@bitebloom.com",
      role: "User",
    },

    {
      name: "Sarah Johnsons",
      email: "sarah@dieticianbitebloom.com",
      role: "Dietician",
    },

    {
      name: "System Admin",
      email: "admin@adminbitebloom.com",
      role: "Admin",
    },

  ];

  // LOGIN FUNCTION
  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const enteredUsername = username.trim();
      const userPassword = password.trim();
      const lowerUsername = enteredUsername.toLowerCase();

      if (!enteredUsername.includes("@")) {
        showToast("Please enter your full email address (e.g. name@gmail.com, name@adminbitebloom.com).", "error");
        return;
      }

      // Strict Domain Check
      if (lowerUsername.endsWith("@adminbitebloom.com")) {
        try {
          const data = await loginAdmin(enteredUsername, userPassword);
          localStorage.setItem(
            "bitebloom_user",
            JSON.stringify({
              email: data.email,
              name: data.name || data.username || "Admin",
              role: "admin",
              token: data.token,
              id: data.id || data.userId,
            })
          );
          showToast("Successfully signed in as Admin!", "success");
          navigate("/admin-dashboard");
        } catch (err) {
          showToast("Incorrect Admin credentials: " + err.message, "error");
        }
      } else if (lowerUsername.endsWith("@dieticianbitebloom.com")) {
        try {
          const data = await loginDietician(enteredUsername, userPassword);
          localStorage.setItem(
            "bitebloom_user",
            JSON.stringify({
              email: data.email,
              name: data.name || data.username,
              role: "dietician",
              token: data.token,
              id: data.id || data.userId,
            })
          );
          showToast("Successfully signed in as Dietician!", "success");
          navigate("/dietician-dashboard");
        } catch (err) {
          showToast("Incorrect Dietician credentials: " + err.message, "error");
        }
      } else if (
        lowerUsername.endsWith("@gmail.com") ||
        lowerUsername.endsWith("@outlook.com") ||
        lowerUsername.endsWith("@outlook") ||
        lowerUsername.endsWith("@ac.in") ||
        lowerUsername.endsWith("@bitebloom.com") ||
        lowerUsername.endsWith("@bitebloom")
      ) {
        try {
          const data = await loginUser(enteredUsername, userPassword);
          localStorage.setItem(
            "bitebloom_user",
            JSON.stringify({
              email: data.email,
              name: data.username,
              role: "user",
              token: data.token,
              userId: data.userId,
            })
          );
          syncUserToSystemList(data.email, data.username, "user");
          showToast("Successfully signed in as User!", "success");
          navigate("/user-dashboard");
        } catch (err) {
          showToast("Incorrect User credentials: " + err.message, "error");
        }
      } else {
        showToast("Invalid email domain extension! Admins must use @adminbitebloom.com, Dieticians @dieticianbitebloom.com, and Users @gmail.com, @outlook, @ac.in, or @bitebloom.", "error");
      }
    } catch (error) {
      console.error(error);
      showToast("Login failed. Please check credentials.", "error");
    } finally {
      setLoading(false);
    }
  };

  // SYNC USER
  const syncUserToSystemList = (
    email,
    name,
    role
  ) => {

    if (role.toLowerCase() !== "user") return;

    try {

      const saved = localStorage.getItem(
        "bitebloom_system_users"
      );

      let uList = [];

      if (saved) {
        uList = JSON.parse(saved);
      }

      const exists = uList.some(
        (u) =>
          u.email.toLowerCase() ===
          email.toLowerCase()
      );

      if (!exists) {

        const newUser = {
          id: Date.now(),
          name: name,
          email: email,
          role: "User",
          goal: "Weight Loss",
          status: "Active",
          joined: new Date().toLocaleDateString(
            "en-US",
            {
              year: "numeric",
              month: "short",
              day: "numeric",
            }
          ),
        };

        uList.push(newUser);

        localStorage.setItem(
          "bitebloom_system_users",
          JSON.stringify(uList)
        );
      }

    } catch (e) {

      console.error(e);

    }
  };

  const loadOtherAccounts = async () => {
    try {
      setLoadingOther(true);
      const [users, dieticians] = await Promise.all([
        getUsersPublicList(),
        getDieticians()
      ]);

      const userList = (users || []).map(u => ({
        name: u.name || u.username,
        email: u.email,
        role: "User"
      }));

      const dieticianList = (dieticians || []).map(d => ({
        name: d.name,
        email: d.email,
        role: "Dietician"
      }));

      // Filter out presets to avoid duplicates
      const merged = [...userList, ...dieticianList].filter(acc => 
        !googlePresets.some(preset => preset.email.toLowerCase() === acc.email.toLowerCase())
      );

      setOtherAccounts(merged);
      setShowOtherAccounts(true);
    } catch (err) {
      console.error(err);
      showToast("Failed to load other accounts: " + err.message, "error");
    } finally {
      setLoadingOther(false);
    }
  };

  const handleOtherAccountSelect = (acc) => {
    setSelectedAccountForPassword(acc);
    setPasswordInput("");
  };

  // GOOGLE LOGIN
  const handleGoogleSelect = (preset) => {
    setSelectedAccountForPassword(preset);
    setPasswordInput("");
  };

  const handlePasswordSubmitForGoogle = async (e) => {
    e.preventDefault();
    if (!passwordInput.trim()) {
      showToast("Please enter the password.", "error");
      return;
    }
    try {
      setLoading(true);
      let data = null;
      let loggedInUser = null;
      const email = selectedAccountForPassword.email;
      const role = selectedAccountForPassword.role.toLowerCase();

      if (role === "user") {
        data = await loginUser(email, passwordInput.trim());
        loggedInUser = {
          email: data.email,
          name: data.username || data.name,
          role: "user",
          token: data.token,
          userId: data.userId,
        };
      } else if (role === "dietician") {
        data = await loginDietician(email, passwordInput.trim());
        loggedInUser = {
          email: data.email,
          name: data.name || data.username,
          role: "dietician",
          token: data.token,
          id: data.id || data.userId,
        };
      } else if (role === "admin") {
        data = await loginAdmin(email, passwordInput.trim());
        loggedInUser = {
          email: data.email,
          name: data.name || data.username || "Admin",
          role: "admin",
          token: data.token,
          id: data.id || data.userId,
        };
      }

      if (loggedInUser) {
        localStorage.setItem("bitebloom_user", JSON.stringify(loggedInUser));
        showToast(`Successfully logged in as ${loggedInUser.name}!`, "success");
        setSelectedAccountForPassword(null);
        setPasswordInput("");
        setShowGoogleModal(false);
        if (loggedInUser.role === "user") {
          syncUserToSystemList(loggedInUser.email, loggedInUser.name, "user");
          navigate("/user-dashboard");
        } else if (loggedInUser.role === "dietician") {
          navigate("/dietician-dashboard");
        } else if (loggedInUser.role === "admin") {
          navigate("/admin-dashboard");
        }
      }
    } catch (err) {
      console.error(err);
      showToast("Login failed: " + err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (

    <div 
      className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('/food.jpg')" }}
    >
      {/* Dark overlay to ensure contrast and readability */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-[2px] z-0" />

      {/* BACKGROUND */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full bg-orange-600/10 blur-[100px] z-0" />

      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-red-600/10 blur-[120px] z-0" />

      {/* LOGIN CARD */}
      <div className="bg-[#2a120d]/80 border border-[#5a2c1f] p-8 md:p-10 rounded-[32px] w-full max-w-md shadow-2xl backdrop-blur-md relative z-10">

        {/* BACK */}
        <Link
          to="/"
          className="text-gray-400 hover:text-orange-400 text-sm font-medium transition flex items-center gap-2 mb-6"
        >
          ← Back to Home
        </Link>

        {/* LOGO */}
        <div className="flex items-center gap-3 mb-2">

          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#d8d0cf] via-[#c98b63] to-[#ff7a18] flex items-center justify-center shadow-md">

            <span className="text-lg">
              🍃
            </span>

          </div>

          <h2 className="text-xl font-extrabold tracking-wide text-white">

            BITE
            <span className="text-orange-500">
              {" "}BLOOM
            </span>

          </h2>

        </div>

        {/* TITLE */}
        <h1 className="text-3xl text-white font-bold mb-2">
          Welcome Back
        </h1>

        <p className="text-gray-400 text-sm mb-6">
          Sign in to continue your health journey.
        </p>

        {/* FORM */}
        <form
          onSubmit={handleLogin}
          className="space-y-4"
        >

          {/* USERNAME */}
          <div>

            <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
              Email
            </label>

            <div className="relative">

              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />

              <input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value)
                }
                className="w-full pl-12 pr-4 py-4 rounded-xl bg-[#3a1d15] text-white border border-[#5a2c1f] outline-none focus:border-orange-500 transition text-sm"
                required
              />

            </div>

          </div>

          {/* PASSWORD */}
          <div>

            <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
              Password
            </label>

            <div className="relative">

              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                className="w-full pl-12 pr-12 py-4 rounded-xl bg-[#3a1d15] text-white border border-[#5a2c1f] outline-none focus:border-orange-500 transition text-sm"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-orange-550 transition"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>

            </div>

            {/* FORGOT PASSWORD */}
            <div className="text-right mt-2">

              <Link
                to="/forgot-password"
                className="text-xs text-orange-400 hover:text-orange-300 transition"
              >
                Forgot password?
              </Link>

            </div>

          </div>

          {/* BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 transition text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-500/10 group mt-2 disabled:opacity-50"
          >

            {loading ? "Signing In..." : "Sign In"}

            <ArrowRight
              size={18}
              className="group-hover:translate-x-1 transition-transform"
            />

          </button>

        </form>

        <div className="text-center mt-4">
          <span className="text-xs text-gray-400">Don't have an account? </span>
          <Link
            to="/signup"
            className="text-xs text-orange-500 hover:text-orange-400 font-semibold transition"
          >
            Sign Up
          </Link>
        </div>

        {/* DIVIDER */}
        <div className="relative flex py-5 items-center">

          <div className="flex-grow border-t border-[#5a2c1f]" />

          <span className="flex-shrink mx-4 text-gray-500 text-xs uppercase tracking-wider">
            Or
          </span>

          <div className="flex-grow border-t border-[#5a2c1f]" />

        </div>

        {/* GOOGLE */}
        <button
          type="button"
          onClick={() =>
            setShowGoogleModal(true)
          }
          className="w-full bg-[#3a1d15] border border-[#5a2c1f] hover:bg-[#46251b] transition text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-3"
        >

          <Chrome
            size={18}
            className="text-orange-500"
          />

          Continue with Google

        </button>

      </div>
      {/* GOOGLE MODAL */}
      {showGoogleModal && (
        <div 
          className="fixed inset-0 flex items-center justify-center z-50 p-4 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/food.jpg')" }}
        >
          {/* Dark overlay to ensure contrast and readability */}
          <div className="absolute inset-0 bg-black/75 backdrop-blur-[2px] z-0" />

          <div className="bg-[#1c0905]/95 border border-[#5a2c1f] rounded-3xl w-full max-w-md p-6 shadow-2xl relative z-10 backdrop-blur-md">

            {selectedAccountForPassword ? (
              <form onSubmit={handlePasswordSubmitForGoogle} className="space-y-5">
                <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
                  <Lock className="text-orange-500" size={20} />
                  Verify Password
                </h2>
                
                <div className="bg-[#2a120d] border border-[#4d2316] p-4 rounded-2xl flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center font-bold text-white uppercase">
                    {selectedAccountForPassword.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm">
                      {selectedAccountForPassword.name}
                    </h4>
                    <p className="text-xs text-gray-400">
                      {selectedAccountForPassword.email}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
                    Enter password for this account
                  </label>
                  <input
                    type="password"
                    placeholder="Enter password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl bg-[#3a1d15] text-white border border-[#5a2c1f] outline-none focus:border-orange-500 transition text-sm"
                    required
                    autoFocus
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAccountForPassword(null);
                      setPasswordInput("");
                    }}
                    className="flex-1 bg-[#2a120d] border border-[#5a2c1f] hover:bg-[#3a1d15] text-white py-3 rounded-xl text-xs font-semibold transition"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white py-3 rounded-xl text-xs font-bold transition shadow-lg"
                  >
                    Verify & Login
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                  <Chrome size={20} className="text-orange-500" />
                  Sign in with Google
                </h2>

                <p className="text-gray-400 text-xs mb-5">
                  Choose an account to continue.
                </p>

                <div className="space-y-3">
                  {googlePresets.map((preset, index) => (
                    <button
                      key={index}
                      onClick={() => handleGoogleSelect(preset)}
                      className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#2a120d] border border-[#4d2316] hover:bg-[#3d1a12] transition-all text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center font-bold text-white">
                          {preset.name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-semibold text-white text-sm">
                            {preset.name}
                          </h4>
                          <p className="text-xs text-gray-400">
                            {preset.email}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-bold text-orange-400 bg-orange-950/40 px-2.5 py-1 rounded-full">
                        {preset.role}
                      </span>
                    </button>
                  ))}
                </div>

                {!showOtherAccounts ? (
                  <button
                    type="button"
                    onClick={loadOtherAccounts}
                    disabled={loadingOther}
                    className="w-full mt-4 bg-orange-600 hover:bg-orange-700 transition text-white py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider disabled:opacity-50"
                  >
                    {loadingOther ? "Loading Accounts..." : "Use Another Account"}
                  </button>
                ) : (
                  <div className="mt-6 pt-4 border-t border-[#5a2c1f]/45 space-y-3">
                    <h3 className="text-sm font-bold text-gray-300 mb-3 uppercase tracking-wider text-center">
                      Registered Accounts (SSO)
                    </h3>
                    <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                      {otherAccounts.map((acc, index) => (
                        <button
                          key={index}
                          onClick={() => handleOtherAccountSelect(acc)}
                          className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[#250d09] border border-[#401b12] hover:bg-[#33140e] transition text-left"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-orange-950/40 border border-orange-500/20 flex items-center justify-center font-bold text-orange-400 text-xs">
                              {acc.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-semibold text-white text-xs">
                                {acc.name}
                              </h4>
                              <p className="text-[10px] text-gray-400">
                                {acc.email}
                              </p>
                            </div>
                          </div>
                          <span className="text-[9px] uppercase font-extrabold text-orange-500 bg-orange-950/50 px-2 py-0.5 rounded border border-orange-500/15">
                            {acc.role}
                          </span>
                        </button>
                      ))}
                      {otherAccounts.length === 0 && (
                        <p className="text-xs text-gray-500 text-center py-4">
                          No other registered user or dietician accounts found.
                        </p>
                      )}
                    </div>
                    
                    <button
                      type="button"
                      onClick={() => setShowOtherAccounts(false)}
                      className="w-full mt-2 bg-transparent text-gray-400 hover:text-white transition text-xs font-semibold text-center"
                    >
                      Hide Other Accounts
                    </button>
                  </div>
                )}

                {/* CANCEL */}
                <button
                  onClick={() => {
                    setShowGoogleModal(false);
                    setShowOtherAccounts(false);
                  }}
                  className="w-full mt-6 bg-[#2a120d] border border-[#5a2c1f] hover:bg-[#3a1d15] text-white py-3 rounded-2xl text-xs font-semibold transition"
                >
                  Cancel
                </button>
                </>
            )}

          </div>

        </div>
      )}

    </div>
  );
}

export default UserLogin;