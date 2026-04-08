import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useUser } from "@clerk/react";
import { motion, AnimatePresence } from "framer-motion";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { HelpCircle, Loader2, CheckCircle2, MessageSquare, Mail, Clock } from "lucide-react";

const formSchema = z.object({
  subject: z.string().min(3, "Subject must be at least 3 characters"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

const FAQ_ITEMS = [
  {
    q: "How many generations do I get on the free plan?",
    a: "The free Explorer plan gives you 3 free tries for every tool — content generation, hooks, strategy, and more. Upgrade to Creator (₹249/mo) for 50 generations or Infinity (₹399/mo) for unlimited access.",
  },
  {
    q: "How do I cancel my subscription?",
    a: "You can cancel anytime from Settings → Subscription. Your access continues until the end of the billing period.",
  },
  {
    q: "What platforms does GrowFlow AI support?",
    a: "We generate optimized content for Instagram, YouTube Shorts, Twitter/X threads, and LinkedIn — all from one idea.",
  },
  {
    q: "Can I regenerate content I don't like?",
    a: "Yes! Every generated piece has a Regenerate button. You can also use Reuse from your History page to tweak and regenerate.",
  },
  {
    q: "What is the 7-Day Strategy feature?",
    a: "The Strategy Planner creates a psychologically-sequenced week of content across all 4 platforms, tailored to your niche and goal.",
  },
];

export default function Support() {
  const { user } = useUser();
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { subject: "", message: "" },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    try {
      const res = await fetch("/api/support/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: values.subject,
          message: values.message,
          email: user?.primaryEmailAddress?.emailAddress,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setSubmitted(true);
    } catch {
      toast({ variant: "destructive", title: "Failed to send message", description: "Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8 pb-16 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-1.5 flex items-center gap-3">
          <HelpCircle className="w-7 h-7 text-blue-400" />
          Support
        </h1>
        <p className="text-white/50 text-sm">We usually respond within 24 hours on business days.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: MessageSquare, label: "Message Us", desc: "Use the form below", color: "text-blue-400", bg: "bg-blue-500/8 border-blue-500/15" },
          { icon: Mail, label: "Email", desc: "growflowaihelp@gmail.com", color: "text-violet-400", bg: "bg-violet-500/8 border-violet-500/15" },
          { icon: Clock, label: "Response Time", desc: "Within 24 hours", color: "text-emerald-400", bg: "bg-emerald-500/8 border-emerald-500/15" },
        ].map(({ icon: Icon, label, desc, color, bg }) => (
          <div key={label} className={`rounded-xl border ${bg} p-4 flex items-center gap-3`}>
            <div className={`w-9 h-9 rounded-lg bg-black/20 border border-white/8 flex items-center justify-center shrink-0`}>
              <Icon className={`w-4.5 h-4.5 ${color}`} />
            </div>
            <div>
              <p className="text-white/80 text-sm font-semibold">{label}</p>
              <p className="text-white/40 text-xs mt-0.5">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-2xl border border-emerald-500/20 bg-emerald-500/8 p-8 text-center space-y-4"
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-lg">Message sent!</h3>
              <p className="text-white/55 text-sm mt-1.5 max-w-sm mx-auto">
                We've received your message and will get back to you at{" "}
                <span className="text-white/80 font-medium">{user?.primaryEmailAddress?.emailAddress}</span>{" "}
                within 24 hours.
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setSubmitted(false); form.reset(); }}
              className="text-emerald-400/70 hover:text-emerald-400 text-xs"
            >
              Send another message
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl border border-white/8 p-5 md:p-6"
            style={{
              background: "linear-gradient(135deg, rgba(59,130,246,0.06) 0%, rgba(255,255,255,0.02) 100%)",
              backdropFilter: "blur(20px)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)",
            }}
          >
            <h2 className="text-white font-semibold text-base mb-5">Send us a message</h2>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="rounded-lg bg-black/20 border border-white/5 px-4 py-3 flex items-center gap-2.5">
                  {user?.imageUrl && (
                    <img src={user.imageUrl} alt="" className="w-6 h-6 rounded-full border border-white/10" />
                  )}
                  <div className="min-w-0">
                    <p className="text-white/60 text-xs">Sending as</p>
                    <p className="text-white/85 text-xs font-medium truncate">{user?.primaryEmailAddress?.emailAddress}</p>
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white/70 text-sm font-medium">Subject</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Question about billing, Feature request..."
                          className="bg-black/20 border-white/10 text-white placeholder:text-white/25 focus-visible:ring-blue-500/40 rounded-xl h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-red-400 text-xs" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white/70 text-sm font-medium">Message</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe your issue or question in detail..."
                          className="resize-none h-32 bg-black/20 border-white/10 text-white placeholder:text-white/25 focus-visible:ring-blue-500/40 rounded-xl text-sm"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-red-400 text-xs" />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    disabled={loading}
                    className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold shadow-lg shadow-blue-900/30 rounded-xl px-6"
                  >
                    {loading ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</>
                    ) : (
                      <><MessageSquare className="w-4 h-4 mr-2" /> Send Message</>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        <h2 className="text-white font-semibold text-base">Frequently Asked Questions</h2>
        {FAQ_ITEMS.map((item, i) => (
          <div
            key={i}
            className="rounded-xl border border-white/8 overflow-hidden cursor-pointer hover:bg-white/2 transition-colors"
            style={{ background: "rgba(255,255,255,0.015)" }}
            onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
          >
            <div className="flex items-center justify-between px-4 py-3.5 gap-4">
              <span className="text-white/80 text-sm font-medium">{item.q}</span>
              <span className={`text-white/30 shrink-0 text-lg transition-transform duration-200 ${expandedFaq === i ? "rotate-45" : ""}`}>+</span>
            </div>
            <AnimatePresence>
              {expandedFaq === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  <p className="px-4 pb-4 text-white/55 text-sm leading-relaxed border-t border-white/5 pt-3">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}
