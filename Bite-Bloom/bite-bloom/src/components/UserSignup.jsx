import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { registerUser } from "../services/api";
import { useToast } from "./Toast";

function UserSignup() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // SYNC USER TO LOCAL SYSTEM LIST (so they show up in admin/dashboards)
  const syncUserToSystemList = (
    email,
    name,
    role
  ) => {
    if (role.toLowerCase() !== "user") return;

    try {
      const saved = localStorage.getItem("bitebloom_system_users");
      let uList = [];

      if (saved) {
        uList = JSON.parse(saved);
      }

      const exists = uList.some(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );

      if (!exists) {
        const newUser = {
          id: Date.now(),
          name: name,
          email: email,
          role: "User",
          goal: "Weight Loss",
          status: "Active",
          joined: new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          }),
        };

        uList.push(newUser);
        localStorage.setItem("bitebloom_system_users", JSON.stringify(uList));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const cleanUsername = username.trim();
      const cleanEmail = email.trim().toLowerCase();
      const cleanPassword = password.trim();

      if (cleanPassword.length < 6) {
        showToast("Password must be at least 6 characters long.", "error");
        return;
      }

      const isUserEmail = cleanEmail.endsWith("@gmail.com") || 
                          cleanEmail.endsWith("@outlook.com") || 
                          cleanEmail.endsWith("@outlook") || 
                          cleanEmail.endsWith("@ac.in") || 
                          cleanEmail.endsWith("@bitebloom.com") || 
                          cleanEmail.endsWith("@bitebloom");
      
      if (!isUserEmail) {
        showToast("Invalid email extension! Regular users can only sign up with @gmail.com, @outlook, @ac.in, or @bitebloom domains.", "error");
        return;
      }

      const data = await registerUser(cleanUsername, cleanEmail, cleanPassword);

      // Sync the user to local storage list (we still register them in the system list)
      syncUserToSystemList(data.email, data.username, "user");

      showToast("Successfully signed up! Please sign in to access your profile.", "success");
      navigate("/login");
    } catch (error) {
      console.error(error);
      showToast(error.message || "Registration failed. Please check details.", "error");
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

      {/* BACKGROUND EFFECTS */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full bg-orange-600/10 blur-[100px] z-0" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-red-600/10 blur-[120px] z-0" />

      {/* SIGNUP CARD */}
      <div className="bg-[#2a120d]/80 border border-[#5a2c1f] p-8 md:p-10 rounded-[32px] w-full max-w-md shadow-2xl backdrop-blur-md relative z-10">
        
        {/* BACK TO LOGIN */}
        <Link
          to="/login"
          className="text-gray-400 hover:text-orange-400 text-sm font-medium transition flex items-center gap-2 mb-6"
        >
          ← Back to Sign In
        </Link>

        {/* LOGO */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#d8d0cf] via-[#c98b63] to-[#ff7a18] flex items-center justify-center shadow-md">
            <span className="text-lg">🍃</span>
          </div>
          <h2 className="text-xl font-extrabold tracking-wide text-white">
            BITE<span className="text-orange-500"> BLOOM</span>
          </h2>
        </div>

        {/* TITLE */}
        <h1 className="text-3xl text-white font-bold mb-2">
          Get Started
        </h1>
        <p className="text-gray-400 text-sm mb-6">
          Create an account to track and reach your health goals.
        </p>

        {/* FORM */}
        <form onSubmit={handleSignup} className="space-y-4">
          
          {/* USERNAME */}
          <div>
            <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
              Username
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
              <input
                type="text"
                placeholder="Choose a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-xl bg-[#3a1d15] text-white border border-[#5a2c1f] outline-none focus:border-orange-500 transition text-sm"
                required
              />
            </div>
          </div>

          {/* EMAIL */}
          <div>
            <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-12 py-4 rounded-xl bg-[#3a1d15] text-white border border-[#5a2c1f] outline-none focus:border-orange-500 transition text-sm"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-orange-500 transition"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 transition text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-500/10 group mt-4 disabled:opacity-50"
          >
            {loading ? "Signing Up..." : "Sign Up"}
            <ArrowRight
              size={18}
              className="group-hover:translate-x-1 transition-transform"
            />
          </button>

        </form>

        <div className="text-center mt-6">
          <span className="text-xs text-gray-400">Already have an account? </span>
          <Link
            to="/login"
            className="text-xs text-orange-500 hover:text-orange-400 font-semibold transition"
          >
            Sign In
          </Link>
        </div>

      </div>
    </div>
  );
}

export default UserSignup;
