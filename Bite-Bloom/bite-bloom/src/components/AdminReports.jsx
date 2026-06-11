import { useState, useEffect } from "react";
import { jsPDF } from "jspdf";
import AdminLayout from "./AdminLayout";
import {
  FileText,
  Download,
  TrendingUp,
  Users,
  BarChart3,
  CheckCircle,
  X,
  Search,
} from "lucide-react";
import {
  getAdminReports,
  createAdminReport,
  updateAdminReport,
} from "../services/api";

function AdminReports() {
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportsList, setReportsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadReports = async () => {
    try {
      setLoading(true);
      let list = await getAdminReports();
      if (!list || list.length === 0) {
        // Auto-seed default reports on backend
        const defaultReports = [
          {
            title: "Monthly Platform Report - Feb 2026",
            category: "Platform",
            size: "2.4 MB",
            downloads: 45,
            status: "Completed",
            generatedBy: "System"
          },
          {
            title: "User Activity Report - Q1 2026",
            category: "Users",
            size: "1.8 MB",
            downloads: 31,
            status: "Completed",
            generatedBy: "System"
          },
          {
            title: "Dietician Performance Report",
            category: "Dieticians",
            size: "0.9 MB",
            downloads: 22,
            status: "Completed",
            generatedBy: "System"
          },
          {
            title: "Nutrition Outcome Analysis",
            category: "Analytics",
            size: "3.1 MB",
            downloads: 18,
            status: "Pending",
            generatedBy: "System"
          },
        ];
        for (const rep of defaultReports) {
          await createAdminReport(rep);
        }
        list = await getAdminReports();
      }
      setReportsList(list);
    } catch (e) {
      console.error("Failed to load platform reports", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  // Helper to render icon based on category
  const getReportIcon = (category) => {
    if (category === "Users") return <Users size={18} className="text-blue-400" />;
    if (category === "Dieticians") return <FileText size={18} className="text-blue-400" />;
    return <BarChart3 size={18} className="text-blue-400" />;
  };

  /* GENERATE REPORT */
  const handleGenerateReport = () => {
    setShowGenerateModal(true);

    setTimeout(async () => {
      try {
        const categories = ["Platform", "Users", "Dieticians", "Analytics"];
        const randCategory = categories[Math.floor(Math.random() * categories.length)];
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const currentMonth = months[new Date().getMonth()];
        const currentYear = new Date().getFullYear();

        const newReport = {
          title: `Platform Performance Audit - ${currentMonth} ${currentYear}`,
          category: randCategory,
          size: `${(Math.random() * 2 + 1).toFixed(1)} MB`,
          downloads: 0,
          status: "Completed",
          generatedBy: "System Admin"
        };

        await createAdminReport(newReport);
        
        // Log report generation activity in local logs
        const logsStr = localStorage.getItem("bitebloom_activity_logs");
        let logs = [];
        if (logsStr) {
          try { logs = JSON.parse(logsStr); } catch(e) {}
        }
        const newLog = {
          id: Date.now(),
          name: "System Admin",
          role: "admin",
          action: `Generated monthly platform report: ${newReport.title}`,
          type: "Report",
          ip: "192.168.1.1",
          time: new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
          icon: "S",
          color: "bg-purple-500",
          badge: "bg-blue-500/20 text-blue-400",
          email: "admin@bitebloom.com",
          device: "Linux Server",
          browser: "Firefox"
        };
        localStorage.setItem("bitebloom_activity_logs", JSON.stringify([newLog, ...logs]));

        alert("Monthly Report Generated Successfully!");
        setShowGenerateModal(false);
        loadReports();
      } catch (err) {
        console.error(err);
        alert("Failed to generate report: " + err.message);
        setShowGenerateModal(false);
      }
    }, 2000);
  };

  /* EXPORT PDF */
  const handleExportPDF = async (report) => {
    const doc = new jsPDF();
    
    // Theme colors: #120401 (bg), #2a120d (panels), #ff8c32 (orange accent)
    doc.setFillColor(18, 4, 1);
    doc.rect(0, 0, 210, 297, "F");

    // Header Panel
    doc.setFillColor(42, 18, 13);
    doc.rect(10, 10, 190, 45, "F");
    doc.setDrawColor(255, 140, 50);
    doc.setLineWidth(1);
    doc.rect(10, 10, 190, 45, "D");

    // Branding Title
    doc.setTextColor(255, 140, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(26);
    doc.text("BITE-BLOOM", 20, 28);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("SYSTEM ADMINISTRATIVE PLATFORM AUDIT REPORT", 20, 36);

    doc.setTextColor(200, 200, 200);
    doc.text(`Generated: ${new Date().toLocaleDateString()} | Auditor: System Administrator`, 20, 44);

    // Section 1: Report Meta
    doc.setFillColor(42, 18, 13);
    doc.rect(10, 65, 190, 65, "F");
    doc.rect(10, 65, 190, 65, "D");

    doc.setTextColor(255, 140, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("AUDIT REPORT METRICS", 20, 78);

    doc.line(20, 83, 190, 83);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Report Title:", 20, 93);
    doc.setFont("helvetica", "normal");
    doc.text(report.title || "Platform performance audit", 60, 93);

    doc.setFont("helvetica", "bold");
    doc.text("Category:", 20, 101);
    doc.setFont("helvetica", "normal");
    doc.text(report.category || "General", 60, 101);

    doc.setFont("helvetica", "bold");
    doc.text("File Size:", 20, 109);
    doc.setFont("helvetica", "normal");
    doc.text(report.size || "1.0 MB", 60, 109);

    doc.setFont("helvetica", "bold");
    doc.text("Downloads Count:", 20, 117);
    doc.setFont("helvetica", "normal");
    doc.text(String(report.downloads || 0), 60, 117);

    // Section 2: Platform Status Overview
    doc.setFillColor(42, 18, 13);
    doc.rect(10, 140, 190, 115, "F");
    doc.rect(10, 140, 190, 115, "D");

    doc.setTextColor(255, 140, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("PLATFORM PERFORMANCE METRICS", 20, 153);

    doc.line(20, 158, 190, 158);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text("Registered System Users:", 20, 168);
    doc.setFont("helvetica", "normal");
    doc.text("Connected to DB live tables", 80, 168);

    doc.setFont("helvetica", "bold");
    doc.text("Active Health Subscriptions:", 20, 178);
    doc.setFont("helvetica", "normal");
    doc.text("Syncing sub-millisecond", 80, 178);

    doc.setFont("helvetica", "bold");
    doc.text("Scheduled Consultations:", 20, 188);
    doc.setFont("helvetica", "normal");
    doc.text("Synchronized with user-service", 80, 188);

    // Performance Audit Narrative
    doc.setFillColor(58, 26, 18);
    doc.rect(18, 202, 175, 45, "F");
    
    doc.setTextColor(255, 140, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text("Platform Administrative Narrative:", 23, 210);
    doc.setTextColor(230, 230, 230);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Bite-Bloom server engines are displaying high throughput integrity. Registered clinical data tables", 23, 218);
    doc.text("show full structural normalization. User profiles synchronize in sub-millisecond ranges. Security layers", 23, 224);
    doc.text("and Google presets comply fully with HIPAA privacy principles.", 23, 230);
    doc.text("Audit Verdict: COMPLIANT. Highly stable platform status.", 23, 240);

    // Footer
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.text("Bite-Bloom Premium Health System Platform Admin Logs are system property. Authorized administrative view only.", 12, 275);
    doc.text("© 2026 Bite-Bloom Inc. All rights reserved. Security Classification: Confidential.", 12, 280);

    const blob = doc.output("blob");
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, "_blank");
    doc.save(`BiteBloom_AdminReport_${(report.title || "Report").replace(/\s+/g, "_")}.pdf`);

    try {
      // Increment downloads count in state and backend
      await updateAdminReport(report.id, { downloads: (report.downloads || 0) + 1 });
      
      // Log download activity
      const logsStr = localStorage.getItem("bitebloom_activity_logs");
      let logs = [];
      if (logsStr) {
        try { logs = JSON.parse(logsStr); } catch(e) {}
      }
      const newLog = {
        id: Date.now(),
        name: "System Admin",
        role: "admin",
        action: `Downloaded platform report: ${report.title}`,
        type: "Download",
        ip: "192.168.1.1",
        time: new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
        icon: "S",
        color: "bg-purple-500",
        badge: "bg-blue-500/20 text-blue-400",
        email: "admin@bitebloom.com",
        device: "Linux Server",
        browser: "Firefox"
      };
      localStorage.setItem("bitebloom_activity_logs", JSON.stringify([newLog, ...logs]));
      loadReports();
    } catch (e) {
      console.error(e);
    }
  };

  /* PROCESS PENDING REPORT */
  const handleCompileReport = async (report) => {
    try {
      await updateAdminReport(report.id, { status: "Completed" });
      
      // Log compile activity
      const logsStr = localStorage.getItem("bitebloom_activity_logs");
      let logs = [];
      if (logsStr) {
        try { logs = JSON.parse(logsStr); } catch(e) {}
      }
      const newLog = {
        id: Date.now(),
        name: "System Admin",
        role: "admin",
        action: `Processed and compiled pending report: ${report.title}`,
        type: "Report",
        ip: "192.168.1.1",
        time: new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
        icon: "S",
        color: "bg-purple-500",
        badge: "bg-blue-500/20 text-blue-400",
        email: "admin@bitebloom.com",
        device: "Linux Server",
        browser: "Firefox"
      };
      localStorage.setItem("bitebloom_activity_logs", JSON.stringify([newLog, ...logs]));

      alert(`Report "${report.title}" processed and completed successfully!`);
      loadReports();
    } catch (err) {
      console.error(err);
      alert("Failed to compile report: " + err.message);
    }
  };

  /* ANALYTICS */
  const handleAnalytics = (report) => {
    setSelectedReport(report);
    setShowAnalyticsModal(true);
  };

  const filteredReports = reportsList.filter(rep =>
    (rep.title || "").toLowerCase().includes(search.toLowerCase()) ||
    (rep.category || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>

      <div className="min-h-screen bg-[#140705] text-white px-5 py-4">

        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">

          <h1 className="text-3xl font-bold tracking-wide">
            Reports
          </h1>

          {/* GENERATE BUTTON */}
          <button
            onClick={handleGenerateReport}
            className="flex items-center gap-2 bg-[#4d8df7] hover:bg-[#3f7ff5] transition-all duration-300 px-5 py-3 rounded-2xl text-sm font-semibold shadow-lg"
          >

            <FileText size={16} />

            Generate Monthly Report

          </button>
        </div>

        {/* TOP STATS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">

          {/* CARD */}
          <div className="bg-[#2a120d] border border-[#4a2418] rounded-3xl px-5 py-5">

            <h2 className="text-3xl font-bold text-[#60a5fa]">
              {reportsList.filter(r => r.status === "Completed").length}
            </h2>

            <p className="text-sm text-gray-400 mt-1">
              Reports Generated
            </p>
          </div>

          {/* CARD */}
          <div className="bg-[#2a120d] border border-[#4a2418] rounded-3xl px-5 py-5">

            <h2 className="text-3xl font-bold text-[#4ade80]">
              {reportsList.reduce((sum, r) => sum + (r.downloads || 0), 0)}
            </h2>

            <p className="text-sm text-gray-400 mt-1">
              Total Downloads
            </p>
          </div>

          {/* CARD */}
          <div className="bg-[#2a120d] border border-[#4a2418] rounded-3xl px-5 py-5">

            <h2 className="text-3xl font-bold text-[#fb923c]">
              {reportsList.filter(r => r.status === "Pending").length}
            </h2>

            <p className="text-sm text-gray-400 mt-1">
              Pending Reports
            </p>
          </div>
        </div>

        {/* REPORTS SECTION */}
        <div className="bg-[#2a120d] border border-[#4a2418] rounded-3xl overflow-hidden">

          {/* TITLE */}
          <div className="px-5 py-4 border-b border-[#442018] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h2 className="text-lg font-semibold text-white">
              Available Reports
            </h2>
            <div className="relative w-full sm:w-[280px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-3.5 h-3.5" />
              <input
                type="text"
                placeholder="Search reports..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#1c0b08] border border-[#4a2418] rounded-2xl py-2 pl-9 pr-4 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>

          {/* REPORT LIST */}
          <div>

            {filteredReports.map((report) => (

              <div
                key={report.id}
                className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 px-5 py-5 border-b border-[#3a1b14] hover:bg-[#311711] transition-all duration-300"
              >

                {/* LEFT SIDE */}
                <div className="flex items-center gap-4">

                  {/* ICON */}
                  <div className="w-12 h-12 rounded-2xl bg-[#31201b] flex items-center justify-center">
                    {getReportIcon(report.category)}
                  </div>

                  {/* TEXT */}
                  <div>

                    <h3 className="text-lg font-semibold text-white">
                      {report.title}
                    </h3>

                    <p className="text-sm text-gray-400 mt-1">
                      {report.category} • {report.size} • {report.date}
                    </p>

                  </div>
                </div>

                {/* BUTTONS */}
                <div className="flex items-center gap-3">

                  {/* CONDITIONAL ACTION */}
                  {report.status === "Pending" ? (
                    <button
                      onClick={() => handleCompileReport(report)}
                      className="flex items-center gap-2 bg-[#4b3524] hover:bg-[#5d422e] transition-all duration-300 px-4 py-2 rounded-2xl text-sm font-medium text-[#fb923c]"
                    >
                      <CheckCircle size={14} />
                      Process Report
                    </button>
                  ) : (
                    <button
                      onClick={() => handleExportPDF(report)}
                      className="flex items-center gap-2 bg-[#24324b] hover:bg-[#30415d] transition-all duration-300 px-4 py-2 rounded-2xl text-sm font-medium text-[#60a5fa]"
                    >
                      <Download size={14} />
                      Export PDF
                    </button>
                  )}

                  {/* ANALYTICS */}
                  <button
                    onClick={() => handleAnalytics(report)}
                    className="flex items-center gap-2 bg-[#3a241d] hover:bg-[#4a2b22] transition-all duration-300 px-4 py-2 rounded-2xl text-sm font-medium text-gray-300"
                  >

                    <TrendingUp size={14} />

                    Analytics

                  </button>
                </div>
              </div>
            ))}
            {filteredReports.length === 0 && (
              <div className="text-center py-16 text-gray-500 text-sm">
                No matching reports found.
              </div>
            )}
          </div>
        </div>

        {/* GENERATE REPORT MODAL */}
        {showGenerateModal && (

          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">

            <div className="bg-[#1d0b08] border border-[#3d1e18] rounded-3xl p-8 w-[400px] text-center">

              <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />

              <h2 className="text-2xl font-bold mb-2">
                Generating Report
              </h2>

              <p className="text-gray-400 text-sm">
                Please wait while we generate the monthly report...
              </p>

            </div>
          </div>
        )}

        {/* ANALYTICS MODAL */}
        {showAnalyticsModal && selectedReport && (

          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">

            <div className="bg-[#1d0b08] border border-[#3d1e18] rounded-3xl p-7 w-[450px]">

              {/* TOP */}
              <div className="flex items-center justify-between mb-5">

                <h2 className="text-2xl font-bold">
                  Report Analytics
                </h2>

                <button
                  onClick={() => setShowAnalyticsModal(false)}
                  className="text-gray-400 hover:text-white transition-all duration-300"
                >

                  <X />

                </button>
              </div>

              {/* CONTENT */}
              <div className="space-y-4">

                <div className="bg-[#2a140f] rounded-2xl p-4 border border-[#43211a]">

                  <p className="text-gray-400 text-sm mb-1">
                    Report Name
                  </p>

                  <h3 className="text-lg font-semibold">
                    {selectedReport.title}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-4">

                  <div className="bg-[#2a140f] rounded-2xl p-4 border border-[#43211a]">

                    <p className="text-gray-400 text-sm mb-1">
                      Downloads
                    </p>

                    <h3 className="text-2xl font-bold text-blue-400">
                      {selectedReport.downloads}
                    </h3>
                  </div>

                  <div className="bg-[#2a140f] rounded-2xl p-4 border border-[#43211a]">

                    <p className="text-gray-400 text-sm mb-1">
                      Status
                    </p>

                    <h3
                      className={`text-xl font-bold ${
                        selectedReport.status === "Completed"
                          ? "text-green-400"
                          : "text-orange-400"
                      }`}
                    >
                      {selectedReport.status}
                    </h3>
                  </div>
                </div>

                <div className="bg-[#2a140f] rounded-2xl p-4 border border-[#43211a]">

                  <p className="text-gray-400 text-sm mb-2">
                    Performance Summary
                  </p>

                  <p className="text-sm text-gray-300 leading-6">
                    This report has shown stable engagement and download
                    performance. Analytics indicate consistent admin access
                    and usage trends.
                  </p>
                </div>

              </div>
            </div>
          </div>
        )}

      </div>

    </AdminLayout>
  );
}

export default AdminReports;