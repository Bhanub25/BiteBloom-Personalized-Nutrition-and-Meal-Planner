import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import DieticianLayout from "./DieticianLayout";
import {
  Send,
  User,
  MessageSquare,
  Play,
  Pause,
  FileText,
  Headphones,
  Paperclip,
  Smile,
  Mic,
  X,
  Check,
  CalendarDays,
  MapPin,
  Camera,
  Image,
  Search,
  MoreVertical,
  Phone,
  BarChart2,
  UserPlus,
  Video
} from "lucide-react";
import {
  getCommonUsers,
  getChatHistory,
  sendChatMessage,
  getUnreadChatCount,
  markChatAsRead,
  getDieticianDashboard,
  updateChatMessage
} from "../services/api";

function DieticianChat() {

  const navigate = useNavigate();

  const todayStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();

  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [currentUser, setCurrentUser] = useState({ name: "Sarah Johnson", email: "sarah@dieticianbitebloom.com" });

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
    if (!currentUser || !selectedClient) return;
    const text = `[ATTACHMENT]${JSON.stringify({
      type,
      ...payloadData,
      ...additionalFields
    })}`;

    try {
      const saved = await sendChatMessage(
        currentUser.email,
        "DIETICIAN",
        selectedClient.email,
        "USER",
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
                  className="bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded-lg text-white transition text-xs font-semibold flex-shrink-0 active:scale-95 text-center"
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
                <p className="text-xs text-gray-300 mb-3 leading-relaxed">{data.callerName} has joined their scheduled consultation session.</p>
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

  /* LOAD CURRENT USER */
  useEffect(() => {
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

  /* LOAD CLIENTS */
  useEffect(() => {
    if (!currentUser || !currentUser.email) return;

    const loadClients = async () => {
      try {
        const dash = await getDieticianDashboard();
        const assignedEmails = dash?.profile?.assignedUserIds || [];

        const users = await getCommonUsers();
        
        // Filter out dietician and admin, only keep assigned users
        const userList = users.filter(
          (u) => (!u.role || u.role.toLowerCase() === "role_user" || u.role.toLowerCase() === "user")
                 && assignedEmails.includes(u.email)
        );

        const updatedClients = await Promise.all(
          userList.map(async (client) => {
            const name = client.username || client.name || "User";
            const email = client.email;
            let unreadCount = 0;
            try {
              unreadCount = await getUnreadChatCount(currentUser.email, email);
            } catch (err) {
              console.error(err);
            }
            return {
              ...client,
              name,
              email,
              unreadCount,
            };
          })
        );

        setClients(updatedClients);

        /* AUTO SELECT FIRST CLIENT */
        if (updatedClients.length > 0 && !selectedClient) {
          setSelectedClient(updatedClients[0]);
        }
      } catch (error) {
        console.error("Error loading clients in dietician chat", error);
      }
    };

    loadClients();
    const interval = setInterval(loadClients, 10000);
    return () => clearInterval(interval);
  }, [currentUser, selectedClient]);

  /* LOAD MESSAGES FOR SELECTED CLIENT */
  useEffect(() => {
    if (!selectedClient || !currentUser || !currentUser.email) return;

    const loadMessages = async () => {
      try {
        const history = await getChatHistory(currentUser.email, selectedClient.email);
        setMessages(prev => {
          if (JSON.stringify(prev) !== JSON.stringify(history)) {
            return history;
          }
          return prev;
        });

        // Mark incoming user messages as read
        await markChatAsRead(currentUser.email, selectedClient.email);
      } catch (error) {
        console.error(error);
      }
    };

    loadMessages();
    const interval = setInterval(loadMessages, 5000);
    return () => clearInterval(interval);
  }, [selectedClient, currentUser]);

  /* SEND MESSAGE */
  const handleSend = async () => {
    if (!selectedClient || input.trim() === "" || !currentUser) {
      return;
    }

    try {
      const text = input.trim();
      setInput("");
      const saved = await sendChatMessage(
        currentUser.email,
        "DIETICIAN",
        selectedClient.email,
        "USER",
        text
      );
      setMessages(prev => [...prev, saved]);
    } catch (error) {
      console.error(error);
      alert("Failed to send message: " + error.message);
    }
  };

  /* ENTER KEY */
  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  /* SELECT CLIENT */
  const handleSelectClient = async (client) => {
    setSelectedClient(client);
    setMessages([]);
    if (!currentUser) return;
    try {
      const history = await getChatHistory(currentUser.email, client.email);
      setMessages(history);
      await markChatAsRead(currentUser.email, client.email);
    } catch (err) {
      console.error(err);
    }
  };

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
    if (!selectedClient) return;
    const clientRoomName = selectedClient.email.replace(/[^a-zA-Z0-9]/g, "");
    const clientMeetingUrl = `https://meet.jit.si/BiteBloomSession_${clientRoomName}#config.prejoinPageEnabled=false&config.startWithVideoMuted=false&config.startWithAudioMuted=false`;
    const text = `[VIDEO_CALL_ALERT] Dr. Sarah Mitchell has started a video consultation. Click here to join: ${clientMeetingUrl}`;
    try {
      await sendChatMessage(
        currentUser.email,
        "DIETICIAN",
        selectedClient.email,
        "USER",
        text
      );
      startVideoCall(clientMeetingUrl);
    } catch (e) {
      console.error("Failed to send video call alert", e);
      startVideoCall(clientMeetingUrl);
    }
  };

  // Scan for incoming call alerts sent by user in the last 2 minutes (120000ms)
  const activeAlert = messages.slice().reverse().find(m => 
    m.text.startsWith("[VIDEO_CALL_ALERT]") && 
    m.senderEmail !== currentUser.email &&
    (new Date().getTime() - new Date(m.timestamp).getTime()) < 120000
  );

  const getCallUrlFromMessage = (msgText) => {
    const urlMatch = msgText.match(/https:\/\/meet\.jit\.si\/\S+/);
    return urlMatch ? urlMatch[0] : "";
  };

  return (

    <DieticianLayout>

      <div className="bg-[#120401] text-white min-h-screen p-4 md:p-6">

        {/* HEADER */}
        <div className="mb-8">

          <h1 className="text-3xl md:text-4xl font-bold">

            Client Consultations Chat

          </h1>

          <p className="text-gray-400 mt-2">

            Chat in real-time with your assigned patients.

          </p>

        </div>

        {/* MAIN SECTION */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 h-[calc(100vh-180px)]">

          {/* SIDEBAR */}
          <div className="xl:col-span-1 bg-[#1d0905] border border-[#4d2316] rounded-3xl p-4 overflow-y-auto">

            <h3 className="text-xs text-gray-400 uppercase tracking-wider mb-4">

              Assigned Clients

            </h3>

            <div className="space-y-3">

              {clients.map((client) => {

                const active =
                  selectedClient?.email ===
                  client.email;

                return (

                  <div
                    key={client.email}
                    onClick={() =>
                      handleSelectClient(
                        client
                      )
                    }
                    className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all duration-300 ${
                      active
                        ? "bg-green-500/10 border border-green-500/30"
                        : "bg-[#2a120d] border border-[#5a2c1f] hover:bg-[#3a1a12]"
                    }`}
                  >

                    <div className="flex items-center gap-3 overflow-hidden">

                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-green-700 flex items-center justify-center text-white font-bold">

                        {client.name.charAt(0)}

                      </div>

                      <div className="overflow-hidden">

                        <p className="text-sm font-semibold truncate">

                          {client.name}

                        </p>

                        <p className="text-[10px] text-gray-400 truncate">

                          {client.email}

                        </p>

                      </div>

                    </div>

                    {client.unreadCount >
                      0 && (

                      <span className="bg-green-500 text-white text-[10px] px-2 py-1 rounded-full font-bold animate-pulse">

                        {
                          client.unreadCount
                        }

                      </span>

                    )}

                  </div>

                );

              })}

            </div>

          </div>

          {/* CHAT WINDOW */}
          <div className="xl:col-span-3 bg-[#1d0905] border border-[#4d2316] rounded-3xl flex flex-col overflow-hidden">

            {selectedClient ? (

              <>

                {/* TOP BAR */}
                <div className="p-5 border-b border-[#4d2316] flex flex-col lg:flex-row lg:items-center justify-between gap-4">

                  <div className="flex items-center gap-4">

                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-xl font-bold">

                      {
                        selectedClient.name.charAt(
                          0
                        )
                      }

                    </div>

                    <div>

                      <h2 className="font-bold text-lg">

                        {
                          selectedClient.name
                        }

                      </h2>

                      <p className="text-gray-400 text-xs">

                        Consultation Session Active

                      </p>

                    </div>

                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="flex flex-wrap gap-2">

                    <button
                      onClick={() => {

                        localStorage.setItem(
                          "bitebloom_temp_selected_client",
                          selectedClient.name
                        );

                        navigate(
                          "/create-meal-plan"
                        );

                      }}
                      className="bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-400 text-xs font-bold px-4 py-2 rounded-xl"
                    >

                      🍽️ Meal Plan

                    </button>

                    <button
                      onClick={() => {

                        localStorage.setItem(
                          "bitebloom_temp_selected_client",
                          selectedClient.name
                        );

                        navigate(
                          "/progress-analytics"
                        );

                      }}
                      className="bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 text-green-400 text-xs font-bold px-4 py-2 rounded-xl"
                    >

                      📈 Analytics

                    </button>

                    <button
                      onClick={() => {

                        localStorage.setItem(
                          "bitebloom_temp_selected_client",
                          selectedClient.name
                        );

                        navigate(
                          "/write-notes"
                        );

                      }}
                      className="bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 text-xs font-bold px-4 py-2 rounded-xl"
                    >

                      📝 Write Notes

                    </button>

                    <button
                      onClick={handleInitiateCall}
                      className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 transition active:scale-95 animate-pulse"
                    >
                      🎥 Start Video Call
                    </button>

                  </div>

                </div>

                {/* MESSAGES */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4 flex flex-col whatsapp-chat-bg relative">

                  {/* Incoming Call Alert Banner */}
                  {activeAlert && (
                    <div className="bg-gradient-to-r from-green-600 to-emerald-700 p-4 border border-green-500/30 rounded-2xl flex items-center justify-between gap-4 animate-pulse mb-4 shadow-lg relative z-10">
                      <div className="flex items-center gap-3">
                        <span className="w-3.5 h-3.5 bg-red-500 rounded-full animate-ping inline-block" />
                        <div>
                          <p className="font-bold text-white text-sm">Incoming Patient Video Consultation...</p>
                          <p className="text-xs text-white/80">Your patient is waiting for you in the secure call room.</p>
                        </div>
                      </div>
                      <button
                        onClick={() => startVideoCall(getCallUrlFromMessage(activeAlert.text))}
                        className="bg-white hover:bg-gray-100 text-green-700 px-5 py-2.5 rounded-xl font-extrabold text-xs uppercase tracking-wider transition shadow-md active:scale-95 animate-none"
                      >
                        Join Call
                      </button>
                    </div>
                  )}

                  {messages.filter(msg => !msg.text.startsWith("[VIDEO_CALL_ALERT]")).length > 0 ? (

                    messages.filter(msg => !msg.text.startsWith("[VIDEO_CALL_ALERT]")).map(
                      (
                        msg,
                        index
                      ) => {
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
                      }
                    )

                  ) : (

                    <div className="text-center py-20 text-gray-500 mx-auto my-auto z-10 bg-black/40 px-6 py-4 rounded-2xl border border-white/5 backdrop-blur-sm">
                      No messages yet. Send a message to start the conversation!
                    </div>

                  )}

                </div>

                {/* INPUT */}
                <div className="p-4 border-t border-[#4d2316] relative">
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
                          <h3 className="text-sm font-bold text-green-400">✨ Send Sticker</h3>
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
                          className={`text-gray-400 hover:text-green-500 transition p-1.5 rounded-lg ${showAttachmentMenu ? "text-green-500 bg-green-500/10" : ""}`}
                          title="Add Attachment"
                          type="button"
                        >
                          <Paperclip size={18} />
                        </button>
                        <button
                          onClick={() => setShowStickerModal(true)}
                          className="text-gray-400 hover:text-green-500 transition p-1.5 rounded-lg"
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
                          placeholder={`Send a message to ${selectedClient.name}`}
                          className="flex-1 bg-transparent outline-none text-white placeholder-gray-400 text-sm"
                        />
                        {input.trim() === "" ? (
                          <button
                            onClick={startRecording}
                            className="bg-green-600/10 hover:bg-green-600/20 text-green-500 transition p-3 rounded-xl"
                            title="Record Voice"
                            type="button"
                          >
                            <Mic size={18} />
                          </button>
                        ) : (
                          <button
                            onClick={handleSend}
                            className="bg-green-600 hover:bg-green-700 transition p-3 rounded-xl shadow-lg shadow-green-500/10"
                            title="Send Message"
                            type="button"
                          >
                            <Send size={18} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* MODAL POPUPS */}
                {showPollModal && (
                  <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
                    <div className="bg-[#1e0a05] border border-[#4d2316] rounded-3xl p-6 w-full max-w-md text-white">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-bold text-green-400">📊 Create Poll</h3>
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
                            className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-green-500 transition"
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
                                className="flex-1 bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-green-500 transition"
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
                              className="text-[10px] text-green-400 hover:text-green-300 font-bold uppercase tracking-wider mt-1 block"
                            >
                              + Add Option
                            </button>
                          )}
                        </div>
                        <button
                          type="submit"
                          className="w-full bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 transition py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider mt-4"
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
                        <h3 className="text-lg font-bold text-green-400">📅 Schedule Event</h3>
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
                            className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-green-500"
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
                              className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-green-500"
                              required
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Time</label>
                            <input
                              type="time"
                              value={eventForm.time}
                              onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
                              className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-green-500"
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
                            className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-green-500"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-gray-400 uppercase tracking-widest block mb-1">Description</label>
                          <textarea
                            value={eventForm.description}
                            onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                            placeholder="Brief description..."
                            className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-green-500 h-20 resize-none"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 transition py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider mt-4"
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
                        <h3 className="text-lg font-bold text-green-400">👤 Share Contact</h3>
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
                            className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-green-500"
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
                            className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-green-500"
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
                            className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-green-500"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 transition py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider mt-4"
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
                        <h3 className="text-lg font-bold text-green-400">📷 Take Camera Snapshot</h3>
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

              </>

            ) : (

              <div className="flex flex-col items-center justify-center h-full text-center">

                <User
                  size={45}
                  className="text-gray-600 mb-3"
                />

                <p className="text-gray-400 text-sm">

                  Please select a client to start chatting.

                </p>

              </div>

            )}

          </div>

        </div>

      </div>

    </DieticianLayout>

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
        className="w-9 h-9 rounded-full bg-green-600 hover:bg-green-700 flex items-center justify-center text-white transition flex-shrink-0 active:scale-95"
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

export default DieticianChat;