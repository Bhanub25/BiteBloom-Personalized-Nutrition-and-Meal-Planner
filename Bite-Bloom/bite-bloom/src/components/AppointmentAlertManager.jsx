import { useEffect, useState } from "react";
import { getMyAppointments } from "../services/api";
import { useToast } from "./Toast";

export default function AppointmentAlertManager() {
  const { showToast } = useToast();
  const [alertedIds, setAlertedIds] = useState([]);

  useEffect(() => {
    const checkAppointments = async () => {
      const userStr = localStorage.getItem("bitebloom_user");
      if (!userStr) return;

      try {
        const u = JSON.parse(userStr);
        // Only run for regular users
        if (u.role !== "user") return;

        const appts = await getMyAppointments();
        const approved = appts.filter(a => String(a.status).toLowerCase() === "approved");
        
        const now = new Date();
        approved.forEach(appt => {
          if (appt.appointmentDate && !alertedIds.includes(appt.id)) {
            const scheduledTime = new Date(appt.appointmentDate);
            const diffMs = now.getTime() - scheduledTime.getTime();

            // Trigger alert when current time reaches the scheduled time (up to 2 minutes window)
            if (diffMs >= 0 && diffMs <= 2 * 60 * 1000) {
              showToast(`🔔 Your scheduled consultation session (${appt.reason || "Consultation"}) is starting now!`, "success", 10000);
              setAlertedIds(prev => [...prev, appt.id]);
            }
          }
        });
      } catch (e) {
        console.error("Error checking appointments for user alert:", e);
      }
    };

    // Check on load
    checkAppointments();

    // Check every 30 seconds
    const interval = setInterval(checkAppointments, 30000);
    return () => clearInterval(interval);
  }, [alertedIds, showToast]);

  return null;
}
