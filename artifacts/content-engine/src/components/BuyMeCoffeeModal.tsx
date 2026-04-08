import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, Loader2, Heart, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCreateTipOrder, useVerifyTipOrder } from "@/hooks/useSubscription";

declare global { interface Window { Razorpay: any; } }

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const TIERS = [
  {
    amount: 4900 as const,
    label: "Quick Coffee",
    price: "₹49",
    emoji: "☕",
    desc: "A little fuel to keep GrowFlow running.",
    color: "border-amber-500/30 hover:border-amber-500/50 hover:bg-amber-500/5",
    selectedColor: "border-amber-500/60 bg-amber-500/10",
  },
  {
    amount: 9900 as const,
    label: "Big Coffee",
    price: "₹99",
    emoji: "☕☕",
    desc: "Twice the love. You're a legend.",
    color: "border-violet-500/30 hover:border-violet-500/50 hover:bg-violet-500/5",
    selectedColor: "border-violet-500/60 bg-violet-500/10",
    highlight: true,
  },
];

interface BuyMeCoffeeModalProps {
  open: boolean;
  onClose: () => void;
}

type State = "idle" | "loading" | "success" | "error";

export function BuyMeCoffeeModal({ open, onClose }: BuyMeCoffeeModalProps) {
  const [selected, setSelected] = useState<4900 | 9900>(4900);
  const [state, setState] = useState<State>("idle");
  const [successMsg, setSuccessMsg] = useState("");
  const createOrder = useCreateTipOrder();
  const verifyOrder = useVerifyTipOrder();
  const { toast } = useToast();

  const tier = TIERS.find(t => t.amount === selected)!;

  const handlePayment = async () => {
    setState("loading");
    try {
      const loaded = await loadRazorpay();
      if (!loaded) {
        toast({ variant: "destructive", title: "Could not load payment gateway. Check your connection." });
        setState("idle");
        return;
      }

      const data = await createOrder.mutateAsync({ amount: selected });

      const options = {
        key: data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        order_id: data.orderId,
        amount: data.amount,
        currency: data.currency,
        name: "GrowFlow AI",
        description: tier.label,
        theme: { color: "#7c3aed" },
        handler: async (response: any) => {
          try {
            const result = await verifyOrder.mutateAsync({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              amount: selected,
            });
            setSuccessMsg(result.message ?? "Thank you! ☕");
            setState("success");
          } catch {
            setState("error");
          }
        },
        modal: {
          ondismiss: () => {
            if (state === "loading") setState("error");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast({ variant: "destructive", title: err.message || "Failed to start payment" });
      setState("idle");
    }
  };

  const handleClose = () => {
    setState("idle");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={handleClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative w-full max-w-sm rounded-2xl border border-white/10 overflow-hidden"
            style={{
              background: "linear-gradient(135deg, rgba(15,8,35,0.98) 0%, rgba(20,10,45,0.98) 100%)",
              backdropFilter: "blur(24px)",
              boxShadow: "0 0 60px -10px rgba(124,58,237,0.35)",
            }}
          >
            <div className="h-0.5 w-full bg-gradient-to-r from-amber-500 via-orange-400 to-amber-500" />

            <div className="p-6">
              <button onClick={handleClose} className="absolute top-5 right-5 text-white/30 hover:text-white/60 transition-colors">
                <X className="w-4 h-4" />
              </button>

              <AnimatePresence mode="wait">
                {state === "success" ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center text-center py-4"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.1 }}
                      className="w-16 h-16 rounded-full bg-amber-500/15 border-2 border-amber-500/40 flex items-center justify-center mb-4 text-3xl"
                    >
                      ☕
                    </motion.div>
                    <h2 className="text-xl font-bold text-white mb-2">Thank you! 🙏</h2>
                    <p className="text-white/60 text-sm leading-relaxed mb-5">{successMsg}</p>
                    <div className="flex items-center gap-1.5 text-xs text-white/30 mb-5">
                      <Heart className="w-3 h-3 text-red-400/60 fill-red-400/60" />
                      <span>Built with love. Powered by coffee.</span>
                    </div>
                    <Button
                      className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-semibold"
                      onClick={handleClose}
                    >
                      Keep creating →
                    </Button>
                  </motion.div>
                ) : state === "error" ? (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center text-center py-4"
                  >
                    <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-3xl">
                      😔
                    </div>
                    <h2 className="text-lg font-bold text-white mb-1">Payment incomplete</h2>
                    <p className="text-white/50 text-sm mb-5">No charge was made. Want to try again?</p>
                    <Button
                      className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold mb-2"
                      onClick={() => { setState("idle"); handlePayment(); }}
                    >
                      Try again
                    </Button>
                    <button onClick={handleClose} className="text-xs text-white/30 hover:text-white/50 transition-colors">Maybe later</button>
                  </motion.div>
                ) : (
                  <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <div className="flex items-center gap-2.5 mb-5">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/20 flex items-center justify-center text-xl">
                        ☕
                      </div>
                      <div>
                        <h2 className="font-bold text-white text-base leading-tight">Buy us a coffee</h2>
                        <p className="text-white/40 text-xs mt-0.5">Help keep GrowFlow AI alive and growing</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-5">
                      {TIERS.map(t => (
                        <button
                          key={t.amount}
                          onClick={() => setSelected(t.amount)}
                          className={`relative p-4 rounded-xl border transition-all duration-200 text-left
                            ${selected === t.amount ? t.selectedColor : t.color}
                          `}
                        >
                          {t.highlight && (
                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] font-bold text-violet-300 bg-violet-500/20 border border-violet-500/30 rounded-full px-2 py-0.5">
                              ★ Popular
                            </div>
                          )}
                          <div className="text-2xl mb-2">{t.emoji}</div>
                          <div className="text-xs font-semibold text-white/80">{t.label}</div>
                          <div className="text-lg font-bold text-white mt-0.5">{t.price}</div>
                          <div className="text-[10px] text-white/35 mt-1 leading-snug">{t.desc}</div>
                          {selected === t.amount && (
                            <div className="absolute top-2 right-2">
                              <div className="w-4 h-4 rounded-full bg-violet-500 flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 text-white" />
                              </div>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>

                    <Button
                      className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-semibold shadow-lg shadow-amber-900/30"
                      onClick={handlePayment}
                      disabled={state === "loading"}
                    >
                      {state === "loading" ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Opening payment...</>
                      ) : (
                        <>☕ Buy {tier.label} · {tier.price}</>
                      )}
                    </Button>

                    <p className="text-center text-[10px] text-white/20 mt-3">
                      One-time payment · No subscription · Secured by Razorpay
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
