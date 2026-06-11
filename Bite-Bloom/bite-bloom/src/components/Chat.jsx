import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "./DashboardLayout";
import {
  Send,
  CalendarDays,
  Star,
  Video,
  Play,
  Pause,
  FileText,
  Headphones,
  Paperclip,
  Smile,
  Mic,
  X,
  Check,
  Calendar,
  MapPin,
  Camera,
  Image,
  Search,
  MoreVertical,
  Phone,
  BarChart2,
  UserPlus,
  User
} from "lucide-react";
import {
  getChatHistory,
  sendChatMessage,
  markChatAsRead,
  getMyAppointments,
  getDieticians,
  bookAppointment,
  rateDietician,
  updateChatMessage,
} from "../services/api";

function Chat() {
  const navigate = useNavigate();
  const todayStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  const [currentUser, setCurrentUser] = useState({ name: "Alex Johnson", email: "user@bitebloom.com" });
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [nextAppointment, setNextAppointment] = useState(null);
  const [dieticians, setDieticians] = useState([]);
  const [assignedDietician, setAssignedDietician] = useState(null);
  const [userRating, setUserRating] = useState(0);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [apptForm, setApptForm] = useState({
    dieticianId: "",
    date: "",
    time: "",
    type: "Initial Consultation",
    duration: "30 min"
  });

  // Attachment & Modal States
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showStickerModal, setShowStickerModal] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);

  // Form States
  const [pollForm, setPollForm] = useState({ question: "", options: ["", ""] });
  const [eventForm, setEventForm] = useState({ title: "", date: "", time: "", location: "", description: "" });
  const [contactForm, setContactForm] = useState({ name: "", phone: "", email: "" });

  // Camera Refs and State
  const cameraVideoRef = useRef(null);
  const [cameraStream, setCameraStream] = useState(null);

  // Voice Message Recording States & Refs
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const recordingSecondsRef = useRef(0);

  // Helper: File to Base64
  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  // Helper: Send Attachment Message
  const sendAttachmentMessage = async (type, payloadData, additionalFields = {}) => {
    if (!currentUser || !assignedDietician) return;
    const text = `[ATTACHMENT]${JSON.stringify({
      type,
      ...payloadData,
      ...additionalFields
    })}`;

    try {
      const saved = await sendChatMessage(
        currentUser.email,
        "USER",
        assignedDietician.email,
        "DIETICIAN",
        text
      );
      setMessages(prev => [...prev, saved]);
    } catch (e) {
      console.error(e);
      alert("Failed to send attachment: " + e.message);
    }
  };

  // File Handlers
  const handleDocumentChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64(file);
      await sendAttachmentMessage("document", {
        payload: base64,
        fileName: file.name,
        fileSize: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
        mimeType: file.type
      });
      setShowAttachmentMenu(false);
    } catch (err) {
      console.error(err);
      alert("Failed to read document");
    }
  };

  const handleMediaChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64(file);
      await sendAttachmentMessage("media", {
        payload: base64,
        fileName: file.name,
        mimeType: file.type
      });
      setShowAttachmentMenu(false);
    } catch (err) {
      console.error(err);
      alert("Failed to read media file");
    }
  };

  const handleAudioChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64(file);
      await sendAttachmentMessage("audio", {
        payload: base64,
        fileName: file.name,
        mimeType: file.type
      });
      setShowAttachmentMenu(false);
    } catch (err) {
      console.error(err);
      alert("Failed to read audio file");
    }
  };

  // Poll Submit
  const handleCreatePoll = async (e) => {
    e.preventDefault();
    if (!pollForm.question.trim()) return;
    const validOptions = pollForm.options.filter(o => o.trim() !== "");
    if (validOptions.length < 2) {
      alert("Please provide at least 2 options!");
      return;
    }

    const votes = {};
    validOptions.forEach(opt => {
      votes[opt] = [];
    });

    await sendAttachmentMessage("poll", {
      poll: {
        question: pollForm.question,
        options: validOptions,
        votes: votes
      }
    });
    setShowPollModal(false);
    setPollForm({ question: "", options: ["", ""] });
  };

  // Event Submit
  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!eventForm.title.trim() || !eventForm.date || !eventForm.time) {
      alert("Please fill in event Title, Date, and Time!");
      return;
    }

    await sendAttachmentMessage("event", { event: eventForm });
    setShowEventModal(false);
    setEventForm({ title: "", date: "", time: "", location: "", description: "" });
  };

  // Contact Submit
  const handleCreateContact = async (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.phone.trim()) {
      alert("Please fill in contact Name and Phone Number!");
      return;
    }

    await sendAttachmentMessage("contact", { contact: contactForm });
    setShowContactModal(false);
    setContactForm({ name: "", phone: "", email: "" });
  };

  // Sticker Submit
  const handleSendSticker = async (sticker) => {
    await sendAttachmentMessage("sticker", { stickerUrl: sticker });
    setShowStickerModal(false);
  };

  // Camera Management
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCameraStream(stream);
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access failed", err);
      alert("Could not access camera: " + err.message);
      setShowCameraModal(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
  };

  const captureSnapshot = async () => {
    if (cameraVideoRef.current) {
      const video = cameraVideoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg");

      stopCamera();
      setShowCameraModal(false);

      await sendAttachmentMessage("media", {
        payload: dataUrl,
        fileName: "camera_snapshot.jpg",
        mimeType: "image/jpeg",
        caption: "Camera snapshot"
      });
    }
  };

  // Start camera when the modal opens (ref is available after render)
  useEffect(() => {
    if (showCameraModal) {
      startCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCameraModal]);

  // Voice Recording Management
  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Microphone recording is disabled by the browser in this insecure context. Please access the app using localhost, or run the client over HTTPS.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const mimeType = mediaRecorderRef.current?.mimeType || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const durationSeconds = recordingSecondsRef.current;
        const minutes = Math.floor(durationSeconds / 60);
        const seconds = durationSeconds % 60;
        const durationStr = `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;

        stream.getTracks().forEach(track => track.stop());

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          sendAttachmentMessage("voice", {
            payload: reader.result,
            duration: durationStr
          });
        };
      };

      recordingSecondsRef.current = 0;
      setRecordingSeconds(0);
      setIsRecording(true);
      mediaRecorder.start(250); // Record in 250ms chunks to ensure continuous data stream

      recordingTimerRef.current = setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSeconds(recordingSecondsRef.current);
      }, 1000);
    } catch (err) {
      console.error("Microphone access failed", err);
      alert("Could not access microphone: " + err.message);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }
    setIsRecording(false);
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.stop();
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const renderMessageContent = (msg) => {
    if (msg.text.startsWith("[ATTACHMENT]")) {
      try {
        const payloadStr = msg.text.substring("[ATTACHMENT]".length);
        const data = JSON.parse(payloadStr);
        switch (data.type) {
          case "voice":
            return <VoiceMessagePlayer src={data.payload} duration={data.duration} />;
          case "document":
            return (
              <div className="flex items-center gap-3 bg-black/20 p-3 rounded-xl border border-white/10 w-full min-w-[200px]">
                <FileText className="text-purple-400 flex-shrink-0" size={24} />
                <div className="overflow-hidden flex-1">
                  <p className="text-xs font-semibold truncate text-white">{data.fileName}</p>
                  <p className="text-[10px] text-gray-400">{data.fileSize || "N/A"}</p>
                </div>
                <a
                  href={data.payload}
                  download={data.fileName}
                  className="bg-orange-500 hover:bg-orange-600 px-3 py-1.5 rounded-lg text-white transition text-xs font-semibold flex-shrink-0 active:scale-95 text-center"
                >
                  Save
                </a>
              </div>
            );
          case "media":
            return (
              <div className="space-y-2">
                {data.mimeType?.startsWith("video/") ? (
                  <video src={data.payload} controls className="max-w-full rounded-lg max-h-[250px] bg-black" />
                ) : (
                  <img src={data.payload} alt="Attachment" className="max-w-full rounded-lg max-h-[250px] object-cover" />
                )}
                {data.caption && <p className="text-xs text-gray-200 mt-1">{data.caption}</p>}
              </div>
            );
          case "audio":
            return (
              <div className="flex items-center gap-3 bg-black/20 p-3 rounded-xl border border-white/10 w-full min-w-[220px]">
                <Headphones className="text-orange-400 flex-shrink-0" size={24} />
                <div className="flex-1">
                  <p className="text-xs font-semibold truncate text-white">{data.fileName || "Audio Track"}</p>
                  <audio src={data.payload} controls className="w-full h-8 mt-1.5 scale-90 origin-left" />
                </div>
              </div>
            );
          case "contact":
            return (
              <div className="bg-[#24120e] p-3.5 rounded-2xl border border-[#4d2316] w-[200px]">
                <div className="flex items-center gap-3 mb-2.5 pb-2 border-b border-white/5">
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-xs">
                    {data.contact?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="text-xs font-bold text-white truncate">{data.contact?.name}</h4>
                    <p className="text-[9px] text-gray-400">Shared Contact</p>
                  </div>
                </div>
                <p className="text-[10px] text-gray-300 truncate">📞 {data.contact?.phone}</p>
                {data.contact?.email && <p className="text-[10px] text-gray-300 truncate mt-1">✉ {data.contact?.email}</p>}
              </div>
            );
          case "poll":
            return <PollContainer msgId={msg.id} poll={data.poll} isMe={msg.senderEmail === currentUser.email} />;
          case "event":
            return (
              <div className="bg-gradient-to-br from-[#301610] to-[#200c08] p-3.5 rounded-2xl border border-pink-500/20 w-[220px] shadow-lg relative overflow-hidden">
                <span className="text-[9px] font-extrabold uppercase tracking-wider bg-pink-500/20 text-pink-400 border border-pink-500/30 px-2 py-0.5 rounded-full inline-block mb-2">
                  📅 Event Invite
                </span>
                <h4 className="text-xs font-bold text-white tracking-wide truncate">{data.event?.title}</h4>
                <div className="space-y-1 mt-2 text-[11px] text-gray-300">
                  <p>📅 {new Date(data.event?.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                  <p>⏰ {data.event?.time}</p>
                  {data.event?.location && <p className="truncate">📍 {data.event?.location}</p>}
                </div>
              </div>
            );
          case "sticker":
            return (
              <div className="p-1 select-none">
                <span className="text-5xl inline-block transform hover:scale-110 transition-transform">{data.stickerUrl}</span>
              </div>
            );
          case "videocall":
            return (
              <div className="bg-gradient-to-br from-[#0d2e1a] to-[#071a0f] border border-green-500/30 rounded-2xl p-4 w-[240px] shadow-xl">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                    <Video size={16} className="text-green-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-green-400 uppercase tracking-wider">Video Consultation</p>
                    <p className="text-[10px] text-gray-400">Scheduled Session</p>
                  </div>
                </div>
                <p className="text-xs text-gray-300 mb-3 leading-relaxed">{data.callerName} has started their scheduled consultation session.</p>
                <a
                  href={data.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-green-600 hover:bg-green-500 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition active:scale-95 shadow-lg shadow-green-500/20"
                >
                  <Video size={13} /> Join Call
                </a>
              </div>
            );
          default:
            return <span>Unsupported Attachment</span>;
        }
      } catch (e) {
        console.error("Failed to parse attachment", e);
        return <span>{msg.text}</span>;
      }
    }
    return <span>{msg.text}</span>;
  };

  const fetchAppt = useCallback(async () => {
    try {
      const appts = await getMyAppointments();
      const now = new Date();
      const approvedOnly = appts.filter(a => {
        const isAppr = String(a.status).toLowerCase() === "approved";
        if (!isAppr) return false;
        if (a.appointmentDate) {
          const scheduledTime = new Date(a.appointmentDate);
          const cutoffTime = new Date(scheduledTime.getTime() + 15 * 60 * 1000);
          return now <= cutoffTime;
        }
        return true;
      });

      // Sort chronologically ascending
      approvedOnly.sort((a, b) => {
        if (!a.appointmentDate) return 1;
        if (!b.appointmentDate) return -1;
        return new Date(a.appointmentDate) - new Date(b.appointmentDate);
      });

      if (approvedOnly.length > 0) {
        setNextAppointment(approvedOnly[0]);
      } else {
        setNextAppointment(null);
      }
    } catch (e) {
      console.error("Error fetching appointment for sidebar", e);
    }
  }, []);

  useEffect(() => {
    // 1. Fetch user session
    const userStr = localStorage.getItem("bitebloom_user");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        setCurrentUser(u);
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  useEffect(() => {
    if (!currentUser || !currentUser.email) return;

    // Fetch next appointment for sidebar
    fetchAppt();
    const apptInterval = setInterval(fetchAppt, 60000);

    // Fetch Dieticians
    const loadDieticians = async () => {
      try {
        const dList = await getDieticians();
        
        // Find assigned dietician dynamically
        const userEmail = currentUser.email.toLowerCase();
        const assigned = dList.find(d => d.assignedUserIds && d.assignedUserIds.some(email => email.toLowerCase() === userEmail));
        
        if (assigned) {
          setAssignedDietician(assigned);
          setDieticians([assigned]); // Only display the assigned dietitian
          setApptForm(prev => ({ ...prev, dieticianId: assigned.id }));
        } else {
          setAssignedDietician(null);
          setDieticians([]); // No dietitian to select
          setApptForm(prev => ({ ...prev, dieticianId: "" }));
        }
      } catch (e) {
        console.error("Error loading dieticians in chat page", e);
      }
    };
    loadDieticians();

    return () => {
      clearInterval(apptInterval);
    };
  }, [currentUser, fetchAppt]);

  useEffect(() => {
    if (!currentUser || !currentUser.email || !assignedDietician) return;
    const dieticianEmail = assignedDietician.email;

    // 2. Poll Chat data to display incoming dietician messages in real time
    const fetchChat = async () => {
      try {
        const history = await getChatHistory(currentUser.email, dieticianEmail);
        setMessages(prev => {
          if (JSON.stringify(prev) !== JSON.stringify(history)) {
            return history;
          }
          return prev;
        });

        // Mark as read
        await markChatAsRead(currentUser.email, dieticianEmail);
      } catch (e) {
        console.error(e);
      }
    };

    fetchChat();
    const interval = setInterval(fetchChat, 5000);
    return () => clearInterval(interval);
  }, [currentUser, assignedDietician]);

  const handleSend = async () => {
    if (input.trim() === "" || !currentUser || !assignedDietician) return;
    const dieticianEmail = assignedDietician.email;

    try {
      const text = input.trim();
      setInput("");
      const saved = await sendChatMessage(
        currentUser.email,
        "USER",
        dieticianEmail,
        "DIETICIAN",
        text
      );
      setMessages(prev => [...prev, saved]);
    } catch (e) {
      console.error(e);
      alert("Failed to send message: " + e.message);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert("Please log in first!");
      return;
    }
    if (!apptForm.dieticianId || !apptForm.date || !apptForm.time) {
      alert("Please fill in all appointment fields!");
      return;
    }
    
    try {
      const selectedDiet = dieticians.find(d => d.id === apptForm.dieticianId);
      const apptDateStr = `${apptForm.date}T${apptForm.time}:00`;
      
      await bookAppointment(
        apptForm.dieticianId,
        apptDateStr,
        apptForm.type,
        `Duration: ${apptForm.duration}. Dietician: ${selectedDiet?.name || ""}`
      );
      
      alert(`Consultation session scheduled successfully!`);
      setApptForm({
        dieticianId: dieticians[0]?.id || "",
        date: "",
        time: "",
        type: "Initial Consultation",
        duration: "30 min"
      });
      
      // Refresh next appointment
      await fetchAppt();
    } catch (err) {
      console.error(err);
      alert("Failed to book appointment: " + err.message);
    }
  };

  const handleSubmitRating = async (score) => {
    if (!assignedDietician) return;
    try {
      const updatedDiet = await rateDietician(assignedDietician.id, score);
      setAssignedDietician(updatedDiet);
      setRatingSubmitted(true);
      alert("Thank you for your rating!");
      
      // Reload dieticians list to update overall rating
      const dList = await getDieticians();
      setDieticians(dList);
    } catch (err) {
      console.error(err);
      alert("Failed to submit rating: " + err.message);
    }
  };

  const roomName = currentUser.email ? currentUser.email.replace(/[^a-zA-Z0-9]/g, "") : "anonymous";
  const meetingUrl = `https://meet.jit.si/BiteBloomSession_${roomName}#config.prejoinPageEnabled=false&config.startWithVideoMuted=false&config.startWithAudioMuted=false`;

  const startVideoCall = async (url) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      console.warn("Media devices permission request failed or rejected", err);
    }
    window.open(url, "_blank");
  };

  const handleInitiateCall = async () => {
    if (!assignedDietician) return;

    // Prevent duplicate call cards: skip if a videocall message was sent in the last 2 minutes
    const twoMinAgo = new Date().getTime() - 2 * 60 * 1000;
    const recentCall = messages.slice().reverse().find(m =>
      m.text.startsWith("[ATTACHMENT]") &&
      m.text.includes('"type":"videocall"') &&
      m.senderEmail === currentUser.email &&
      new Date(m.timestamp).getTime() > twoMinAgo
    );
    if (recentCall) {
      // Just open the call for the user without spamming chat
      startVideoCall(meetingUrl);
      return;
    }

    const callerName = currentUser.name || currentUser.username || "Client";
    const attachmentText = `[ATTACHMENT]${JSON.stringify({
      type: "videocall",
      url: meetingUrl,
      callerName
    })}`;
    try {
      const saved = await sendChatMessage(
        currentUser.email,
        "USER",
        assignedDietician.email,
        "DIETICIAN",
        attachmentText
      );
      setMessages(prev => [...prev, saved]);
    } catch (e) {
      console.error("Failed to send video call card", e);
    }
    startVideoCall(meetingUrl);
  };

  // Scan for incoming call alerts sent by dietician in the last 2 minutes (120000ms)
  const activeAlert = messages.slice().reverse().find(m => 
    m.text.startsWith("[VIDEO_CALL_ALERT]") && 
    m.senderEmail !== currentUser.email &&
    (new Date().getTime() - new Date(m.timestamp).getTime()) < 120000
  );

  const getCallUrlFromMessage = (msgText) => {
    const urlMatch = msgText.match(/https:\/\/meet\.jit\.si\/\S+/);
    return urlMatch ? urlMatch[0] : meetingUrl;
  };

  // Check if the current time is within the valid call window:
  // 5 minutes BEFORE the scheduled time up to 30 minutes AFTER.
  const [, forceRender] = useState(0);
  useEffect(() => {
    const tick = setInterval(() => forceRender(n => n + 1), 30000);
    return () => clearInterval(tick);
  }, []);

  const isCallTimeNow = (() => {
    if (!nextAppointment?.appointmentDate) return false;
    const now = new Date();
    const scheduled = new Date(nextAppointment.appointmentDate);
    const windowStart = new Date(scheduled.getTime() - 5  * 60 * 1000); // 5 min before
    const windowEnd   = new Date(scheduled.getTime() + 30 * 60 * 1000); // 30 min after
    return now >= windowStart && now <= windowEnd;
  })();

  return (
    <DashboardLayout>
      <div className="bg-[#120401] text-white p-3 sm:p-5 lg:p-6 animate-fadeIn">
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-5 h-full">
          {/* Chat Section */}
          <div className="xl:col-span-3 bg-[#1d0905]/80 backdrop-blur-md border border-[#4d2316] rounded-3xl flex flex-col h-[78vh] overflow-hidden">
            {/* Chat Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 border-b border-[#4d2316]">
              <div className="flex items-center gap-4">
                {assignedDietician ? (
                  <>
                    {assignedDietician.imageUrl ? (
                      <img
                        src={assignedDietician.imageUrl}
                        alt={assignedDietician.name}
                        className="w-12 h-12 rounded-full object-cover border border-green-500 shadow-md"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-xl font-bold text-white shadow-md">
                        {assignedDietician.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h2 className="font-bold text-lg">{assignedDietician.name}</h2>
                      <p className="text-green-400 text-sm flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse inline-block" /> Active Dietician
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-xl font-bold text-white shadow-md">
                      💬
                    </div>
                    <div>
                      <h2 className="font-bold text-lg">Support & Consultations</h2>
                      <p className="text-gray-400 text-sm">
                        Waiting for assignment...
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Client Action Shortcuts */}
              <div className="flex flex-wrap items-center gap-2">
                {assignedDietician && nextAppointment && (
                  isCallTimeNow ? (
                    <button
                      onClick={handleInitiateCall}
                      className="bg-green-600 hover:bg-green-700 text-white border border-green-500/30 text-xs px-3.5 py-2 rounded-xl font-bold transition flex items-center gap-1.5 active:scale-95 animate-pulse"
                    >
                      <Video size={14} /> Video Call
                    </button>
                  ) : (
                    <div
                      title={`Video call opens at ${new Date(nextAppointment.appointmentDate).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`}
                      className="bg-gray-700/40 text-gray-500 border border-gray-600/30 text-xs px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-not-allowed select-none"
                    >
                      <Video size={14} /> Video Call
                      <span className="text-[10px] ml-1 opacity-70">
                        @ {new Date(nextAppointment.appointmentDate).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  )
                )}
                <button
                  onClick={() => navigate("/meal-plan")}
                  className="bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/30 text-xs px-3.5 py-2 rounded-xl font-bold transition flex items-center gap-1.5 active:scale-95"
                >
                  🍽️ Meal Plan
                </button>
                <button
                  onClick={() => navigate("/nutrition")}
                  className="bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/30 text-xs px-3.5 py-2 rounded-xl font-bold transition flex items-center gap-1.5 active:scale-95"
                >
                  🥗 Nutrition Tracker
                </button>
                <button
                  onClick={() => navigate("/my-goals")}
                  className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 text-xs px-3.5 py-2 rounded-xl font-bold transition flex items-center gap-1.5 active:scale-95"
                >
                  🎯 My Goals
                </button>
              </div>
            </div>

            {/* Incoming Call Alert Banner */}
            {activeAlert && (
              <div className="bg-gradient-to-r from-green-600 to-emerald-700 p-4 border-b border-green-500/30 flex items-center justify-between gap-4 animate-pulse relative z-10 shadow-lg">
                <div className="flex items-center gap-3">
                  <span className="w-3.5 h-3.5 bg-red-500 rounded-full animate-ping inline-block absolute" />
                  <span className="w-3.5 h-3.5 bg-red-600 rounded-full inline-block" />
                  <div>
                    <p className="font-bold text-white text-sm sm:text-base">Incoming Video Consultation Call...</p>
                    <p className="text-xs text-white/80">Your health consultant is waiting in the secure call room.</p>
                  </div>
                </div>
                <button
                  onClick={() => startVideoCall(getCallUrlFromMessage(activeAlert.text))}
                  className="bg-white hover:bg-gray-100 text-green-700 px-5 py-2.5 rounded-xl font-extrabold text-xs uppercase tracking-wider transition shadow-md hover:shadow-lg active:scale-95 animate-none"
                >
                  Join Call
                </button>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 flex flex-col whatsapp-chat-bg relative">
              {assignedDietician ? (
                <>
                  {messages.filter(msg => !msg.text.startsWith("[VIDEO_CALL_ALERT]")).map((msg, index) => {
                    const isMe = msg.senderEmail === currentUser.email;
                    const isSticker = msg.text.startsWith("[ATTACHMENT]") && msg.text.includes('"type":"sticker"');
                    return (
                      <div
                        key={index}
                        className={`flex ${isMe ? "justify-end" : "justify-start"} w-full mb-1`}
                      >
                        <div className="max-w-[85%] sm:max-w-[65%]">
                          <div
                            className={`p-3.5 shadow-md relative ${
                              isSticker
                                ? "bg-transparent text-white"
                                : isMe
                                  ? "bg-[#5c2a1d] text-white rounded-2xl rounded-tr-none border border-[#7a392a]"
                                  : "bg-[#200c07] text-white rounded-2xl rounded-tl-none border border-[#3b170f]"
                            }`}
                          >
                            {/* Speech bubble tail effect for non-stickers */}
                            {!isSticker && (
                              <div
                                className={`absolute top-0 w-2 h-2.5 ${
                                  isMe
                                    ? "right-[-6px] bg-[#5c2a1d] border-t border-r border-[#7a392a]"
                                    : "left-[-6px] bg-[#200c07] border-t border-l border-[#3b170f]"
                                }`}
                                style={{
                                  clipPath: isMe 
                                    ? "polygon(0 0, 0 100%, 100% 0)" 
                                    : "polygon(100% 0, 100% 100%, 0 0)"
                                }}
                              />
                            )}
                            {renderMessageContent(msg)}
                          </div>
                          <p className={`text-[9px] text-gray-400 mt-1 px-1 ${isMe ? "text-right" : "text-left"}`}>
                            {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  {messages.filter(msg => !msg.text.startsWith("[VIDEO_CALL_ALERT]")).length === 0 && (
                    <div className="text-center py-20 text-gray-500 mx-auto my-auto z-10 bg-black/40 px-6 py-4 rounded-2xl border border-white/5 backdrop-blur-sm">
                      No messages yet. Send a message to start the conversation!
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-20 px-6 max-w-md mx-auto my-auto space-y-4 z-10 bg-black/40 p-8 rounded-3xl border border-white/5 backdrop-blur-md">
                  <div className="w-20 h-20 rounded-full bg-[#2a120d] border border-[#5a2c1f] flex items-center justify-center text-4xl mx-auto shadow-inner animate-pulse">
                    🔒
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-wide">No Dietician Assigned</h3>
                  <p className="text-sm text-gray-400 leading-relaxed">
                    Once a certified dietician is assigned to your profile by the administrator, your private secure chat consultation room will activate here.
                  </p>
                </div>
              )}
            </div>

            {/* Input Section */}
            <div className="p-4 border-t border-[#4d2316] relative">
              {assignedDietician ? (
                <div className="relative">
                  {/* ATTACHMENT MENU DROPDOWN */}
                  {showAttachmentMenu && (
                    <div className="absolute bottom-16 left-0 bg-[#1e0a05] border border-[#4d2316] rounded-2xl p-3 shadow-xl w-[200px] z-50 animate-fadeIn space-y-1">
                      {/* Document */}
                      <label className="flex items-center gap-3 px-3 py-2 hover:bg-[#2a120d] rounded-xl cursor-pointer text-xs transition text-gray-300 hover:text-white">
                        <FileText size={16} className="text-purple-400" />
                        <span>Document</span>
                        <input type="file" onChange={handleDocumentChange} className="hidden" accept=".pdf,.doc,.docx,.txt" />
                      </label>
                      
                      {/* Photos & Videos */}
                      <label className="flex items-center gap-3 px-3 py-2 hover:bg-[#2a120d] rounded-xl cursor-pointer text-xs transition text-gray-300 hover:text-white">
                        <Image size={16} className="text-blue-400" />
                        <span>Photos & videos</span>
                        <input type="file" onChange={handleMediaChange} className="hidden" accept="image/*,video/*" />
                      </label>

                      {/* Camera */}
                      <button
                        onClick={() => {
                          setShowAttachmentMenu(false);
                          setShowCameraModal(true);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-[#2a120d] rounded-xl text-left text-xs transition text-gray-300 hover:text-white"
                        type="button"
                      >
                        <Camera size={16} className="text-pink-400" />
                        <span>Camera</span>
                      </button>

                      {/* Audio */}
                      <label className="flex items-center gap-3 px-3 py-2 hover:bg-[#2a120d] rounded-xl cursor-pointer text-xs transition text-gray-300 hover:text-white">
                        <Headphones size={16} className="text-orange-400" />
                        <span>Audio</span>
                        <input type="file" onChange={handleAudioChange} className="hidden" accept="audio/*" />
                      </label>

                      {/* Contact */}
                      <button
                        onClick={() => {
                          setShowAttachmentMenu(false);
                          setShowContactModal(true);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-[#2a120d] rounded-xl text-left text-xs transition text-gray-300 hover:text-white"
                        type="button"
                      >
                        <UserPlus size={16} className="text-sky-400" />
                        <span>Contact</span>
                      </button>

                      {/* Poll */}
                      <button
                        onClick={() => {
                          setShowAttachmentMenu(false);
                          setShowPollModal(true);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-[#2a120d] rounded-xl text-left text-xs transition text-gray-300 hover:text-white"
                        type="button"
                      >
                        <BarChart2 size={16} className="text-yellow-400" />
                        <span>Poll</span>
                      </button>

                      {/* Event */}
                      <button
                        onClick={() => {
                          setShowAttachmentMenu(false);
                          setShowEventModal(true);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-[#2a120d] rounded-xl text-left text-xs transition text-gray-300 hover:text-white"
                        type="button"
                      >
                        <CalendarDays size={16} className="text-rose-400" />
                        <span>Event</span>
                      </button>

                      {/* Sticker */}
                      <button
                        onClick={() => {
                          setShowAttachmentMenu(false);
                          setShowStickerModal(true);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-[#2a120d] rounded-xl text-left text-xs transition text-gray-300 hover:text-white"
                        type="button"
                      >
                        <Smile size={16} className="text-teal-400" />
                        <span>New sticker</span>
                      </button>
                    </div>
                  )}

                  {/* STICKER PICKER POPUP */}
                  {showStickerModal && (
                    <div className="absolute bottom-16 left-4 bg-[#1e0a05] border border-[#4d2316] rounded-2xl p-4 w-[280px] z-50 shadow-2xl animate-fadeIn text-white">
                      <div className="flex justify-between items-center mb-3">
                        <h3 className="text-sm font-bold text-orange-400">✨ Send Sticker</h3>
                        <button onClick={() => setShowStickerModal(false)} className="text-gray-400 hover:text-white" type="button"><X size={16} /></button>
                      </div>
                      <div className="grid grid-cols-5 gap-2 max-h-[180px] overflow-y-auto p-1.5 bg-[#2a120d] rounded-xl border border-[#5a2c1f]">
                        {[
                          "😀", "😅", "😂", "🤣", "😊", "😇", "😉", "😍", "🥰", "😘", 
                          "😋", "😎", "🥳", "🤔", "😴", "👍", "👎", "👏", "🙌", "🙏",
                          "🏋️", "🚴", "🏃", "🤸", "🧘", "🚶", "🏊", "🧗", "💪", "🏆",
                          "🍎", "🥦", "🥬", "🥑", "🍌", "🍓", "🍉", "🍇", "🫐", "🍍",
                          "🥑", "🥗", "🍗", "🥩", "🥚", "🥛", "🥤", "🍵", "☕", "🍯",
                          "🎯", "🎉", "🔥", "🌟", "❤️", "✨"
                        ].map((sticker) => (
                          <button
                            key={sticker}
                            onClick={() => handleSendSticker(sticker)}
                            className="text-3xl p-1.5 hover:bg-[#3a1d15] rounded-lg transition hover:scale-115"
                            type="button"
                          >
                            {sticker}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {isRecording ? (
                    <div className="flex items-center justify-between bg-[#2a120d] border border-red-500/20 rounded-2xl px-4 py-2.5 animate-pulse">
                      <div className="flex items-center gap-3">
                        <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
                        <span className="text-xs font-bold text-red-400">Recording Voice</span>
                        <div className="flex items-center h-4 px-1 gap-0.5">
                          {[...Array(6)].map((_, i) => (
                            <span key={i} className="voice-wave-bar active" style={{ height: "12px" }} />
                          ))}
                        </div>
                        <span className="text-xs text-gray-400 font-mono">
                          {Math.floor(recordingSeconds / 60)}:{(recordingSeconds % 60) < 10 ? "0" : ""}{recordingSeconds % 60}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={cancelRecording}
                          className="text-red-400 hover:text-red-300 transition p-2 hover:bg-red-500/10 rounded-xl"
                          title="Cancel Recording"
                          type="button"
                        >
                          <X size={18} />
                        </button>
                        <button
                          onClick={stopRecording}
                          className="bg-green-600 hover:bg-green-700 transition p-2.5 rounded-xl text-white shadow-lg"
                          title="Send Recording"
                          type="button"
                        >
                          <Check size={18} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 bg-[#2a120d] border border-[#5a2c1f] rounded-2xl px-4 py-2">
                      <button
                        onClick={() => setShowAttachmentMenu(prev => !prev)}
                        className={`text-gray-400 hover:text-orange-400 transition p-1.5 rounded-lg ${showAttachmentMenu ? "text-orange-400 bg-orange-500/10" : ""}`}
                        title="Add Attachment"
                        type="button"
                      >
                        <Paperclip size={18} />
                      </button>
                      <button
                        onClick={() => setShowStickerModal(true)}
                        className="text-gray-400 hover:text-orange-400 transition p-1.5 rounded-lg"
                        title="Send Sticker"
                        type="button"
                      >
                        <Smile size={18} />
                      </button>
                      <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyPress}
                        placeholder={`Type your message to ${assignedDietician.name}...`}
                        className="flex-1 bg-transparent outline-none text-white placeholder-gray-400 py-2 text-sm"
                      />
                      {input.trim() === "" ? (
                        <button
                          onClick={startRecording}
                          className="bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 transition p-3 rounded-xl"
                          title="Record Voice"
                          type="button"
                        >
                          <Mic size={18} />
                        </button>
                      ) : (
                        <button
                          onClick={handleSend}
                          className="bg-orange-500 hover:bg-orange-600 transition p-3 rounded-xl shadow-lg shadow-orange-500/10"
                          title="Send Message"
                          type="button"
                        >
                          <Send size={18} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-[#1a0905] border border-[#3a1a10] rounded-2xl px-4 py-3 text-center text-xs text-gray-500 font-semibold tracking-wide uppercase">
                  Chat room is currently locked
                </div>
              )}
            </div>

            {/* MODAL POPUPS */}
            {showPollModal && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
                <div className="bg-[#1e0a05] border border-[#4d2316] rounded-3xl p-6 w-full max-w-md text-white">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-orange-400">📊 Create Poll</h3>
                    <button onClick={() => setShowPollModal(false)} className="text-gray-400 hover:text-white" type="button"><X size={20} /></button>
                  </div>
                  <form onSubmit={handleCreatePoll} className="space-y-4">
                    <div>
                      <label className="text-[10px] text-gray-400 uppercase tracking-widest font-bold block mb-1">Question</label>
                      <input
                        type="text"
                        value={pollForm.question}
                        onChange={(e) => setPollForm({ ...pollForm, question: e.target.value })}
                        placeholder="e.g. Rate today's diet progress"
                        className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-orange-500 transition"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] text-gray-400 uppercase tracking-widest font-bold block">Options</label>
                      {pollForm.options.map((opt, i) => (
                        <div key={i} className="flex gap-2">
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const newOpts = [...pollForm.options];
                              newOpts[i] = e.target.value;
                              setPollForm({ ...pollForm, options: newOpts });
                            }}
                            placeholder={`Option ${i + 1}`}
                            className="flex-1 bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-orange-500 transition"
                            required={i < 2}
                          />
                          {pollForm.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => {
                                const newOpts = pollForm.options.filter((_, idx) => idx !== i);
                                setPollForm({ ...pollForm, options: newOpts });
                              }}
                              className="text-red-400 hover:text-red-300 px-2"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                      {pollForm.options.length < 5 && (
                        <button
                          type="button"
                          onClick={() => setPollForm({ ...pollForm, options: [...pollForm.options, ""] })}
                          className="text-[10px] text-orange-400 hover:text-orange-300 font-bold uppercase tracking-wider mt-1 block"
                        >
                          + Add Option
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 transition py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider mt-4"
                    >
                      Create Poll
                    </button>
                  </form>
                </div>
              </div>
            )}

            {showEventModal && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
                <div className="bg-[#1e0a05] border border-[#4d2316] rounded-3xl p-6 w-full max-w-md text-white">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-orange-400">📅 Schedule Event</h3>
                    <button onClick={() => setShowEventModal(false)} className="text-gray-400 hover:text-white" type="button"><X size={20} /></button>
                  </div>
                  <form onSubmit={handleCreateEvent} className="space-y-3">
                    <div>
                      <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Event Title</label>
                      <input
                        type="text"
                        value={eventForm.title}
                        onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                        placeholder="e.g. Weekly Consultation Review"
                        className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-orange-500"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Date</label>
                        <input
                          type="date"
                          value={eventForm.date}
                          onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                          min={todayStr}
                          className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Time</label>
                        <input
                          type="time"
                          value={eventForm.time}
                          onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
                          className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Location/Link</label>
                      <input
                        type="text"
                        value={eventForm.location}
                        onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                        placeholder="e.g. Secure Call Room / Gym"
                        className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Description</label>
                      <textarea
                        value={eventForm.description}
                        onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                        placeholder="Brief description..."
                        className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-orange-500 h-20 resize-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 transition py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider mt-4"
                    >
                      Send Invite
                    </button>
                  </form>
                </div>
              </div>
            )}

            {showContactModal && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
                <div className="bg-[#1e0a05] border border-[#4d2316] rounded-3xl p-6 w-full max-w-md text-white">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-orange-400">👤 Share Contact</h3>
                    <button onClick={() => setShowContactModal(false)} className="text-gray-400 hover:text-white" type="button"><X size={20} /></button>
                  </div>
                  <form onSubmit={handleCreateContact} className="space-y-3">
                    <div>
                      <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Contact Name</label>
                      <input
                        type="text"
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        placeholder="e.g. Dr. Sarah Mitchell"
                        className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-orange-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Phone Number</label>
                      <input
                        type="text"
                        value={contactForm.phone}
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                        placeholder="e.g. +1 (555) 019-2834"
                        className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-orange-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Email Address</label>
                      <input
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        placeholder="e.g. sarah@dieticianbitebloom.com"
                        className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-orange-500"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 transition py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider mt-4"
                    >
                      Share Contact
                    </button>
                  </form>
                </div>
              </div>
            )}



            {showCameraModal && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
                <div className="bg-[#1e0a05] border border-[#4d2316] rounded-3xl p-6 w-full max-w-md text-white">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-orange-400">📷 Take Camera Snapshot</h3>
                    <button
                      onClick={() => {
                        stopCamera();
                        setShowCameraModal(false);
                      }}
                      className="text-gray-400 hover:text-white"
                      type="button"
                    >
                      <X size={20} />
                    </button>
                  </div>
                  <div className="relative aspect-video rounded-2xl overflow-hidden bg-black border border-[#5a2c1f] mb-4">
                    <video ref={cameraVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        setShowCameraModal(false);
                      }}
                      className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-bold py-2 rounded-xl text-xs uppercase transition active:scale-95"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={captureSnapshot}
                      className="flex-1 bg-green-600 hover:bg-green-700 transition font-bold py-2 rounded-xl text-xs uppercase text-white shadow-lg active:scale-95"
                    >
                      Capture Photo
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <div className="space-y-5 overflow-y-auto max-h-[78vh] pr-1">
            {/* Doctor Profile */}
            <div className="bg-[#1d0905]/80 backdrop-blur-md border border-[#4d2316] rounded-3xl p-6 text-center">
              {assignedDietician ? (
                <>
                  {assignedDietician.imageUrl ? (
                    <img
                      src={assignedDietician.imageUrl}
                      alt={assignedDietician.name}
                      className="w-20 h-20 mx-auto rounded-full object-cover border border-orange-500 shadow-md mb-4"
                    />
                  ) : (
                    <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-3xl font-bold mb-4 shadow-md">
                      {assignedDietician.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <h2 className="text-xl font-bold">{assignedDietician.name}</h2>
                  <p className="text-orange-400 text-sm font-semibold mb-5">{assignedDietician.specialty || "Certified Dietician"}</p>

                  {/* Interactive Rating Section */}
                  <div className="border-t border-[#4d2316] pt-4 mb-4">
                    {ratingSubmitted ? (
                      <div className="text-center py-3 bg-green-500/10 border border-green-500/30 rounded-2xl animate-pulse">
                        <p className="text-xs text-green-400 font-semibold">✓ Rating submitted successfully!</p>
                        <p className="text-[10px] text-gray-400 mt-1">Thank you for your feedback.</p>
                      </div>
                    ) : (
                      <>
                        <p className="text-xs text-orange-400 font-bold uppercase tracking-wider mb-2">Rate your Dietician</p>
                        <div className="flex justify-center gap-2 mb-3">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              onClick={() => setUserRating(star)}
                              className="hover:scale-110 transition"
                              type="button"
                            >
                              <Star
                                size={20}
                                fill={star <= userRating ? "#ff8c32" : "transparent"}
                                stroke="#ff8c32"
                              />
                            </button>
                          ))}
                        </div>
                        {userRating > 0 && (
                          <button
                            onClick={() => handleSubmitRating(userRating)}
                            className="bg-orange-500 hover:bg-orange-600 transition text-white px-4 py-1.5 rounded-xl text-xs font-bold w-full uppercase tracking-wider"
                            type="button"
                          >
                            Submit {userRating} Stars
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  <div className="border-t border-[#4d2316] pt-4 text-left space-y-2 text-xs">
                    <p className="text-gray-300">
                      <span className="text-orange-400 font-semibold">Specialty:</span> {assignedDietician.specialty || "Weight Management"}
                    </p>
                    <p className="text-gray-300">
                      <span className="text-orange-400 font-semibold">Email:</span> {assignedDietician.email}
                    </p>
                    <p className="text-gray-300">
                      <span className="text-orange-400 font-semibold">Clients:</span> {assignedDietician.clients || 0}
                    </p>
                  </div>
                </>
              ) : (
                <div className="py-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-orange-400/10 to-red-500/10 border border-orange-500/20 flex items-center justify-center text-2xl mb-4 shadow-md">
                    📋
                  </div>
                  <h2 className="text-lg font-bold text-white mb-2">Consultation Room</h2>
                  <p className="text-gray-400 text-xs leading-relaxed mb-4">
                    Your assigned dietitian's professional details and direct contact details will be displayed here once connected.
                  </p>
                  <div className="bg-[#24110c]/80 border border-[#3b1f18] rounded-xl p-3 text-left">
                    <p className="text-[10px] text-orange-400 font-bold uppercase tracking-wider mb-1">Status:</p>
                    <p className="text-xs text-yellow-500 font-semibold flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse inline-block" /> Pending Assignment
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Appointment Card */}
            <div className="bg-[#1d0905]/80 backdrop-blur-md border border-[#4d2316] rounded-3xl p-5">
              <div className="flex items-center gap-2 text-orange-400 mb-4">
                <CalendarDays size={18} />
                <h3 className="font-semibold text-sm">Next Consultation</h3>
              </div>
              {nextAppointment ? (
                <>
                  <h2 className="text-2xl font-bold mb-1">
                    {new Date(nextAppointment.appointmentDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </h2>
                  <p className="text-gray-400 text-xs mb-5">
                    {new Date(nextAppointment.appointmentDate).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  {isCallTimeNow ? (
                    <button
                      onClick={handleInitiateCall}
                      className="w-full bg-green-600 hover:bg-green-700 text-white transition py-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-green-500/10 animate-pulse"
                    >
                      <Video size={14} /> Join Video Session
                    </button>
                  ) : (
                    <div className="w-full bg-[#2a1208] border border-[#4d2316] text-gray-400 py-3 rounded-xl text-xs font-semibold flex flex-col items-center justify-center gap-1 cursor-not-allowed">
                      <span className="flex items-center gap-1.5 opacity-70">
                        <Video size={13} /> Join Video Session
                      </span>
                      <span className="text-[10px] text-orange-400/70">
                        Opens at {new Date(nextAppointment.appointmentDate).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-4 text-gray-500 text-xs">
                  No upcoming consultations.
                </div>
              )}
            </div>

            {/* Book Consultation Form */}
            <div className="bg-[#1d0905]/80 backdrop-blur-md border border-[#4d2316] rounded-3xl p-5">
              <div className="flex items-center gap-2 text-orange-400 mb-4">
                <CalendarDays size={18} />
                <h3 className="font-semibold text-sm">Book a Consultation</h3>
              </div>
              <form onSubmit={handleBookAppointment} className="space-y-3">
                <div>
                  <label className="text-[9px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Select Dietician</label>
                  <select
                    value={apptForm.dieticianId}
                    onChange={(e) => setApptForm({ ...apptForm, dieticianId: e.target.value })}
                    className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-3 py-2.5 outline-none text-white focus:border-orange-500 text-xs transition"
                    disabled={dieticians.length === 0}
                  >
                    {dieticians.length > 0 ? (
                      dieticians.map((d, index) => (
                        <option key={index} value={d.id}>{d.name} ({d.specialty})</option>
                      ))
                    ) : (
                      <option value="">No Dietician Assigned</option>
                    )}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[9px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Date</label>
                    <input
                      type="date"
                      value={apptForm.date}
                      onChange={(e) => setApptForm({ ...apptForm, date: e.target.value })}
                      min={todayStr}
                      className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-2 py-1.5 outline-none text-white focus:border-orange-500 text-xs transition cursor-pointer"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Time</label>
                    <input
                      type="time"
                      value={apptForm.time}
                      onChange={(e) => setApptForm({ ...apptForm, time: e.target.value })}
                      className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-2 py-1.5 outline-none text-white focus:border-orange-500 text-xs transition cursor-pointer"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[9px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Type</label>
                    <select
                      value={apptForm.type}
                      onChange={(e) => setApptForm({ ...apptForm, type: e.target.value })}
                      className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-3 py-2 outline-none text-white focus:border-orange-500 text-[10px] transition"
                    >
                      <option>Initial Consultation</option>
                      <option>Follow-up</option>
                      <option>Meal Plan Review</option>
                      <option>Sports Diet Check</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-gray-400 block mb-1 font-semibold uppercase tracking-wider">Duration</label>
                    <select
                      value={apptForm.duration}
                      onChange={(e) => setApptForm({ ...apptForm, duration: e.target.value })}
                      className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-3 py-2 outline-none text-white focus:border-orange-500 text-[10px] transition"
                    >
                      <option>30 min</option>
                      <option>45 min</option>
                      <option>60 min</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 transition text-white py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider mt-2 active:scale-95"
                >
                  Schedule Session
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function VoiceMessagePlayer({ src, duration }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const handlePlayPause = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio(src);
      audioRef.current.addEventListener("timeupdate", () => {
        const cur = audioRef.current.currentTime;
        const dur = audioRef.current.duration || 1;
        setProgress((cur / dur) * 100);
      });
      audioRef.current.addEventListener("ended", () => {
        setIsPlaying(false);
        setProgress(0);
      });
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(e => console.error("Audio playback error", e));
      setIsPlaying(true);
    }
  };

  return (
    <div className="flex items-center gap-3 bg-black/25 p-2.5 rounded-xl border border-white/5 min-w-[200px]">
      <button
        onClick={handlePlayPause}
        className="w-9 h-9 rounded-full bg-orange-500 hover:bg-orange-600 flex items-center justify-center text-white transition flex-shrink-0 active:scale-95"
        type="button"
      >
        {isPlaying ? <Pause size={16} fill="white" /> : <Play size={16} className="ml-0.5" fill="white" />}
      </button>
      <div className="flex-1">
        <div className="flex items-center gap-0.5 h-6 mb-1">
          {[...Array(14)].map((_, i) => {
            const isActive = isPlaying && progress > (i / 14) * 100;
            return (
              <span
                key={i}
                className={`voice-wave-bar ${isPlaying ? "active" : ""}`}
                style={{
                  height: `${Math.max(4, Math.sin(i * 0.5) * 12 + 6)}px`,
                  opacity: isActive ? 1 : 0.4,
                  backgroundColor: isActive ? "#ff8c32" : "#9ca3af"
                }}
              />
            );
          })}
        </div>
        <div className="flex justify-between items-center text-[10px] text-gray-400 px-0.5">
          <span>{isPlaying ? `${Math.floor((progress / 100) * (parseFloat(duration) || 5))}s` : "0:00"}</span>
          <span>{duration || "0:05"}</span>
        </div>
      </div>
    </div>
  );
}

function PollContainer({ msgId, poll, isMe }) {
  const [votedOption, setVotedOption] = useState(null);

  const userStr = localStorage.getItem("bitebloom_user");
  const myEmail = userStr ? JSON.parse(userStr).email : "";

  useEffect(() => {
    if (!poll || !poll.votes) return;
    for (const opt of Object.keys(poll.votes)) {
      const voters = poll.votes[opt] || [];
      if (voters.includes(myEmail)) {
        setVotedOption(opt);
        break;
      }
    }
  }, [poll, myEmail]);

  const handleVote = async (optName) => {
    if (votedOption === optName) return;

    const updatedVotes = { ...poll.votes };
    
    for (const opt of Object.keys(updatedVotes)) {
      updatedVotes[opt] = (updatedVotes[opt] || []).filter(email => email !== myEmail);
    }
    
    updatedVotes[optName] = [...(updatedVotes[optName] || []), myEmail];

    const updatedPoll = {
      ...poll,
      votes: updatedVotes
    };

    const textPayload = `[ATTACHMENT]${JSON.stringify({
      type: "poll",
      poll: updatedPoll
    })}`;

    try {
      await updateChatMessage(msgId, textPayload);
      setVotedOption(optName);
    } catch (e) {
      console.error("Failed to cast vote", e);
      alert("Failed to submit vote: " + e.message);
    }
  };

  const totalVotes = Object.values(poll.votes || {}).reduce((acc, list) => acc + list.length, 0);

  return (
    <div className="bg-[#24120e] p-4 rounded-2xl border border-orange-500/10 w-[240px] shadow-lg select-none">
      <h4 className="text-xs font-extrabold text-orange-400 uppercase tracking-wider mb-2">📊 Group Poll</h4>
      <h3 className="text-sm font-bold text-white leading-snug mb-4">{poll.question}</h3>
      <div className="space-y-3">
        {poll.options.map((opt) => {
          const votesList = poll.votes?.[opt] || [];
          const hasVoted = votesList.includes(myEmail);
          const percentage = totalVotes > 0 ? Math.round((votesList.length / totalVotes) * 100) : 0;
          
          return (
            <div
              key={opt}
              onClick={() => handleVote(opt)}
              className={`p-2.5 rounded-xl border cursor-pointer transition relative overflow-hidden ${
                hasVoted
                  ? "bg-orange-500/10 border-orange-500"
                  : "bg-black/15 border-white/5 hover:border-white/10"
              }`}
            >
              <div
                className="absolute top-0 left-0 bottom-0 bg-orange-500/10 transition-all duration-500"
                style={{ width: `${percentage}%` }}
              />
              <div className="flex justify-between items-center text-xs relative z-10">
                <span className="font-semibold text-white truncate max-w-[70%]">{opt}</span>
                <span className="text-[10px] text-gray-400 font-bold">{votesList.length} ({percentage}%)</span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[9px] text-gray-400 mt-4 text-right italic font-semibold">{totalVotes} total votes</p>
    </div>
  );
}

export default Chat;