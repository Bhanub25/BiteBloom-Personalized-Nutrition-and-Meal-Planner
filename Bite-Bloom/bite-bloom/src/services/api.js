import axios from "axios";

// Simple encryption helper to obfuscate password payload in console/network tab
function encryptPassword(password) {
  if (!password) return password;
  const key = "BiteBloomSecretKey";
  let result = "";
  for (let i = 0; i < password.length; i++) {
    result += String.fromCharCode(password.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result);
}

// ==========================================
// GLOBALLY LOG ALL API CALLS TO CONSOLE
// ==========================================
// 1. Log Fetch
const originalFetch = window.fetch;

let _cachedDietPlanGoal = null;
let _lastDietPlanFetch = 0;

async function getActiveDietPlanCalorieGoal() {
  const now = Date.now();
  if (_cachedDietPlanGoal !== null && (now - _lastDietPlanFetch) < 10000) {
    return _cachedDietPlanGoal;
  }
  try {
    const userStr = localStorage.getItem("bitebloom_user");
    const headers = { "Content-Type": "application/json" };
    if (userStr) {
      const u = JSON.parse(userStr);
      if (u.token) {
        headers["Authorization"] = `Bearer ${u.token}`;
      }
    }
    const hostname = window.location.hostname;
    const host = (hostname === 'localhost' || hostname === '127.0.0.1') ? hostname : (import.meta.env.VITE_LOCAL_IP || hostname);
    const adminApiUrl = `http://${host}:8082`;
    
    const res = await originalFetch(`${adminApiUrl}/api/common/diet-plans/my`, {
      headers
    });
    if (res.ok) {
      const payload = await res.json();
      const plans = payload.data;
      if (Array.isArray(plans) && plans.length > 0) {
        const activePlan = plans.find(p => p.status === "ACTIVE") || plans[0];
        if (activePlan && activePlan.dailyCalories && activePlan.dailyCalories > 0) {
          _cachedDietPlanGoal = activePlan.dailyCalories;
          _lastDietPlanFetch = now;
          return _cachedDietPlanGoal;
        }
      }
    }
  } catch (e) {
    // ignore
  }
  _cachedDietPlanGoal = 0;
  _lastDietPlanFetch = now;
  return 0;
}

window.fetch = async (...args) => {
  const [url, config] = args;
  const method = config?.method || 'GET';
  console.log(`%c[FETCH Req] %c${method} %c${url}`, 'color: #3b82f6; font-weight: bold;', 'color: #f97316; font-weight: bold;', 'color: inherit;');
  if (config?.body) {
    try { console.log("Payload:", JSON.parse(config.body)); } 
    catch { console.log("Payload:", config.body); }
  }
  
  try {
    const res = await originalFetch(...args);
    const resClone = res.clone();
    resClone.json().then(async (data) => {
      if (url && url.includes('/api/calories/today') && data) {
        const overrideGoal = await getActiveDietPlanCalorieGoal();
        if (overrideGoal > 0) {
          data.targetCalories = overrideGoal;
          if (data.remainingCalories !== undefined) {
            data.remainingCalories = overrideGoal - (data.consumedCalories || 0);
          }
        }
      }
      console.log(`%c[FETCH Res] %c${method} %c${url}`, 'color: #22c55e; font-weight: bold;', 'color: #f97316; font-weight: bold;', 'color: inherit;', data);
    }).catch(() => {
      console.log(`%c[FETCH Res] %c${method} %c${url}`, 'color: #22c55e; font-weight: bold;', 'color: #f97316; font-weight: bold;', 'color: inherit;', '(No JSON)');
    });

    // Auto-logout on expired/invalid token for fetch calls
    if ((res.status === 401 || res.status === 403) && method !== 'GET') {
      const userStr = localStorage.getItem("bitebloom_user");
      if (userStr) {
        try {
          const u = JSON.parse(userStr);
          if (u?.token && !window.location.pathname.includes('/login')) {
            localStorage.removeItem("bitebloom_user");
            alert("Your session has expired. Please log in again.");
            window.location.href = "/login";
          }
        } catch(e) { /* ignore */ }
      }
    }

    return res;
  } catch (err) {
    console.error(`[FETCH Err] ${method} ${url}`, err);
    throw err;
  }
};

// 2. Log Axios
axios.interceptors.request.use(request => {
  console.log(`%c[AXIOS Req] %c${request.method?.toUpperCase()} %c${request.url}`, 'color: #8b5cf6; font-weight: bold;', 'color: #f97316; font-weight: bold;', 'color: inherit;');
  if (request.data) console.log("Payload:", request.data);
  return request;
});
axios.interceptors.response.use(async (response) => {
  if (response.config.url && (response.config.url.endsWith('/profile') || response.config.url.endsWith('/profile/update'))) {
    try {
      const overrideGoal = await getActiveDietPlanCalorieGoal();
      if (overrideGoal > 0) {
        response.data.targetCalories = overrideGoal;
      }
    } catch (e) {
      // ignore
    }
  }
  console.log(`%c[AXIOS Res] %c${response.config.method?.toUpperCase()} %c${response.config.url}`, 'color: #22c55e; font-weight: bold;', 'color: #f97316; font-weight: bold;', 'color: inherit;', response.data);
  return response;
}, error => {
  console.error(`[AXIOS Err]`, error);
  // Auto-logout on expired/invalid token
  if (error?.response?.status === 401 || error?.response?.status === 403) {
    const userStr = localStorage.getItem("bitebloom_user");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        // Only auto-redirect if not already on login page
        if (u?.token && !window.location.pathname.includes('/login') && !window.location.pathname === '/') {
          localStorage.removeItem("bitebloom_user");
          alert("Your session has expired. Please log in again.");
          window.location.href = "/login";
        }
      } catch(e) { /* ignore */ }
    }
  }
  return Promise.reject(error);
});
// ==========================================

const getApiHost = (defaultPort) => {
  const hostname = window.location.hostname;
  const host = (hostname === 'localhost' || hostname === '127.0.0.1') ? hostname : (import.meta.env.VITE_LOCAL_IP || hostname);
  return `http://${host}:${defaultPort}`;
};

const USER_API = getApiHost("8081");
const ADMIN_API = getApiHost("8082");

function getHeaders() {
  const userStr = localStorage.getItem("bitebloom_user");
  const headers = { "Content-Type": "application/json" };
  if (userStr) {
    try {
      const u = JSON.parse(userStr);
      if (u.token) {
        headers["Authorization"] = `Bearer ${u.token}`;
      }
    } catch (e) {
      console.error(e);
    }
  }
  return headers;
}

// ==========================================
// SIMPLE IN-MEMORY CACHE FOR FREQUENT APIs
// Prevents duplicate network calls when multiple
// components request the same data at once.
// ==========================================
const _apiCache = {};
function cachedFetch(key, fetchFn, ttlMs = 30000) {
  const now = Date.now();
  const entry = _apiCache[key];
  // Return cached result if still fresh
  if (entry && entry.data && (now - entry.time) < ttlMs) {
    return Promise.resolve(entry.data);
  }
  // Deduplicate in-flight requests (same key called while first is pending)
  if (entry && entry.pending) {
    return entry.pending;
  }
  const promise = fetchFn().then(data => {
    _apiCache[key] = { data, time: Date.now(), pending: null };
    return data;
  }).catch(err => {
    // Clear failed entry so next call retries
    if (_apiCache[key]) _apiCache[key].pending = null;
    throw err;
  });
  _apiCache[key] = { ...(entry || {}), pending: promise };
  return promise;
}
function invalidateCache(keyPrefix) {
  Object.keys(_apiCache).forEach(k => {
    if (k.startsWith(keyPrefix)) delete _apiCache[k];
  });
}

// ================= AUTH APIs =================
export async function loginUser(username, password) {
  const res = await fetch(`${USER_API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: encryptPassword(password) }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Login failed");
  }
  return res.json();
}

export async function loginAdmin(username, password) {
  const res = await fetch(`${ADMIN_API}/api/admin/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: encryptPassword(password) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Admin login failed");
  return data.data; // ApiResponse wrapper
}

export async function loginDietician(username, password) {
  const res = await fetch(`${ADMIN_API}/api/dietician/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: encryptPassword(password) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Dietician login failed");
  return data.data;
}

export async function forgotPassword(email) {
  const res = await fetch(`${USER_API}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Could not send reset email");
  }
  return res.json();
}

export async function resetPassword(token, newPassword) {
  const res = await fetch(`${USER_API}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, newPassword: encryptPassword(newPassword) }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Reset failed");
  }
  return res.json();
}

export async function registerUser(username, email, password) {
  const res = await fetch(`${USER_API}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password: encryptPassword(password) }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Registration failed");
  }
  return res.json();
}

// ================= PROFILE APIs =================
export async function getProfile() {
  return cachedFetch('profile', async () => {
    try {
      const res = await axios.get(`${USER_API}/profile`, {
        headers: getHeaders()
      });
      return res.data;
    } catch (err) {
      const error = new Error(err.response?.data?.message || err.message || "Failed to fetch profile");
      error.status = err.response?.status;
      throw error;
    }
  }, 30000);
}

export async function updateProfile(profileData) {
  try {
    const res = await axios.put(`${USER_API}/profile/update`, profileData, {
      headers: getHeaders()
    });
    invalidateCache('profile');
    return res.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message || "Failed to update profile");
  }
}

export async function uploadProfileImage(base64Image) {
  try {
    const res = await axios.post(`${USER_API}/profile/upload-image`, { image: base64Image }, {
      headers: getHeaders()
    });
    invalidateCache('profile');
    return res.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message || "Failed to upload profile image");
  }
}

// ================= WATER LOG APIs =================
export async function logWater(amount) {
  invalidateCache('today_water');
  const res = await fetch(`${USER_API}/api/water`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ amount })
  });
  if (!res.ok) throw new Error("Failed to log water");
  return res.json();
}

export async function getTodayWater() {
  return cachedFetch('today_water', async () => {
    const res = await fetch(`${USER_API}/api/water/today`, {
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to fetch today water");
    return res.json();
  }, 10000);
}

export async function resetTodayWater() {
  invalidateCache('today_water');
  const res = await fetch(`${USER_API}/api/water/today`, {
    method: "DELETE",
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to reset water");
  return res.json();
}

export async function getWaterHistory() {
  const res = await fetch(`${USER_API}/api/water/history`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch water history");
  return res.json();
}

// ================= WEIGHT PROGRESS APIs =================
export async function logWeight(weight, bmi) {
  invalidateCache('weight_history');
  invalidateCache('profile'); // profile weight might change
  const res = await fetch(`${USER_API}/api/weight-history`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ weight, bmi })
  });
  if (!res.ok) throw new Error("Failed to log weight progress");
  return res.json();
}

export async function getWeightHistory() {
  return cachedFetch('weight_history', async () => {
    const res = await fetch(`${USER_API}/api/weight-history`, {
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to fetch weight history");
    return res.json();
  }, 30000);
}

// ================= GOAL APIs =================
export async function saveGoal(goalType, targetWeight) {
  invalidateCache('active_goal');
  invalidateCache('profile'); // profile targets might change
  const res = await fetch(`${USER_API}/api/goals`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ goalType, targetWeight })
  });
  if (!res.ok) throw new Error("Failed to save goal");
  return res.json();
}

export async function getActiveGoal() {
  return cachedFetch('active_goal', async () => {
    const res = await fetch(`${USER_API}/api/goals/my`, {
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to fetch active goal");
    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }, 30000);
}

export async function getGoalHistory() {
  const res = await fetch(`${USER_API}/api/goals/history`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch goal history");
  return res.json();
}

// ================= NUTRITION / CALORIE LOG APIs =================
export async function logCalorie(foodName, calories, mealType, date = null) {
  invalidateCache('today_calories');
  const res = await fetch(`${USER_API}/api/calories`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ foodName, calories, mealType, date })
  });
  if (!res.ok) throw new Error("Failed to log calorie intake");
  return res.json();
}

export async function getTodayCalorieSummary() {
  return cachedFetch('today_calories', async () => {
    const res = await fetch(`${USER_API}/api/calories/today`, {
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to fetch today calorie summary");
    const data = await res.json();
    try {
      const overrideGoal = await getActiveDietPlanCalorieGoal();
      if (overrideGoal > 0) {
        data.targetCalories = overrideGoal;
        if (data.remainingCalories !== undefined) {
          data.remainingCalories = overrideGoal - (data.consumedCalories || 0);
        }
      }
    } catch (e) {
      // ignore
    }
    return data;
  }, 10000);
}

export async function resetTodayCalories() {
  invalidateCache('today_calories');
  const res = await fetch(`${USER_API}/api/calories/today`, {
    method: "DELETE",
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to reset today calorie logs");
  return res;
}

export async function getCalorieHistory() {
  const res = await fetch(`${USER_API}/api/calories/history`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch calorie history");
  return res.json();
}

export async function getUserCalorieHistory(userId) {
  const res = await fetch(`${USER_API}/api/internal/users/${userId}/calories`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch user calorie history");
  return res.json();
}

export async function getUserWeightHistory(userId) {
  const res = await fetch(`${USER_API}/api/internal/users/${userId}/weight-history`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch user weight history");
  return res.json();
}


// ================= APPOINTMENT APIs =================
export async function bookAppointment(dieticianId, appointmentDate, reason, notes = "") {
  invalidateCache('my_appointments');
  const res = await fetch(`${USER_API}/api/appointments`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ dieticianId, appointmentDate, reason, notes })
  });
  if (!res.ok) throw new Error("Failed to book appointment");
  return res.json();
}

export async function getMyAppointments() {
  return cachedFetch('my_appointments', async () => {
    const res = await fetch(`${USER_API}/api/appointments/my`, {
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to fetch appointments");
    return res.json();
  }, 30000);
}

// ================= DIETICIAN COMMON APIs =================
export async function getDieticians() {
  return cachedFetch('dieticians', async () => {
    const res = await fetch(`${ADMIN_API}/api/common/dieticians`, {
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to fetch dieticians list");
    const payload = await res.json();
    return payload.data;
  }, 30000);
}

export async function rateDietician(dieticianId, rating) {
  const res = await fetch(`${ADMIN_API}/api/common/dieticians/${dieticianId}/rate`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ rating }),
  });
  if (!res.ok) throw new Error("Failed to submit rating");
  const payload = await res.json();
  return payload.data;
}

export async function getCommonUsers() {
  const res = await fetch(`${ADMIN_API}/api/common/users`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch users list");
  const payload = await res.json();
  return payload.data;
}

export async function getMyRecommendations() {
  const res = await fetch(`${ADMIN_API}/api/common/recommendations/my`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch nutrition recommendations");
  const payload = await res.json();
  return payload.data;
}

// ================= CHAT SYSTEM APIs =================
export async function getChatHistory(email1, email2) {
  const res = await fetch(`${ADMIN_API}/api/chat/history?email1=${encodeURIComponent(email1)}&email2=${encodeURIComponent(email2)}`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch chat history");
  const payload = await res.json();
  return payload.data;
}

export async function sendChatMessage(senderEmail, senderRole, receiverEmail, receiverRole, text, videoSessionLink = null) {
  const res = await fetch(`${ADMIN_API}/api/chat/send`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ senderEmail, senderRole, receiverEmail, receiverRole, text, videoSessionLink })
  });
  if (!res.ok) throw new Error("Failed to send chat message");
  const payload = await res.json();
  return payload.data;
}

export async function getUnreadChatCount(receiverEmail, senderEmail) {
  const res = await fetch(`${ADMIN_API}/api/chat/unread-count?receiverEmail=${encodeURIComponent(receiverEmail)}&senderEmail=${encodeURIComponent(senderEmail)}`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch unread chat count");
  const payload = await res.json();
  return payload.data;
}

export async function markChatAsRead(receiverEmail, senderEmail) {
  const res = await fetch(`${ADMIN_API}/api/chat/mark-read`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ receiverEmail, senderEmail })
  });
  if (!res.ok) throw new Error("Failed to mark messages as read");
  const payload = await res.json();
  return payload.data;
}

// ================= CONSULTATION NOTE APIs =================
export async function getConsultationNotes() {
  const res = await fetch(`${ADMIN_API}/api/dietician/notes`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch consultation notes");
  const payload = await res.json();
  return payload.data;
}

export async function createConsultationNote(noteData) {
  const res = await fetch(`${ADMIN_API}/api/dietician/notes`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(noteData)
  });
  if (!res.ok) throw new Error("Failed to create consultation note");
  const payload = await res.json();
  return payload.data;
}

export async function updateConsultationNote(id, noteData) {
  const res = await fetch(`${ADMIN_API}/api/dietician/notes/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(noteData)
  });
  if (!res.ok) throw new Error("Failed to update consultation note");
  const payload = await res.json();
  return payload.data;
}

export async function deleteConsultationNote(id) {
  const res = await fetch(`${ADMIN_API}/api/dietician/notes/${id}`, {
    method: "DELETE",
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to delete consultation note");
  const payload = await res.json();
  return payload.data;
}

// ================= FOOD DATABASE APIs =================
export async function getFoodItems() {
  const res = await fetch(`${ADMIN_API}/api/foods`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch food items");
  const payload = await res.json();
  return payload.data;
}

export async function createFoodItem(foodData) {
  const res = await fetch(`${ADMIN_API}/api/foods`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(foodData)
  });
  if (!res.ok) {
    let msg = `Failed to create food item (HTTP ${res.status})`;
    try { const e = await res.json(); msg = e.message || msg; } catch(_) {}
    throw new Error(msg);
  }
  const payload = await res.json();
  return payload.data;
}

export async function updateFoodItem(id, foodData) {
  const res = await fetch(`${ADMIN_API}/api/foods/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(foodData)
  });
  if (!res.ok) {
    let msg = `Failed to update food item (HTTP ${res.status})`;
    try { const e = await res.json(); msg = e.message || msg; } catch(_) {}
    throw new Error(msg);
  }
  const payload = await res.json();
  return payload.data;
}

export async function deleteFoodItem(id) {
  const res = await fetch(`${ADMIN_API}/api/foods/${id}`, {
    method: "DELETE",
    headers: getHeaders()
  });
  if (!res.ok) {
    let msg = `Failed to delete food item (HTTP ${res.status})`;
    try { const e = await res.json(); msg = e.message || msg; } catch(_) {}
    throw new Error(msg);
  }
  const payload = await res.json();
  return payload.data;
}

// ================= DIETICIAN DASHBOARD APIs =================
export async function getDieticianDashboard() {
  const res = await fetch(`${ADMIN_API}/api/dietician/dashboard`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch dietician dashboard");
  const payload = await res.json();
  return payload.data;
}

export async function updateAppointmentStatus(id, status) {
  const res = await fetch(`${ADMIN_API}/api/dietician/appointments/${id}/status`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify({ status })
  });
  if (!res.ok) throw new Error("Failed to update appointment status");
  const payload = await res.json();
  return payload.data;
}

export async function addNutritionRecommendation(recData) {
  const res = await fetch(`${ADMIN_API}/api/dietician/recommendations`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(recData)
  });
  if (!res.ok) throw new Error("Failed to create recommendation");
  const payload = await res.json();
  return payload.data;
}

// ================= ADMIN DASHBOARD APIs =================
export async function getAdminDashboard() {
  const res = await fetch(`${ADMIN_API}/api/admin/dashboard`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch admin dashboard");
  const payload = await res.json();
  return payload.data;
}

export async function getAdminUsers() {
  const res = await fetch(`${ADMIN_API}/api/admin/users`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch users");
  const payload = await res.json();
  return payload.data;
}

export async function getAdminAppointments() {
  const res = await fetch(`${USER_API}/api/admin/appointments`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch admin appointments");
  const payload = await res.json();
  return payload.data;
}

export async function getAdminDietPlans() {
  const res = await fetch(`${ADMIN_API}/api/admin/diet-plans`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch admin diet plans");
  const payload = await res.json();
  return payload.data;
}

export async function getAdminConsultationNotes() {
  const res = await fetch(`${ADMIN_API}/api/admin/consultation-notes`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch admin consultation notes");
  const payload = await res.json();
  return payload.data;
}

export async function getAdminRecommendations() {
  const res = await fetch(`${ADMIN_API}/api/admin/recommendations`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch admin recommendations");
  const payload = await res.json();
  return payload.data;
}

export async function getAdminReports() {
  const res = await fetch(`${ADMIN_API}/api/admin/reports`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch reports");
  const payload = await res.json();
  return payload.data;
}

export async function updateAdminReport(id, reportData) {
  const res = await fetch(`${ADMIN_API}/api/admin/reports/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(reportData)
  });
  if (!res.ok) throw new Error("Failed to update report");
  const payload = await res.json();
  return payload.data;
}

export async function createAdminReport(reportData) {
  const res = await fetch(`${ADMIN_API}/api/admin/reports`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(reportData)
  });
  if (!res.ok) throw new Error("Failed to create report");
  const payload = await res.json();
  return payload.data;
}


export async function getAdminDieticians() {
  const res = await fetch(`${ADMIN_API}/api/admin/dieticians`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch dieticians");
  const payload = await res.json();
  return payload.data;
}

export async function createAdminDietician(dieticianData) {
  const res = await fetch(`${ADMIN_API}/api/admin/dieticians`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(dieticianData)
  });
  if (!res.ok) throw new Error("Failed to create dietician");
  const payload = await res.json();
  return payload.data;
}

export async function updateAdminDietician(id, dieticianData) {
  const res = await fetch(`${ADMIN_API}/api/admin/dieticians/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(dieticianData)
  });
  if (!res.ok) throw new Error("Failed to update dietician");
  const payload = await res.json();
  return payload.data;
}

export async function deleteAdminDietician(id) {
  const res = await fetch(`${ADMIN_API}/api/admin/dieticians/${id}`, {
    method: "DELETE",
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to delete dietician");
  const payload = await res.json();
  return payload.data;
}

export async function assignPatientsToDietician(id, userEmails) {
  const res = await fetch(`${ADMIN_API}/api/admin/dieticians/${id}/assign`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify(userEmails)
  });
  if (!res.ok) throw new Error("Failed to assign patients");
  const payload = await res.json();
  return payload.data;
}

export async function createAdminArticle(articleData) {
  const res = await fetch(`${ADMIN_API}/api/admin/articles`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(articleData)
  });
  if (!res.ok) throw new Error("Failed to create article");
  const payload = await res.json();
  return payload.data;
}

export async function deleteAdminArticle(id) {
  const res = await fetch(`${ADMIN_API}/api/admin/articles/${id}`, {
    method: "DELETE",
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to delete article");
  const payload = await res.json();
  return payload.data;
}

// ── Admin Notifications ──────────────────────────────────────────
export async function getAdminNotifications() {
  const res = await fetch(`${ADMIN_API}/api/admin/notifications`, {
    headers: getHeaders()
  });
  if (!res.ok) return [];
  const payload = await res.json();
  return payload.data || [];
}

export async function createAdminNotification(notification) {
  const res = await fetch(`${ADMIN_API}/api/admin/notifications`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(notification)
  });
  if (!res.ok) return null;
  const payload = await res.json();
  return payload.data;
}

export async function dismissAdminNotification(id) {
  const res = await fetch(`${ADMIN_API}/api/admin/notifications/${id}`, {
    method: "DELETE",
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to dismiss notification");
  return true;
}


export async function getArticles() {
  const res = await fetch(`${ADMIN_API}/api/common/articles`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch articles");
  const payload = await res.json();
  return payload.data;
}

export async function getClientDietPlan(clientId) {
  const res = await fetch(`${ADMIN_API}/api/dietician/plans/client/${encodeURIComponent(clientId)}`, {
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to fetch client diet plan");
  const payload = await res.json();
  return payload.data;
}

export async function createDietPlan(planData) {
  invalidateCache('my_diet_plans');
  invalidateCache('today_calories');
  const res = await fetch(`${ADMIN_API}/api/dietician/plans`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(planData)
  });
  if (!res.ok) throw new Error("Failed to create diet plan");
  const payload = await res.json();
  return payload.data;
}

export async function updateDietPlan(id, planData) {
  invalidateCache('my_diet_plans');
  invalidateCache('today_calories');
  const res = await fetch(`${ADMIN_API}/api/dietician/plans/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(planData)
  });
  if (!res.ok) throw new Error("Failed to update diet plan");
  const payload = await res.json();
  return payload.data;
}

export async function getMyDietPlans() {
  return cachedFetch('my_diet_plans', async () => {
    const res = await fetch(`${ADMIN_API}/api/common/diet-plans/my`, {
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to fetch my diet plans");
    const payload = await res.json();
    return payload.data;
  }, 30000);
}

export async function blockAdminUser(id, active) {
  const res = await fetch(`${ADMIN_API}/api/admin/users/${id}/block`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify({ active })
  });
  if (!res.ok) throw new Error("Failed to toggle block status");
  const payload = await res.json();
  return payload.data;
}

export async function deleteAdminUser(id) {
  const res = await fetch(`${ADMIN_API}/api/admin/users/${id}`, {
    method: "DELETE",
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to delete user");
  const payload = await res.json();
  return payload.data;
}

export async function changePassword(currentPassword, newPassword) {
  try {
    const res = await axios.put(`${USER_API}/profile/change-password`, {
      currentPassword: encryptPassword(currentPassword),
      newPassword: encryptPassword(newPassword)
    }, {
      headers: getHeaders()
    });
    return res.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message || "Failed to change password");
  }
}

export async function updateChatMessage(id, text) {
  const res = await fetch(`${ADMIN_API}/api/chat/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify({ text })
  });
  if (!res.ok) throw new Error("Failed to update chat message");
  const payload = await res.json();
  return payload.data;
}

export async function getBackendSubscription(email) {
  return cachedFetch(`subscription_${email}`, async () => {
    const res = await fetch(`${USER_API}/api/auth/subscription?email=${encodeURIComponent(email)}`, {
      headers: { "Content-Type": "application/json" }
    });
    if (!res.ok) throw new Error("Failed to check subscription status");
    return res.json();
  }, 30000);
}

export async function saveBackendSubscription(email, subscriptionData) {
  // Invalidate subscription cache so next read fetches fresh data
  invalidateCache(`subscription_${email}`);
  const res = await fetch(`${USER_API}/api/auth/subscription?email=${encodeURIComponent(email)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof subscriptionData === "string" ? subscriptionData : JSON.stringify(subscriptionData)
  });
  if (!res.ok) throw new Error("Failed to save subscription status");
  return res.json();
}

// ================= ADMIN GOALS APIs =================
export async function getAdminGoals() {
  return cachedFetch('admin_goals', async () => {
    const res = await fetch(`${ADMIN_API}/api/common/admin-goals`, {
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to fetch admin goals");
    const payload = await res.json();
    return payload.data;
  }, 30000);
}

export async function saveAdminGoal(goalData) {
  invalidateCache('admin_goals');
  const res = await fetch(`${ADMIN_API}/api/admin/goals`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(goalData)
  });
  if (!res.ok) throw new Error("Failed to save admin goal");
  const payload = await res.json();
  return payload.data;
}

export async function deleteAdminGoal(id) {
  invalidateCache('admin_goals');
  const res = await fetch(`${ADMIN_API}/api/admin/goals/${id}`, {
    method: "DELETE",
    headers: getHeaders()
  });
  if (!res.ok) throw new Error("Failed to delete admin goal");
  const payload = await res.json();
  return payload.data;
}

// ================= RAZORPAY PAYMENT APIs =================

export async function createRazorpayOrder(amount) {
  const res = await fetch(`${USER_API}/api/payment/create-order`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ amount })
  });
  if (!res.ok) throw new Error('Failed to create order');
  return res.json();
}

export async function verifyRazorpayPayment(data) {
  const res = await fetch(`${USER_API}/api/payment/verify`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error('Payment verification failed');
  return res.json();
}

export async function getUsersPublicList() {
  const res = await fetch(`${USER_API}/api/auth/users-list`, {
    headers: { "Content-Type": "application/json" }
  });
  if (!res.ok) throw new Error("Failed to fetch public users list");
  return res.json();
}

export async function simulateGoogleLogin(email, role) {
  const isDietician = role.toLowerCase() === "dietician";
  const url = isDietician
    ? `${ADMIN_API}/api/dietician/auth/google-login?email=${encodeURIComponent(email)}`
    : `${USER_API}/api/auth/google-login?email=${encodeURIComponent(email)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Simulated Google Login failed");
  return isDietician ? data.data : data;
}