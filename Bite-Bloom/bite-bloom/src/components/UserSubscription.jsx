import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Crown,
  Check,
  CreditCard,
  CheckCircle,
  X,
  FileText,
  AlertCircle,
  TrendingUp,
  RefreshCw,
  LogOut,
  Settings,
  Lock,
  ArrowRight,
  HelpCircle,
  ShieldCheck
} from "lucide-react";
import { useToast } from "./Toast";
import { getBackendSubscription, saveBackendSubscription, createRazorpayOrder, verifyRazorpayPayment, createAdminNotification } from "../services/api";

// Plans metadata
export const PLANS_DATA = [
  {
    id: "basic",
    name: "Free Trial Plan",
    price: "₹0",
    numericPrice: 0,
    color: "text-blue-400 border-blue-500/20",
    glowColor: "bg-blue-500/5",
    features: [
      "One-time clinical consultation",
      "Direct chat with assigned dietician",
      "Daily water & calorie log tracker",
      "Access to health articles"
    ],
    locks: ["Meal Plan", "Reports"],
    description: "Access to basic chat and one-time clinical consultation."
  },
  {
    id: "premium",
    name: "Premium Plan",
    price: "₹699",
    numericPrice: 699,
    popular: true,
    color: "text-orange-400 border-orange-500/30",
    glowColor: "bg-orange-500/10",
    features: [
      "1-on-1 personalized meal plans",
      "Direct chat with assigned clinical dietician",
      "Unlimited educational articles",
      "Dynamic BMI & weight analytics",
      "Weekly practitioner review reports",
      "Bi-weekly live video consultations",
      "Daily custom dietary modification logs",
      "Advanced metabolic progress metrics"
    ],
    locks: [],
    description: "Unlock all personalized features, custom meal plans, and video consultations."
  }
];

function UserSubscription({ paywallMode = false }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [currentUser, setCurrentUser] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const [plansList, setPlansList] = useState(() => {
    const saved = localStorage.getItem("bitebloom_subscription_plans");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const updated = parsed.map(p => {
          if (p.id === "premium" && (p.price === "₹1,599" || p.numericPrice === 1599)) {
            return { ...p, price: "₹699", numericPrice: 699 };
          }
          if (p.id === "basic" && p.locks && p.locks.includes("My Goals")) {
            return { ...p, locks: p.locks.filter(l => l !== "My Goals") };
          }
          if (p.numericPrice === undefined) {
            const numPrice = parseInt(p.price.replace(/[^0-9]/g, ''));
            return { ...p, numericPrice: isNaN(numPrice) ? 0 : numPrice };
          }
          return p;
        });
        localStorage.setItem("bitebloom_subscription_plans", JSON.stringify(updated));
        return updated;
      } catch (e) {}
    }
    return PLANS_DATA;
  });

  // Payment States
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Load user data & subscription state
  useEffect(() => {
    const userStr = localStorage.getItem("bitebloom_user");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        setCurrentUser(u);
        
        const loadSub = async () => {
          let currentSub = null;
          try {
            const res = await getBackendSubscription(u.email);
            if (res && res.subscriptionData) {
              currentSub = JSON.parse(res.subscriptionData);
            }
          } catch (e) {
            console.warn("Failed to check backend sub on load", e);
          }
          if (!currentSub) {
            const subStr = localStorage.getItem(`bitebloom_subscription_${u.email}`);
            if (subStr) {
              try {
                currentSub = JSON.parse(subStr);
                // Auto-sync back to the backend
                await saveBackendSubscription(u.email, currentSub);
              } catch (syncErr) {
                console.error("Auto-sync subscription to backend failed:", syncErr);
              }
            }
          }
          setSubscription(currentSub);
        };
        loadSub();
      } catch (e) {
        console.error("Error reading user session", e);
      }
    }
  }, []);

  // Open Razorpay Checkout Modal
  const handleCheckoutInit = async (plan) => {
    setSelectedPlan(plan);
    if (!currentUser) {
      showToast("Please log in first.", "error");
      return;
    }

    // Dynamically load Razorpay script if not present
    if (!window.Razorpay) {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      document.body.appendChild(script);
      
      await new Promise((resolve) => {
        script.onload = resolve;
      });
    }

    try {
      setPaymentLoading(true);

      const priceVal = plan.numericPrice !== undefined 
        ? plan.numericPrice 
        : (parseInt(plan.price.replace(/[^0-9]/g, '')) || 0);

      // Razorpay requires a minimum amount of ₹1 (100 paise) to create an order.
      // Therefore, for the Free Trial (₹0), we create a token order of ₹1.
      const orderAmount = priceVal === 0 ? 1 : priceVal;

      // Create Order on Backend
      const orderRes = await createRazorpayOrder(orderAmount);
      const orderId = orderRes.orderId;
      
      const options = {
        key: "rzp_test_SxzTaUwfO6FayC",
        amount: orderRes.amount,
        currency: "INR",
        name: "BiteBloom",
        description: `${plan.name} Subscription`,
        order_id: orderId,
        handler: async function (response) {
          try {
            // Verify Signature
            await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            
            // Payment verified successfully!
            handleActivateSubscription(plan, response.razorpay_payment_id);
          } catch (err) {
            showToast("Payment Verification Failed", "error");
          }
        },
        prefill: {
          name: currentUser.name || "Alex Johnson",
          email: currentUser.email || "alex@example.com",
          contact: "9999999999"
        },
        theme: {
          color: "#f97316" // Orange to match Bite-Bloom
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response) {
        showToast(`Payment Failed: ${response.error.description}`, "error");
      });
      rzp.open();
    } catch (err) {
      showToast("Failed to initialize payment gateway", "error");
      console.error(err);
    } finally {
      setPaymentLoading(false);
    }
  };

  // Finalize Subscription Activation
  const handleActivateSubscription = async (plan, transactionId) => {
    if (!currentUser || !plan) return;

    const startDate = new Date();
    const expiryDate = new Date();
    expiryDate.setMonth(expiryDate.getMonth() + 1);

    const newSub = {
      planId: plan.id,
      name: plan.name,
      price: plan.price,
      active: true,
      subscribedAt: startDate.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
      expiresAt: expiryDate.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
      transactionId: transactionId
    };

    localStorage.setItem(`bitebloom_subscription_${currentUser.email}`, JSON.stringify(newSub));

    try {
      await saveBackendSubscription(currentUser.email, newSub);
    } catch (err) {
      console.error("Failed to save subscription to backend:", err);
    }

    try {
      const planLabel = plan.id === "basic" ? "Free Trial (1 Rs)" : "Premium";
      await createAdminNotification({
        userEmail: currentUser.email,
        message: `User ${currentUser.username || currentUser.name || currentUser.email} subscribed to the ${planLabel} plan. Action required: Assign a dietician.`,
        planId: plan.id,
      });
    } catch (err) {
      console.error("Failed to create admin notification:", err);
    }

    setSubscription(newSub);

    showToast(`Payment Successful! Activated ${plan.name} (ID: ${transactionId})`, "success");

    // Redirect to dashboard & reload to sync layout locks
    setTimeout(() => {
      navigate("/user-dashboard");
      window.location.reload();
    }, 800);
  };

  // Handle Cancellation
  const handleCancelSubscription = async () => {
    if (!currentUser) return;
    
    const confirmCancel = await window.customConfirm(
      `Are you sure you want to cancel your ${subscription.name}? You will lose access to restricted layout features immediately.`
    );

    if (confirmCancel) {
      const cancelledSub = {
        ...subscription,
        active: false,
        cancelledAt: new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
      };

      localStorage.setItem(`bitebloom_subscription_${currentUser.email}`, JSON.stringify(cancelledSub));

      try {
        await saveBackendSubscription(currentUser.email, cancelledSub);
      } catch (err) {
        console.error("Failed to cancel subscription on backend:", err);
      }

      setSubscription(cancelledSub);
      showToast("Subscription cancelled successfully.", "info");
      
      // Reload back to lock state
      setTimeout(() => {
        window.location.reload();
      }, 500);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("bitebloom_user");
    navigate("/");
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#140705] text-white p-6">
      {/* Title */}
      {!paywallMode && (
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#5a2c1f]/35 pb-5">
          <div>
            <h1 className="text-4xl font-extrabold tracking-wide flex items-center gap-3">
              <Crown className="text-orange-500" size={36} /> My Subscription Plan
            </h1>
            <p className="text-gray-400 mt-2 text-sm">
              View details of your active plan or select a new tier to unlock premium wellness features.
            </p>
          </div>
          
          <button
            onClick={() => navigate("/user-dashboard")}
            className="self-start sm:self-center bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs px-5 py-3 rounded-2xl transition active:scale-[0.98] shadow-md flex items-center gap-1.5"
          >
            Go to Dashboard &rarr;
          </button>
        </div>
      )}



      {/* ACTIVE PLAN PROFILE */}
      {subscription && subscription.active ? (
        <div className="space-y-6 max-w-4xl mx-auto">
          <div className="bg-[#2a120d]/80 border border-[#5a2c1f] p-8 rounded-3xl shadow-2xl relative overflow-hidden backdrop-blur-md">
            {/* Decorative glows */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-orange-500/10 rounded-full blur-3xl -z-10" />
            
            <div className="flex items-center justify-between border-b border-[#5a2c1f] pb-6 mb-6">
              <div>
                <span className="text-xs uppercase font-extrabold tracking-widest text-orange-400 bg-orange-950/40 px-3 py-1 rounded-full border border-orange-500/20">
                  Active Member
                </span>
                <h2 className="text-3xl font-extrabold text-white mt-3">
                  {subscription.name}
                </h2>
              </div>
              <Crown className="text-orange-500 w-16 h-16 drop-shadow-md animate-pulse" />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4 text-sm text-gray-300">
                <div className="flex justify-between py-2 border-b border-[#3d1d17]">
                  <span>Monthly Rate</span>
                  <span className="font-bold text-white text-base">{subscription.price}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#3d1d17]">
                  <span>Subscription Started</span>
                  <span className="font-semibold text-white">{subscription.subscribedAt}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#3d1d17]">
                  <span>Next Renewal Date</span>
                  <span className="font-semibold text-white">{subscription.expiresAt}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#3d1d17]">
                  <span>Transaction ID</span>
                  <span className="font-mono text-gray-400 text-xs truncate max-w-[150px]">{subscription.transactionId}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#3d1d17]">
                  <span>Status</span>
                  <span className="text-green-400 font-bold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span> Active
                  </span>
                </div>
              </div>

              {/* Unlocked / Locked Summary */}
              <div className="bg-[#3a1d15]/30 border border-[#5a2c1f]/40 p-5 rounded-2xl">
                <h4 className="font-bold text-sm text-orange-400 mb-3 uppercase tracking-wider">Access Rights Checklist</h4>
                <div className="space-y-2 text-xs">
                  {plansList.map(p => {
                    const isActive = p.id === subscription.planId;
                    return (
                      <div key={p.id} className={`p-2.5 rounded-xl border ${isActive ? 'bg-[#ff7a18]/10 border-orange-500/40 text-white' : 'bg-black/10 border-[#5a2c1f]/20 text-gray-500'}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-bold">{p.name} privileges</span>
                          {isActive && <span className="text-[9px] bg-orange-500 text-white px-2 py-0.5 rounded-full uppercase font-bold tracking-widest">Active Plan</span>}
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-1 text-[10px]">
                          <span className="flex items-center gap-1"><Check size={10} className="text-green-400" /> Dashboard</span>
                          <span className="flex items-center gap-1"><Check size={10} className="text-green-400" /> Profile</span>
                          <span className="flex items-center gap-1"><Check size={10} className="text-green-400" /> Nutrition</span>
                          <span className="flex items-center gap-1"><Check size={10} className="text-green-400" /> Articles</span>
                          <span className="flex items-center gap-1"><Check size={10} className="text-green-400" /> Chat</span>
                          <span className="flex items-center gap-1">
                            {p.locks && p.locks.includes("My Goals") ? (
                              <><Lock size={10} className="text-red-400" /> Goals (Locked)</>
                            ) : (
                              <><Check size={10} className="text-green-400" /> Goals</>
                            )}
                          </span>
                          <span className="flex items-center gap-1">
                            {p.locks && p.locks.includes("Reports") ? (
                              <><Lock size={10} className="text-red-400" /> Reports (Locked)</>
                            ) : (
                              <><Check size={10} className="text-green-400" /> Reports</>
                            )}
                          </span>
                          <span className="flex items-center gap-1">
                            {p.locks && p.locks.includes("Meal Plan") ? (
                              <><Lock size={10} className="text-red-400" /> Meal Plan (Locked)</>
                            ) : (
                              <><Check size={10} className="text-green-400" /> Meal Plan</>
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex gap-4 mt-8 pt-4">
              <button
                onClick={handleCancelSubscription}
                className="flex-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 text-red-400 py-3.5 rounded-2xl font-bold transition active:scale-[0.98] text-xs flex items-center justify-center gap-2"
              >
                Cancel Subscription
              </button>
              
              <button
                onClick={() => showToast("Invoice downloaded to simulated Downloads directory.", "success")}
                className="flex-1 bg-[#3a1d15] hover:bg-[#4d281e] border border-[#5a2c1f] text-white py-3.5 rounded-2xl font-semibold transition active:scale-[0.98] text-xs flex items-center justify-center gap-2"
              >
                <FileText size={15} /> Download Invoice
              </button>
            </div>
          </div>
          
          {/* Option to Change Tier */}
          {(() => {
            const currentSubPrice = subscription.price 
              ? (parseInt(subscription.price.replace(/[^0-9]/g, '')) || 0) 
              : 0;

            const getNumericPrice = (x) => {
              if (!x) return 0;
              if (x.numericPrice !== undefined) return x.numericPrice;
              const num = parseInt(x.price.replace(/[^0-9]/g, ''));
              return isNaN(num) ? 0 : num;
            };

            const availableTiers = plansList
              .filter(p => p.id !== subscription.planId)
              .filter(p => p.id !== "basic") // Never allow downgrading/changing to the free trial
              .filter(p => {
                const planPrice = getNumericPrice(p);
                // If user is on a paid plan (price > 1), do not show basic/trial plans (price <= 1)
                if (currentSubPrice > 1 && planPrice <= 1) {
                  return false;
                }
                return true;
              });

            if (availableTiers.length === 0) return null;

            return (
              <div className="bg-[#2a120d]/30 border border-[#5a2c1f]/40 p-6 rounded-3xl mt-6">
                <h3 className="text-xl font-bold mb-4">Change Your Tier</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {availableTiers.map(plan => {
                    const currentPlan = plansList.find(x => x.id === subscription.planId);
                    const isUpgrade = getNumericPrice(plan) > getNumericPrice(currentPlan);
                    return (
                      <div key={plan.id} className="bg-[#2a120d]/80 border border-[#5a2c1f] rounded-2xl p-5 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-sm text-orange-400">{plan.name}</h4>
                          <p className="text-[10px] text-gray-400 mt-1">
                            {plan.locks && plan.locks.length > 0
                              ? `Unlocks locked layouts such as ${plan.locks.join(", ") || "all premium pages"}.` 
                              : "Modify your subscription to this tier."}
                          </p>
                        </div>
                        <button
                          onClick={() => handleCheckoutInit(plan)}
                          className="w-full mt-4 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs py-2.5 rounded-xl transition"
                        >
                          {isUpgrade ? "Upgrade Now" : "Downgrade Now"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        /* PLANS LISTING (Paywall or Subscribe screen) */
        <div className="max-w-6xl mx-auto">
          {paywallMode && (
            <div className="text-center mb-10 max-w-2xl mx-auto relative z-10">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-400 to-red-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-orange-500/20">
                <Crown className="text-white w-8 h-8" />
              </div>
              <h2 className="text-4xl font-extrabold tracking-wide text-white leading-tight">
                Unlock Bite-Bloom Premium
              </h2>
              <p className="text-gray-400 mt-3 text-sm leading-relaxed">
                Your health goals are within reach. Choose a custom nutrition tier to gain immediate access to practitioner chat, customized meal logs, and active weight analytics.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch relative z-10 max-w-4xl mx-auto">
            {plansList.map((plan) => {
              // If the user has EVER had any plan (basic or premium), they cannot subscribe/re-subscribe to the basic Free Trial.
              const isBasicTrialUsed = !!(subscription && subscription.planId);
              
              if (plan.id === "basic" && isBasicTrialUsed) return null;

              const isDisableBasic = false; // We don't need this anymore since we just hide it

              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col justify-between bg-[#2a120d]/80 border ${
                    plan.popular ? "border-orange-500 shadow-orange-950/20" : "border-[#5a2c1f]"
                  } rounded-[32px] p-8 shadow-2xl transition-all duration-300 hover:scale-[1.02] backdrop-blur-md`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <span className="flex items-center gap-1.5 bg-gradient-to-r from-orange-500 to-red-600 text-white text-[10px] uppercase tracking-widest px-4.5 py-1 rounded-full font-bold shadow-lg">
                        <Crown className="w-3.5 h-3.5" />
                        Highly Recommended
                      </span>
                    </div>
                  )}

                  {/* Plan header */}
                  <div>
                    <h3 className={`text-2xl font-extrabold tracking-wide mb-2 ${plan.color ? plan.color.split(" ")[0] : "text-orange-400"}`}>
                      {plan.name}
                    </h3>
                    <div className="flex items-baseline gap-1 mt-4">
                      <span className="text-5xl font-black text-white">{plan.price}</span>
                      <span className="text-gray-400 text-sm">/ month</span>
                    </div>

                    {plan.description && (
                      <p className="text-gray-400 text-xs mt-3 leading-relaxed italic">
                        {plan.description}
                      </p>
                    )}

                    {/* Features list */}
                    <div className="mt-8 space-y-4">
                      {plan.features.map((feature, i) => (
                        <div key={i} className="flex items-start gap-3">
                          <Check className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-300 text-sm leading-relaxed">{feature}</span>
                        </div>
                      ))}
                    </div>
                    
                    {/* Locks warning details */}
                    {plan.locks.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-[#5a2c1f]/40 text-xs text-gray-400">
                        <span className="font-semibold text-red-400 flex items-center gap-1 mb-1">
                          <Lock size={12} /> Restricted items:
                        </span>
                        <p>{plan.locks.join(", ")} will remain locked.</p>
                      </div>
                    )}
                  </div>

                  {/* Action button */}
                  <button
                    onClick={() => {
                      if (isDisableBasic) return;
                      handleCheckoutInit(plan);
                    }}
                    disabled={isDisableBasic}
                    className={`w-full mt-10 py-4 rounded-2xl font-extrabold text-sm transition-all duration-300 ${
                      isDisableBasic
                        ? "bg-gray-700 text-gray-400 cursor-not-allowed opacity-50"
                        : plan.popular
                        ? "bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20"
                        : "bg-[#3a1d15] hover:bg-[#46251b] text-orange-400 border border-[#5a2c1f]"
                    } active:scale-[0.98]`}
                  >
                    {isDisableBasic ? "Trial Completed" : `Subscribe (${plan.price})`}
                  </button>
                </div>
              );
            })}
          </div>

          {paywallMode && (
            <div className="text-center mt-10 relative z-10">
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 text-gray-400 hover:text-orange-400 transition font-semibold text-sm bg-transparent border-none cursor-pointer"
              >
                <LogOut size={16} /> Sign out of account
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

export default UserSubscription;
