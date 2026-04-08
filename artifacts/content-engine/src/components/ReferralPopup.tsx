import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Gift, X, Share2, Users, Star } from "lucide-react";
import { Button } from "./ui/button";
import { useReferralInfo, useMarkReferralPopupSeen } from "@/hooks/useReferral";

export function ReferralPopup() {
  const [visible, setVisible] = useState(false);
  const { data: referral, isSuccess } = useReferralInfo();
  const markSeen = useMarkReferralPopupSeen();

  useEffect(() => {
    if (!isSuccess) return;
    if (referral?.hasSeenReferralPopup) return;
    const timer = setTimeout(() => setVisible(true), 2500);
    return () => clearTimeout(timer);
  }, [isSuccess, referral?.hasSeenReferralPopup]);

  function dismiss() {
    setVisible(false);
    markSeen.mutate();
  }

  function handleWhatsApp() {
    const link = referral?.shareableLink ?? window.location.origin;
    const message = encodeURIComponent(
      `Hey, I found this tool GrowFlow AI that turns 1 idea into multiple content posts instantly.\n\nTry it here: ${link}\n\nYou also get bonus access if you join.`
    );
    window.open(`https://wa.me/?text=${message}`, "_blank");
    dismiss();
  }

  return (
    <AnimatePresence>
      {visible && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm"
            onClick={dismiss}
          />
          <motion.div
            key="popup"
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="fixed z-[100] left-1/2 -translate-x-1/2 bottom-8 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 w-[calc(100vw-2rem)] max-w-sm"
          >
            <div
              className="relative rounded-2xl overflow-hidden p-6"
              style={{
                background:
                  "linear-gradient(145deg, rgba(16,6,40,0.98) 0%, rgba(10,3,28,0.98) 100%)",
                border: "1px solid rgba(124,58,237,0.3)",
                boxShadow:
                  "0 0 0 1px rgba(255,255,255,0.04), 0 24px 60px rgba(0,0,0,0.7), 0 0 80px rgba(124,58,237,0.12)",
              }}
            >
              <button
                onClick={dismiss}
                className="absolute top-3.5 right-3.5 text-white/30 hover:text-white/70 transition-colors p-1 rounded-lg hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(124,58,237,0.3), rgba(168,85,247,0.2))",
                    border: "1px solid rgba(124,58,237,0.3)",
                  }}
                >
                  <Gift className="w-5 h-5 text-violet-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white leading-tight">
                    🎁 Get Free Access
                  </h3>
                  <p className="text-[11px] text-white/40 mt-0.5">One-time offer for you</p>
                </div>
              </div>

              <p className="text-sm text-white/80 leading-relaxed mb-1.5">
                Invite <span className="font-semibold text-white">2 friends</span> and unlock{" "}
                <span className="font-semibold text-violet-300">extra premium days</span> for free.
              </p>
              <p className="text-xs text-white/40 mb-5">
                Your friends also get bonus access when they join.
              </p>

              <div className="flex gap-2 mb-4">
                <div className="flex-1 rounded-lg px-3 py-2 text-center"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <div className="flex items-center justify-center gap-1.5 mb-0.5">
                    <Users className="w-3.5 h-3.5 text-violet-400" />
                    <span className="text-xs font-bold text-white">+7 days</span>
                  </div>
                  <p className="text-[10px] text-white/35">per referral</p>
                </div>
                <div className="flex-1 rounded-lg px-3 py-2 text-center"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <div className="flex items-center justify-center gap-1.5 mb-0.5">
                    <Star className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs font-bold text-white">Friends</span>
                  </div>
                  <p className="text-[10px] text-white/35">also benefit</p>
                </div>
              </div>

              <Button
                onClick={handleWhatsApp}
                className="w-full h-11 font-semibold text-sm rounded-xl mb-2.5 relative overflow-hidden"
                style={{
                  background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)",
                  boxShadow: "0 4px 20px rgba(37,211,102,0.25)",
                }}
              >
                <Share2 className="w-4 h-4 mr-2" />
                Invite on WhatsApp
              </Button>

              <button
                onClick={dismiss}
                className="w-full text-center text-xs text-white/30 hover:text-white/55 transition-colors py-1"
              >
                Skip for now
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
