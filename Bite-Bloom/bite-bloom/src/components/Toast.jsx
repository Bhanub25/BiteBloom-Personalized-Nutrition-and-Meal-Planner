import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "info", duration = 4500) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Intercept all native window.alert calls globally in the application
  useEffect(() => {
    const nativeAlert = window.alert;

    window.alert = (message) => {
      if (message === undefined || message === null) return;
      
      const msgStr = String(message);
      const msgLower = msgStr.toLowerCase();
      let type = "info";

      // Categorize toast type dynamically based on message contents
      if (
        msgLower.includes("success") ||
        msgLower.includes("published") ||
        msgLower.includes("completed") ||
        msgLower.includes("saved") ||
        msgLower.includes("approved") ||
        msgLower.includes("thank you") ||
        msgLower.includes("added") ||
        msgLower.includes("updated") ||
        msgLower.includes("sent") ||
        msgLower.includes("generated") ||
        msgLower.includes("scheduled") ||
        msgLower.includes("registered")
      ) {
        type = "success";
      } else if (
        msgLower.includes("fail") ||
        msgLower.includes("error") ||
        msgLower.includes("could not") ||
        msgLower.includes("required") ||
        msgLower.includes("empty") ||
        msgLower.includes("invalid") ||
        msgLower.includes("denied") ||
        msgLower.includes("blocked") ||
        msgLower.includes("cannot") ||
        msgLower.includes("must be") ||
        msgLower.includes("already") ||
        msgLower.includes("incorrect") ||
        msgLower.includes("locked")
      ) {
        type = "error";
      }

      addToast(msgStr, type);
      console.log("[Intercepted Global Alert]", msgStr);
    };

    return () => {
      window.alert = nativeAlert;
    };
  }, [addToast]);

  const [confirmState, setConfirmState] = useState(null);

  const showConfirm = useCallback((message) => {
    return new Promise((resolve) => {
      setConfirmState({ message, resolve });
    });
  }, []);

  useEffect(() => {
    window.customConfirm = showConfirm;
    return () => {
      delete window.customConfirm;
    };
  }, [showConfirm]);

  return (
    <ToastContext.Provider value={{ showToast: addToast, showConfirm }}>
      {children}
      
      {/* Toast Container */}
      <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 w-full max-w-sm pointer-events-none">
        {toasts.map((toast) => {
          let bgColor = "bg-[#2a120d]/95";
          let borderColor = "border-[#5a2c1f]";
          let Icon = Info;
          let iconColor = "text-orange-500";

          if (toast.type === "success") {
            borderColor = "border-emerald-500/50";
            Icon = CheckCircle2;
            iconColor = "text-emerald-500";
          } else if (toast.type === "error") {
            borderColor = "border-red-500/50";
            Icon = XCircle;
            iconColor = "text-red-500";
          }

          return (
            <div
              key={toast.id}
              className={`flex items-start gap-3 p-4 rounded-2xl border ${bgColor} ${borderColor} shadow-2xl backdrop-blur-md pointer-events-auto animate-slide-in transition-all duration-300`}
              role="alert"
            >
              <div className="flex-shrink-0 mt-0.5">
                <Icon className={`w-5 h-5 ${iconColor}`} />
              </div>
              
              <div className="flex-1 text-sm font-medium text-white break-words pr-2">
                {toast.message}
              </div>

              <button
                onClick={() => removeToast(toast.id)}
                className="flex-shrink-0 text-gray-500 hover:text-gray-300 transition-colors rounded-lg p-0.5 hover:bg-[#3a1d15]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Custom Confirmation Modal */}
      {confirmState && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
          <div className="bg-[#2a120d]/95 border border-[#5a2c1f] rounded-[24px] p-6 w-full max-w-sm text-center shadow-2xl backdrop-blur-md animate-fade-in-scale relative">
            <h3 className="text-base font-extrabold text-orange-400 mb-2.5 uppercase tracking-wider">⚠️ Confirm Action</h3>
            <p className="text-sm text-gray-200 mb-6 leading-relaxed px-1">
              {confirmState.message}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  confirmState.resolve(false);
                  setConfirmState(null);
                }}
                className="flex-1 bg-[#3a1d15] hover:bg-[#4a261d] transition py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-gray-300 active:scale-95 border border-[#5a2c1f]/40"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  confirmState.resolve(true);
                  setConfirmState(null);
                }}
                className="flex-1 bg-green-600 hover:bg-green-700 transition py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white shadow-lg active:scale-95"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes fadeInScale {
          from {
            transform: scale(0.95);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-fade-in-scale {
          animation: fadeInScale 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
