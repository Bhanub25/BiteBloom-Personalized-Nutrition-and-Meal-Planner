import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { resetPassword } from "../services/api";
import { Lock, KeyRound, ArrowRight } from "lucide-react";
import { useToast } from "./Toast";

export default function ResetPassword() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (newPassword.length < 6) {
      showToast("New password must be at least 6 characters long.", "error");
      return;
    }

    if (newPassword !== confirm) {
      showToast("Passwords do not match!", "error");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(otp.trim(), newPassword.trim());
      showToast("Password updated successfully! Please sign in with your new password.", "success");
      navigate("/login");
    } catch (err) {
      showToast(err.message || "Reset failed: Invalid or expired OTP token.", "error");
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

      <form onSubmit={handleSubmit} className="bg-[#2a120d]/80 border border-[#5a2c1f] p-8 md:p-10 rounded-[32px] w-full max-w-md shadow-2xl backdrop-blur-md relative z-10 space-y-4">
        {/* LOGO */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#d8d0cf] via-[#c98b63] to-[#ff7a18] flex items-center justify-center shadow-md">
            <span className="text-lg">🍃</span>
          </div>
          <h2 className="text-xl font-extrabold tracking-wide text-white">
            BITE<span className="text-orange-500"> BLOOM</span>
          </h2>
        </div>

        <h1 className="text-3xl text-white font-bold mb-2">Reset Password</h1>
        <p className="text-gray-400 text-sm mb-6">
          Enter the 6-digit OTP code sent to your email and your new password.
        </p>

        {/* OTP */}
        <div>
          <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
            6-Digit OTP Code
          </label>
          <div className="relative">
            <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-Digit OTP"
              className="w-full pl-12 pr-4 py-4 rounded-xl bg-[#3a1d15] text-white border border-[#5a2c1f] outline-none focus:border-orange-500 transition text-sm"
              required
            />
          </div>
        </div>

        {/* NEW PASSWORD */}
        <div>
          <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
            New Password
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="w-full pl-12 pr-4 py-4 rounded-xl bg-[#3a1d15] text-white border border-[#5a2c1f] outline-none focus:border-orange-500 transition text-sm"
              required
            />
          </div>
        </div>

        {/* CONFIRM PASSWORD */}
        <div>
          <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">
            Confirm Password
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm new password"
              className="w-full pl-12 pr-4 py-4 rounded-xl bg-[#3a1d15] text-white border border-[#5a2c1f] outline-none focus:border-orange-500 transition text-sm"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 transition text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-500/10 group mt-4 disabled:opacity-50"
        >
          {loading ? "Updating..." : "Update Password"}
          <ArrowRight
            size={18}
            className="group-hover:translate-x-1 transition-transform"
          />
        </button>

        <Link to="/login" className="block text-center text-gray-400 text-sm mt-6 hover:text-orange-400 font-medium transition">
          Back to Login
        </Link>
      </form>
    </div>
  );
}