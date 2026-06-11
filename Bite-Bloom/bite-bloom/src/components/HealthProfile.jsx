import { useState, useEffect, useRef } from "react";
import DashboardLayout from "./DashboardLayout";
import {
  User,
  Edit,
  Save,
  X,
  Camera,
  Activity,
  Weight,
  Ruler,
  HeartPulse,
  Mail,
  Flame,
  Award,
  Sparkles,
  Loader2,
  Phone,
  MapPin,
  Shield,
  Lock,
  CheckCircle
} from "lucide-react";
import { getProfile, updateProfile, uploadProfileImage, changePassword, getMyDietPlans } from "../services/api";

function HealthProfile() {
  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("basic"); // "basic", "metrics", "target", "security"
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [successMsgKey, setSuccessMsgKey] = useState(0);
  const successTimeoutRef = useRef(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [targetCaloriesDisplay, setTargetCaloriesDisplay] = useState(0);
  const [isDieticianOverride, setIsDieticianOverride] = useState(false);

  // Input states as strings to keep typing smooth and working
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("MALE");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [targetWeight, setTargetWeight] = useState("");
  const [activityLevel, setActivityLevel] = useState("MODERATELY_ACTIVE");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [location, setLocation] = useState("");
  const [healthCondition, setHealthCondition] = useState("");
  const [previewImage, setPreviewImage] = useState(null);

  // Security tab state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const loadProfileData = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const data = await getProfile();
      setProfile(data);
      if (data) {
        setAge(data.age !== undefined && data.age !== null ? String(data.age) : "");
        setGender(data.gender || "MALE");
        setHeight(data.height !== undefined && data.height !== null ? String(data.height) : "");
        setWeight(data.weight !== undefined && data.weight !== null ? String(data.weight) : "");
        setTargetWeight(data.targetWeight !== undefined && data.targetWeight !== null ? String(data.targetWeight) : "");
        setActivityLevel(data.activityLevel || "MODERATELY_ACTIVE");
        setPhoneNumber(data.phoneNumber || "");
        setLocation(data.location || "");
        setHealthCondition(data.healthCondition || "");
        setPreviewImage(data.profileImage || null);
        
        let displayCals = data.targetCalories || 0;
        let hasOverride = false;
        
        try {
          const plans = await getMyDietPlans();
          if (Array.isArray(plans) && plans.length > 0) {
            const activePlan = plans.find(p => p.status === "ACTIVE") || plans[0];
            if (activePlan && activePlan.dailyCalories && activePlan.dailyCalories > 0) {
              displayCals = activePlan.dailyCalories;
              hasOverride = true;
            }
          }
        } catch (e) {
          console.error("Failed to fetch diet plans for profile target override", e);
        }
        
        setTargetCaloriesDisplay(displayCals);
        setIsDieticianOverride(hasOverride);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to load health profile: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfileData();
    return () => {
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
    };
  }, []);

  const triggerSuccess = (msg) => {
    setSuccessMsg(msg);
    setSuccessMsgKey(Date.now());
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
    }
    successTimeoutRef.current = setTimeout(() => {
      setSuccessMsg("");
    }, 4000);
  };

  // Image upload
  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file!");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("Image size must be less than 2MB!");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Str = reader.result;
      setPreviewImage(base64Str);

      try {
        setUploadingImage(true);
        setErrorMsg("");
        const updated = await uploadProfileImage(base64Str);
        setProfile(updated);
        triggerSuccess("Profile image updated successfully!");

        // Sync to sidebar user details
        const userStr = localStorage.getItem("bitebloom_user");
        if (userStr) {
          try {
            const u = JSON.parse(userStr);
            u.profileImage = base64Str;
            localStorage.setItem("bitebloom_user", JSON.stringify(u));
          } catch (e) {
            console.error(e);
          }
        }
      } catch (err) {
        console.error(err);
        setErrorMsg("Failed to upload image: " + err.message);
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Validate Basic Info required fields and advance to Health Metrics
  const handleBasicNext = (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!phoneNumber.trim()) {
      setErrorMsg("Phone Number is required. Please enter your phone number.");
      return;
    }
    const numAge = Number(age);
    if (!age.trim() || isNaN(numAge) || numAge <= 0 || numAge > 120) {
      setErrorMsg("Age is required. Please enter a valid age between 1 and 120.");
      return;
    }
    if (!gender) {
      setErrorMsg("Gender is required. Please select your gender.");
      return;
    }
    setActiveTab("metrics");
  };

  // Validate Health Metrics required fields and advance to Target Settings
  const handleMetricsNext = (e) => {
    e.preventDefault();
    setErrorMsg("");
    const numHeight = Number(height);
    if (!height.trim() || isNaN(numHeight) || numHeight < 50 || numHeight > 250) {
      setErrorMsg("Height is required. Please enter a valid height between 50 and 250 cm.");
      return;
    }
    const numWeight = Number(weight);
    if (!weight.trim() || isNaN(numWeight) || numWeight < 10 || numWeight > 500) {
      setErrorMsg("Current Weight is required. Please enter a valid weight between 10 and 500 kg.");
      return;
    }
    if (!healthCondition.trim()) {
      setErrorMsg("Health Condition is required. Please enter your health condition (e.g. None, Diabetes).");
      return;
    }
    setActiveTab("target");
  };

  // Save ALL profile data (called only from Target Settings)
  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    // Re-validate Basic Info fields
    if (!phoneNumber.trim()) {
      setErrorMsg("Phone Number is required (Basic Info). Please go back and fill it in.");
      return;
    }
    const numAge = Number(age);
    if (!age.trim() || isNaN(numAge) || numAge <= 0 || numAge > 120) {
      setErrorMsg("Age is required (Basic Info). Please go back and enter a valid age.");
      return;
    }
    // Re-validate Health Metrics fields
    const numHeight = Number(height);
    if (!height.trim() || isNaN(numHeight) || numHeight < 50 || numHeight > 250) {
      setErrorMsg("Height is required (Health Metrics). Please go back and enter a valid height.");
      return;
    }
    const numWeight = Number(weight);
    if (!weight.trim() || isNaN(numWeight) || numWeight < 10 || numWeight > 500) {
      setErrorMsg("Current Weight is required (Health Metrics). Please go back and enter a valid weight.");
      return;
    }
    if (!healthCondition.trim()) {
      setErrorMsg("Health Condition is required (Health Metrics). Please go back and fill it in.");
      return;
    }
    // Validate Target Settings fields
    const numTargetWeight = Number(targetWeight);
    if (!targetWeight.trim() || isNaN(numTargetWeight) || numTargetWeight < 10 || numTargetWeight > 500) {
      setErrorMsg("Target Weight is required. Please enter a valid target weight between 10 and 500 kg.");
      return;
    }
    if (!activityLevel) {
      setErrorMsg("Activity Level is required. Please select your activity level.");
      return;
    }

    try {
      setLoading(true);
      const payload = {
        age: numAge,
        gender,
        height: numHeight,
        weight: numWeight,
        targetWeight: numTargetWeight,
        activityLevel,
        phoneNumber,
        location,
        healthCondition
      };

      const updated = await updateProfile(payload);
      setProfile(updated);
      setEditMode(false);

      let displayCals = updated.targetCalories || 0;
      let hasOverride = false;
      try {
        const plans = await getMyDietPlans();
        if (Array.isArray(plans) && plans.length > 0) {
          const activePlan = plans.find(p => p.status === "ACTIVE") || plans[0];
          if (activePlan && activePlan.dailyCalories && activePlan.dailyCalories > 0) {
            displayCals = activePlan.dailyCalories;
            hasOverride = true;
          }
        }
      } catch (e) {
        console.error("Failed to fetch diet plans for profile target override", e);
      }
      setTargetCaloriesDisplay(displayCals);
      setIsDieticianOverride(hasOverride);
      triggerSuccess("All profile details saved successfully! ✓");

      const userStr = localStorage.getItem("bitebloom_user");
      if (userStr && updated.username) {
        try {
          const u = JSON.parse(userStr);
          u.name = updated.username;
          localStorage.setItem("bitebloom_user", JSON.stringify(u));
        } catch (err) {
          console.error(err);
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to save changes: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Cancel updates
  const handleCancel = () => {
    if (profile) {
      setAge(profile.age !== undefined && profile.age !== null ? String(profile.age) : "");
      setGender(profile.gender || "MALE");
      setHeight(profile.height !== undefined && profile.height !== null ? String(profile.height) : "");
      setWeight(profile.weight !== undefined && profile.weight !== null ? String(profile.weight) : "");
      setTargetWeight(profile.targetWeight !== undefined && profile.targetWeight !== null ? String(profile.targetWeight) : "");
      setActivityLevel(profile.activityLevel || "MODERATELY_ACTIVE");
      setPhoneNumber(profile.phoneNumber || "");
      setLocation(profile.location || "");
      setHealthCondition(profile.healthCondition || "");
    }
    setEditMode(false);
    setErrorMsg("");
  };

  // Handle tab navigation with validation guards
  const handleTabClick = (targetTab) => {
    setErrorMsg("");

    if (targetTab === "basic") {
      setActiveTab("basic");
      return;
    }

    // Guard: to go to metrics, target, or security, Basic Info must be valid
    if (targetTab === "metrics" || targetTab === "target" || targetTab === "security") {
      if (!phoneNumber.trim()) {
        setErrorMsg("Phone Number is required. Please fill it in before switching tabs.");
        setActiveTab("basic");
        return;
      }
      const numAge = Number(age);
      if (!age.trim() || isNaN(numAge) || numAge <= 0 || numAge > 120) {
        setErrorMsg("Age is required. Please enter a valid age between 1 and 120 before switching tabs.");
        setActiveTab("basic");
        return;
      }
      if (!gender) {
        setErrorMsg("Gender is required. Please select your gender before switching tabs.");
        setActiveTab("basic");
        return;
      }
    }

    // Guard: to go to target or security, Health Metrics must also be valid
    if (targetTab === "target" || targetTab === "security") {
      const numHeight = Number(height);
      if (!height.trim() || isNaN(numHeight) || numHeight < 50 || numHeight > 250) {
        setErrorMsg("Height is required. Please enter a valid height between 50 and 250 cm before switching tabs.");
        setActiveTab("metrics");
        return;
      }
      const numWeight = Number(weight);
      if (!weight.trim() || isNaN(numWeight) || numWeight < 10 || numWeight > 500) {
        setErrorMsg("Current Weight is required. Please enter a valid weight between 10 and 500 kg before switching tabs.");
        setActiveTab("metrics");
        return;
      }
      if (!healthCondition.trim()) {
        setErrorMsg("Health Condition is required. Please enter your health condition before switching tabs.");
        setActiveTab("metrics");
        return;
      }
    }

    // Guard: to go to security, Target Settings must also be valid
    if (targetTab === "security") {
      const numTargetWeight = Number(targetWeight);
      if (!targetWeight.trim() || isNaN(numTargetWeight) || numTargetWeight < 10 || numTargetWeight > 500) {
        setErrorMsg("Target Weight is required. Please enter a valid target weight between 10 and 500 kg before switching tabs.");
        setActiveTab("target");
        return;
      }
      if (!activityLevel) {
        setErrorMsg("Activity Level is required. Please select your activity level before switching tabs.");
        setActiveTab("target");
        return;
      }
    }

    setActiveTab(targetTab);
  };

  // Handle password update & redirect
  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg("Please fill in all password fields!");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirm password do not match!");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters long!");
      return;
    }

    try {
      setUpdatingPassword(true);
      setErrorMsg("");
      await changePassword(currentPassword, newPassword);
      triggerSuccess("Password updated successfully! Logging out...");
      
      setTimeout(() => {
        localStorage.removeItem("bitebloom_user");
        window.location.href = "/login";
      }, 1500);
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to update password: " + err.message);
    } finally {
      setUpdatingPassword(false);
    }
  };

  // Helper values
  const formatActivity = (level) => {
    if (!level) return "Moderately Active";
    return level.replace("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const currentHeight = Number(height) || 0;
  const currentWeight = Number(weight) || 0;
  const bmi = currentHeight > 0 && currentWeight > 0 ? (currentWeight / ((currentHeight / 100) * (currentHeight / 100))).toFixed(1) : 0;

  const getBmiStatus = (val) => {
    const num = Number(val);
    if (num <= 0) return { status: "Not Completed", color: "text-gray-400", bg: "bg-gray-500/10 border-gray-500/20" };
    if (num < 18.5) return { status: "Underweight", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" };
    if (num < 25) return { status: "Healthy", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" };
    if (num < 30) return { status: "Overweight", color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20" };
    return { status: "Obese", color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" };
  };

  const bmiDetails = getBmiStatus(bmi);

  return (
    <DashboardLayout>
      {/* SUCCESS TOAST */}
      {successMsg && (
        <div key={successMsgKey} className="fixed top-6 right-6 z-50 bg-emerald-600/90 border border-emerald-500/40 backdrop-blur-md px-6 py-4 rounded-2xl flex items-center gap-3 text-white shadow-xl animate-slideIn">
          <CheckCircle size={20} className="text-white animate-bounce" />
          <span className="text-xs font-bold uppercase tracking-wider">{successMsg}</span>
        </div>
      )}

      {/* ERROR ALERT */}
      {errorMsg && (
        <div className="mb-6 p-4 bg-red-600/20 border border-red-500/30 rounded-2xl flex items-center gap-3 text-red-300 animate-fadeIn">
          <X size={20} className="text-red-400 flex-shrink-0" />
          <p className="text-xs font-semibold">{errorMsg}</p>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4 animate-fadeIn">
          <div className="bg-orange-500/20 p-3 rounded-xl">
            <User className="text-orange-400" size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight">My Corporate Profile</h1>
            <p className="text-gray-400 mt-1 text-sm">View your basic info, health metrics, target settings, and manage security credentials.</p>
          </div>
        </div>


      </div>

      {loading && !profile ? (
        <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4">
          <Loader2 className="text-orange-500 animate-spin" size={48} />
          <p className="text-gray-400 text-sm">Loading health metrics...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: AVATAR CARD & TARGETS SUMMARY */}
          <div className="lg:col-span-4 flex flex-col gap-6 w-full">
            
            {/* CORPORATE PROFILE CARD */}
            <div className="bg-[#1a0703]/80 border border-[#3a1a10] rounded-3xl pt-24 pb-8 px-6 flex flex-col items-center relative overflow-hidden backdrop-blur-md shadow-xl w-full">
              {/* Banner Gradient */}
              <div className="bg-gradient-to-r from-orange-500 to-red-600 w-full h-24 absolute top-0 left-0" />
              
              {/* Circular Avatar */}
              <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-[#1a0703] bg-[#2a120d] -mt-12 mb-4 group shadow-md flex items-center justify-center">
                {uploadingImage && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
                    <Loader2 className="text-white animate-spin" size={20} />
                  </div>
                )}

                {previewImage ? (
                  <img
                    src={previewImage}
                    alt="Profile Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-orange-400 to-red-600 flex items-center justify-center text-white text-4xl font-black">
                    {profile?.username ? profile.username.charAt(0).toUpperCase() : "U"}
                  </div>
                )}

                {/* Upload Action overlay */}
                <label className="absolute bottom-0 right-0 bg-emerald-500 hover:bg-emerald-600 text-white p-2 rounded-full cursor-pointer transition shadow-md border-2 border-[#1a0703] group-hover:scale-105 active:scale-95 flex items-center justify-center">
                  <Camera size={14} className="text-white" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Username & Subtitle */}
              <h2 className="text-xl font-bold text-white text-center truncate max-w-full mb-1">
                {profile?.username || "Guest User"}
              </h2>
              <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full mb-4">
                👑 Patient Profile Active
              </span>
              <p className="text-xs text-gray-400 mb-6 font-semibold">
                MEMBER ID: BB-2026-00{profile?.profileId || "0"}
              </p>

              <div className="w-full border-t border-[#3a1a10] my-4" />

              {/* Contact Information */}
              <div className="w-full flex flex-col gap-4 text-xs text-gray-300 mt-2">
                <div className="flex items-center gap-3">
                  <Mail size={16} className="text-orange-500" />
                  <span className="truncate">{profile?.email || "N/A"}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone size={16} className="text-orange-500" />
                  <span>{phoneNumber || "No phone number added"}</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin size={16} className="text-orange-500" />
                  <span className="truncate">{location || "No location added"}</span>
                </div>
              </div>
            </div>

            {/* TARGETS & PROGRESS OVERVIEW */}
            <div className="bg-[#1a0703]/80 border border-[#3a1a10] rounded-3xl p-6 flex flex-col gap-5 backdrop-blur-md shadow-xl w-full">
              <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400 mb-1">Targets & Logs Overview</h3>

              {/* Calorie Goal progress */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5 font-medium">
                  <span className="text-gray-400 flex items-center gap-1"><Flame size={12} className="text-orange-500" /> Target Calories</span>
                  <span className="text-white font-bold">{targetCaloriesDisplay || 0} kcal</span>
                </div>
                <div className="w-full h-2 bg-[#2d110b] rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full" style={{ width: "100%" }} />
                </div>
              </div>

              {/* BMI Rating progress */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5 font-medium">
                  <span className="text-gray-400 flex items-center gap-1"><Activity size={12} className="text-orange-500" /> BMI Rating</span>
                  <span className={`font-bold ${bmiDetails.color}`}>{bmi || 0} ({bmiDetails.status})</span>
                </div>
                <div className="w-full h-2 bg-[#2d110b] rounded-full overflow-hidden">
                  <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min((Number(bmi) / 40) * 100, 100)}%` }} />
                </div>
              </div>

              {/* Weight Goal progress */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5 font-medium">
                  <span className="text-gray-400 flex items-center gap-1"><Weight size={12} className="text-orange-500" /> Weight Progress</span>
                  <span className="text-white font-bold">{weight || 0} kg / {targetWeight || 0} kg</span>
                </div>
                <div className="w-full h-2 bg-[#2d110b] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full" 
                    style={{ 
                      width: `${Number(targetWeight) > 0 ? Math.min((Number(weight) / Number(targetWeight)) * 100, 100) : 0}%` 
                    }} 
                  />
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: TAB VIEWPORTS & ACTIONS */}
          <div className="lg:col-span-8 flex flex-col gap-6 w-full">
            
            {/* Horizontal pill navigation */}
            <div className="bg-[#1a0703]/60 p-1.5 rounded-2xl border border-[#3a1a10] flex gap-1.5 overflow-x-auto shadow-md backdrop-blur-md">
              <button
                onClick={() => handleTabClick("basic")}
                className={`${
                  activeTab === "basic"
                    ? "bg-[#25110d] text-orange-500 border border-[#5a2c1f] shadow-md"
                    : "text-gray-400 hover:text-white hover:bg-[#25110d]/40"
                } px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition duration-200`}
              >
                <User size={15} /> Basic Info
              </button>
              <button
                onClick={() => handleTabClick("metrics")}
                className={`${
                  activeTab === "metrics"
                    ? "bg-[#25110d] text-orange-500 border border-[#5a2c1f] shadow-md"
                    : "text-gray-400 hover:text-white hover:bg-[#25110d]/40"
                } px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition duration-200`}
              >
                <Activity size={15} /> Health Metrics
              </button>
              <button
                onClick={() => handleTabClick("target")}
                className={`${
                  activeTab === "target"
                    ? "bg-[#25110d] text-orange-500 border border-[#5a2c1f] shadow-md"
                    : "text-gray-400 hover:text-white hover:bg-[#25110d]/40"
                } px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition duration-200`}
              >
                <Award size={15} /> Target Settings
              </button>
              <button
                onClick={() => handleTabClick("security")}
                className={`${
                  activeTab === "security"
                    ? "bg-[#25110d] text-orange-500 border border-[#5a2c1f] shadow-md"
                    : "text-gray-400 hover:text-white hover:bg-[#25110d]/40"
                } px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition duration-200`}
              >
                <Shield size={15} /> Security
              </button>
            </div>

            {/* TAB CONTAINER */}
            <div className="bg-[#1a0703]/80 border border-[#3a1a10] rounded-3xl p-8 backdrop-blur-md shadow-xl">
              
              {/* BASIC INFO TAB */}
              {activeTab === "basic" && (
                <form onSubmit={handleBasicNext} className="space-y-8 animate-fadeIn">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#3a1a10] pb-3 mb-6">
                      <h3 className="text-lg font-bold flex items-center gap-2 text-white">
                        <User size={18} className="text-orange-500" />
                        Personal Details Info
                      </h3>
                      <span className="text-[10px] text-orange-400/70 font-semibold uppercase tracking-wider">Step 1 of 3</span>
                    </div>
                    <p className="text-xs text-orange-400/80 mb-5 flex items-center gap-1">
                      <span className="text-red-400 font-black text-sm">*</span> Required fields must be filled to proceed.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* USERNAME */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Username / Full Name</label>
                        <input
                          type="text"
                          value={profile?.username || ""}
                          disabled
                          className="w-full bg-[#1b0704]/20 border border-[#3a1a10]/40 rounded-2xl px-4 py-3 text-sm text-gray-500 cursor-not-allowed"
                        />
                      </div>

                      {/* MEMBER ID */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Member ID</label>
                        <input
                          type="text"
                          value={`BB-2026-00${profile?.profileId || "0"}`}
                          disabled
                          className="w-full bg-[#1b0704]/20 border border-[#3a1a10]/40 rounded-2xl px-4 py-3 text-sm text-gray-500 cursor-not-allowed"
                        />
                      </div>

                      {/* EMAIL ADDRESS */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Email Address</label>
                        <input
                          type="email"
                          value={profile?.email || ""}
                          disabled
                          className="w-full bg-[#1b0704]/20 border border-[#3a1a10]/40 rounded-2xl px-4 py-3 text-sm text-gray-500 cursor-not-allowed"
                        />
                      </div>

                      {/* PHONE NUMBER — REQUIRED */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                          Phone Number <span className="text-red-400 ml-0.5">*</span>
                        </label>
                        <input
                          type="text"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="+91 XXXXX XXXXX"
                          className={`w-full bg-[#1b0704]/40 border rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all ${
                            !phoneNumber.trim() ? "border-orange-500/40" : "border-[#3a1a10]"
                          }`}
                        />
                      </div>

                      {/* GENDER — REQUIRED */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                          Gender <span className="text-red-400 ml-0.5">*</span>
                        </label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full bg-[#1b0704] border border-[#3a1a10] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704] transition-all"
                        >
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>

                      {/* AGE — REQUIRED */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                          Age (years) <span className="text-red-400 ml-0.5">*</span>
                        </label>
                        <input
                          type="text"
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          placeholder="e.g. 25"
                          className={`w-full bg-[#1b0704]/40 border rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all ${
                            !age.trim() ? "border-orange-500/40" : "border-[#3a1a10]"
                          }`}
                        />
                      </div>

                      {/* LOCATION — optional */}
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Location</label>
                        <input
                          type="text"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="e.g. Mumbai, India"
                          className="w-full bg-[#1b0704]/40 border border-[#3a1a10] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Next button */}
                  <div className="flex gap-4 justify-end pt-4 border-t border-[#3a1a10]">
                    <button
                      type="submit"
                      className="bg-orange-500 hover:bg-orange-600 transition px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 shadow-lg shadow-orange-500/20 active:scale-95"
                    >
                      Next — Health Metrics →
                    </button>
                  </div>
                </form>
              )}

              {/* HEALTH METRICS TAB */}
              {activeTab === "metrics" && (
                <form onSubmit={handleMetricsNext} className="space-y-8 animate-fadeIn">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#3a1a10] pb-3 mb-6">
                      <h3 className="text-lg font-bold flex items-center gap-2 text-white">
                        <Activity size={18} className="text-orange-500" />
                        Biometrics &amp; Measurements
                      </h3>
                      <span className="text-[10px] text-orange-400/70 font-semibold uppercase tracking-wider">Step 2 of 3</span>
                    </div>
                    <p className="text-xs text-orange-400/80 mb-5 flex items-center gap-1">
                      <span className="text-red-400 font-black text-sm">*</span> Required fields must be filled to proceed.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* HEIGHT — REQUIRED */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                          Height (cm) <span className="text-red-400 ml-0.5">*</span>
                        </label>
                        <input
                          type="text"
                          value={height}
                          onChange={(e) => setHeight(e.target.value)}
                          placeholder="e.g. 175"
                          className={`w-full bg-[#1b0704]/40 border rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all ${
                            !height.trim() ? "border-orange-500/40" : "border-[#3a1a10]"
                          }`}
                        />
                      </div>

                      {/* WEIGHT — REQUIRED */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                          Current Weight (kg) <span className="text-red-400 ml-0.5">*</span>
                        </label>
                        <input
                          type="text"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          placeholder="e.g. 70"
                          className={`w-full bg-[#1b0704]/40 border rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all ${
                            !weight.trim() ? "border-orange-500/40" : "border-[#3a1a10]"
                          }`}
                        />
                      </div>

                      {/* BMI — auto-calculated, read-only */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Body Mass Index (BMI)</label>
                        <input
                          type="text"
                          value={bmi}
                          disabled
                          className="w-full bg-[#1b0704]/20 border border-[#3a1a10]/40 rounded-2xl px-4 py-3 text-sm text-gray-500 cursor-not-allowed font-bold"
                        />
                      </div>

                      {/* BMI Status */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">BMI Status</label>
                        <div className={`w-full border rounded-2xl px-4 py-3 text-sm font-extrabold flex items-center ${bmiDetails.bg} ${bmiDetails.color}`}>
                          {bmiDetails.status}
                        </div>
                      </div>

                      {/* HEALTH CONDITION — REQUIRED */}
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                          Health Condition <span className="text-red-400 ml-0.5">*</span>
                        </label>
                        <input
                          type="text"
                          value={healthCondition}
                          onChange={(e) => setHealthCondition(e.target.value)}
                          placeholder="e.g. Diabetes, Hypertension, None"
                          className={`w-full bg-[#1b0704]/40 border rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all ${
                            !healthCondition.trim() ? "border-orange-500/40" : "border-[#3a1a10]"
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 justify-between pt-4 border-t border-[#3a1a10]">
                    <button
                      type="button"
                      onClick={() => { setActiveTab("basic"); setErrorMsg(""); }}
                      className="bg-[#2a120d] border border-[#3a1a10] hover:bg-[#3a1a10] transition px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2"
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      className="bg-orange-500 hover:bg-orange-600 transition px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 shadow-lg shadow-orange-500/20 active:scale-95"
                    >
                      Next — Target Settings →
                    </button>
                  </div>
                </form>
              )}

              {/* TARGET SETTINGS TAB */}
              {activeTab === "target" && (
                <form onSubmit={handleSave} className="space-y-8 animate-fadeIn">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#3a1a10] pb-3 mb-6">
                      <h3 className="text-lg font-bold flex items-center gap-2 text-white">
                        <Award size={18} className="text-orange-500" />
                        Calorie &amp; Fitness Targets
                      </h3>
                      <span className="text-[10px] text-orange-400/70 font-semibold uppercase tracking-wider">Step 3 of 3</span>
                    </div>
                    <p className="text-xs text-orange-400/80 mb-5 flex items-center gap-1">
                      <span className="text-red-400 font-black text-sm">*</span> Fill required fields — clicking Save Changes will save all info.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* TARGET WEIGHT — REQUIRED */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                          Target Weight (kg) <span className="text-red-400 ml-0.5">*</span>
                        </label>
                        <input
                          type="text"
                          value={targetWeight}
                          onChange={(e) => setTargetWeight(e.target.value)}
                          placeholder="e.g. 65"
                          className={`w-full bg-[#1b0704]/40 border rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all ${
                            !targetWeight.trim() ? "border-orange-500/40" : "border-[#3a1a10]"
                          }`}
                        />
                      </div>

                      {/* ACTIVITY LEVEL — REQUIRED */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                          Activity Level <span className="text-red-400 ml-0.5">*</span>
                        </label>
                        <select
                          value={activityLevel}
                          onChange={(e) => setActivityLevel(e.target.value)}
                          className="w-full bg-[#1b0704] border border-[#3a1a10] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704] transition-all"
                        >
                          <option value="SEDENTARY">Sedentary (Little/No Exercise)</option>
                          <option value="LIGHTLY_ACTIVE">Lightly Active (1-3 Days/Week)</option>
                          <option value="MODERATELY_ACTIVE">Moderately Active (3-5 Days/Week)</option>
                          <option value="VERY_ACTIVE">Very Active (6-7 Days/Week)</option>
                          <option value="EXTREMELY_ACTIVE">Extremely Active (Athletic/Double Workout)</option>
                        </select>
                      </div>

                      {/* TARGET CALORIES — auto-calculated */}
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Daily Target Calories</label>
                        <div className="w-full bg-[#1b0704]/20 border border-[#3a1a10]/40 rounded-2xl px-4 py-3 text-sm text-orange-400 font-bold flex items-center justify-between">
                          <span>{isDieticianOverride ? "Dietician Assigned Target:" : "Calculated Recommendation:"}</span>
                          <span className="text-lg font-black">{targetCaloriesDisplay} kcal/day</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Summary of required fields status */}
                  <div className="bg-[#120401]/60 border border-[#3a1a10] rounded-2xl px-5 py-4 text-xs text-gray-400 space-y-1.5">
                    <p className="font-bold text-orange-400 uppercase tracking-wider mb-2 text-[10px]">Profile Completion Checklist</p>
                    <div className="flex items-center gap-2">{phoneNumber.trim() ? <span className="text-emerald-400">✓</span> : <span className="text-red-400">✗</span>} <span>Phone Number</span></div>
                    <div className="flex items-center gap-2">{age.trim() && Number(age) > 0 ? <span className="text-emerald-400">✓</span> : <span className="text-red-400">✗</span>} <span>Age</span></div>
                    <div className="flex items-center gap-2">{gender ? <span className="text-emerald-400">✓</span> : <span className="text-red-400">✗</span>} <span>Gender</span></div>
                    <div className="flex items-center gap-2">{height.trim() && Number(height) >= 50 ? <span className="text-emerald-400">✓</span> : <span className="text-red-400">✗</span>} <span>Height</span></div>
                    <div className="flex items-center gap-2">{weight.trim() && Number(weight) >= 10 ? <span className="text-emerald-400">✓</span> : <span className="text-red-400">✗</span>} <span>Current Weight</span></div>
                    <div className="flex items-center gap-2">{healthCondition.trim() ? <span className="text-emerald-400">✓</span> : <span className="text-red-400">✗</span>} <span>Health Condition</span></div>
                    <div className="flex items-center gap-2">{targetWeight.trim() && Number(targetWeight) >= 10 ? <span className="text-emerald-400">✓</span> : <span className="text-red-400">✗</span>} <span>Target Weight</span></div>
                  </div>

                  <div className="flex gap-4 justify-between pt-4 border-t border-[#3a1a10]">
                    <button
                      type="button"
                      onClick={() => { setActiveTab("metrics"); setErrorMsg(""); }}
                      className="bg-[#2a120d] border border-[#3a1a10] hover:bg-[#3a1a10] transition px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2"
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95"
                    >
                      {loading ? <><Loader2 size={14} className="animate-spin" /> Saving...</> : <><Save size={14} /> Save Changes</>}
                    </button>
                  </div>
                </form>
              )}

              {/* SECURITY TAB */}
              {activeTab === "security" && (
                <form onSubmit={handlePasswordUpdate} className="space-y-8 animate-fadeIn">
                  <div>
                    <h3 className="text-lg font-bold flex items-center gap-2 border-b border-[#3a1a10] pb-3 text-white mb-6">
                      <Lock size={18} className="text-orange-500" />
                      Security & Account Credentials
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* CURRENT PASSWORD */}
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Current Password</label>
                        <input
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-[#1b0704]/40 border border-[#3a1a10] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all placeholder-gray-600"
                          required
                        />
                      </div>

                      {/* NEW PASSWORD */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">New Password</label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-[#1b0704]/40 border border-[#3a1a10] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all placeholder-gray-600"
                          required
                        />
                      </div>

                      {/* CONFIRM NEW PASSWORD */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Confirm New Password</label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-[#1b0704]/40 border border-[#3a1a10] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/60 focus:bg-[#1b0704]/60 transition-all placeholder-gray-600"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 justify-end pt-4 border-t border-[#3a1a10]">
                    <button
                      type="submit"
                      disabled={updatingPassword}
                      className="bg-emerald-600 hover:bg-emerald-700 transition px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 shadow-lg shadow-emerald-500/10 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {updatingPassword ? (
                        <>
                          <Loader2 size={14} className="animate-spin" /> Updating...
                        </>
                      ) : (
                        <>
                          <Lock size={14} /> Update Password
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

            </div>

          </div>

        </div>
      )}
      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-slideIn {
          animation: slideIn 0.3s ease-out forwards;
        }
      `}</style>
    </DashboardLayout>
  );
}

export default HealthProfile;