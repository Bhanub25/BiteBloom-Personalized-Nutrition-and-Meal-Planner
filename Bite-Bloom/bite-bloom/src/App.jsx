import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import { ToastProvider } from "./components/Toast";
import AppointmentAlertManager from "./components/AppointmentAlertManager";
import DashboardLayout from "./components/DashboardLayout";

import Home from "./components/Home";
import Features from "./components/Features";
import DietPlans from "./components/DietPlans";
import Dieticians from "./components/Dieticians";
import Articles from "./components/Articles";
import Contact from "./components/Contact";

import UserLogin from "./components/UserLogin";
import UserSignup from "./components/UserSignup";

/* USER COMPONENTS */
import UserDashboard from "./components/UserDashboard";
import HealthProfile from "./components/HealthProfile";
import MyGoals from "./components/MyGoals";
import MealPlan from "./components/MealPlan";
import Nutrition from "./components/Nutrition";
import Reports from "./components/Reports";
import Chat from "./components/Chat";

/* DIETICIAN COMPONENTS */
import DieticianDashboard from "./components/Dieticiandashboard";
import AssignedClients from "./components/AssignedClients";
import CreateMealPlan from "./components/CreateMealPlan";
import ProgressAnalytics from "./components/ProgressAnalytics";
import ConsultationNotes from "./components/ConsultationNotes";
import WriteNotes from "./components/WriteNotes";
import Schedule from "./components/Schedule";
import DieticianChat from "./components/DieticianChat";

/* ARTICLE PAGE */
import Article2 from "./components/Article2";

/* ADMIN COMPONENTS */
import AdminDashboard from "./components/AdminDashboard";
import ManageUsers from "./components/ManageUsers";
import ManageDieticians from "./components/ManageDieticians";
import FoodDatabase from "./components/FoodDatabase";
import AdminReports from "./components/AdminReports";
import Subscriptions from "./components/Subscriptions";
import ActivityLogs from "./components/ActivityLogs";
import AdminArticles from "./components/AdminArticles";
import AdminGoals from "./components/AdminGoals";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";
import UserSubscription from "./components/UserSubscription";

function App() {

  const location = useLocation();

  /* ROUTES WHERE NAVBAR SHOULD BE HIDDEN */
  const hideNavbarRoutes = [

    /* USER */
    "/user-dashboard",
    "/health-profile",
    "/my-goals",
    "/meal-plan",
    "/nutrition",
    "/reports",
    "/chat",
    "/subscription",

    /* ARTICLES */
    "/articles-page",

    /* DIETICIAN */
    "/dietician-dashboard",
    "/assigned-clients",
    "/create-meal-plan",
    "/progress-analytics",
    "/consultation-notes",
    "/write-notes",
    "/schedule",
    "/dietician-chat",

    /* ADMIN */
    "/admin-dashboard",
    "/manage-users",
    "/manage-dieticians",
    "/food-database",
    "/admin-reports",
    "/subscriptions",
    "/activity-logs",
    "/manage-articles",
    "/admin-goals",
  ];

  const shouldHideNavbar =
    hideNavbarRoutes.includes(location.pathname);

  return (
    <ToastProvider>
      <AppointmentAlertManager />
      {/* SHOW NAVBAR ONLY ON PUBLIC PAGES */}
      {!shouldHideNavbar && <Navbar />}

      {/* ROUTES */}
      <Routes>

        {/* HOME */}
        <Route
          path="/"
          element={<Home />}
        />

        {/* PUBLIC PAGES */}
        <Route
          path="/features"
          element={<Features />}
        />

        <Route
          path="/plans"
          element={<DietPlans />}
        />

        <Route
          path="/dieticians"
          element={<Dieticians />}
        />

        <Route
          path="/articles"
          element={<Articles />}
        />

        <Route
          path="/contact"
          element={<Contact />}
        />

        {/* LOGIN */}
        <Route
          path="/login"
          element={<UserLogin />}
        />

        {/* SIGNUP */}
        <Route
          path="/signup"
          element={<UserSignup />}
        />

        {/* USER ROUTES */}
        <Route
          path="/user-dashboard"
          element={<UserDashboard />}
        />

        <Route
          path="/health-profile"
          element={<HealthProfile />}
        />

        <Route
          path="/my-goals"
          element={<MyGoals />}
        />

        <Route
          path="/meal-plan"
          element={<MealPlan />}
        />

        <Route
          path="/nutrition"
          element={<Nutrition />}
        />

        <Route
          path="/reports"
          element={<Reports />}
        />

        <Route
          path="/chat"
          element={<Chat />}
        />

        <Route
          path="/subscription"
          element={
            <DashboardLayout>
              <UserSubscription />
            </DashboardLayout>
          }
        />



        {/* DIETICIAN ROUTES */}
        <Route
          path="/dietician-dashboard"
          element={<DieticianDashboard />}
        />

        <Route
          path="/assigned-clients"
          element={<AssignedClients />}
        />

        <Route
          path="/create-meal-plan"
          element={<CreateMealPlan />}
        />

        <Route
          path="/progress-analytics"
          element={<ProgressAnalytics />}
        />

        <Route
          path="/consultation-notes"
          element={<ConsultationNotes />}
        />

        <Route
          path="/write-notes"
          element={<WriteNotes />}
        />

        <Route
          path="/schedule"
          element={<Schedule />}
        />

        <Route
          path="/dietician-chat"
          element={<DieticianChat />}
        />

        {/* ARTICLE PAGE */}
        <Route
          path="/articles-page"
          element={<Article2 />}
        />

        {/* ADMIN ROUTES */}
        <Route
          path="/admin-dashboard"
          element={<AdminDashboard />}
        />

        <Route
          path="/manage-users"
          element={<ManageUsers />}
        />

        <Route
          path="/manage-dieticians"
          element={<ManageDieticians />}
        />

        <Route
          path="/food-database"
          element={<FoodDatabase />}
        />



        <Route
          path="/admin-reports"
          element={<AdminReports />}
        />

        <Route
          path="/subscriptions"
          element={<Subscriptions />}
        />

        <Route
          path="/activity-logs"
          element={<ActivityLogs />}
        />

        <Route
          path="/manage-articles"
          element={<AdminArticles />}
        />

        <Route
          path="/admin-goals"
          element={<AdminGoals />}
        />

        {/* 404 PAGE */}
        <Route
          path="*"
          element={
            <div className="min-h-screen bg-black text-white flex items-center justify-center text-3xl font-bold">
              404 - Page Not Found
            </div>
          }
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

      </Routes>
    </ToastProvider>
  );
}

export default App;