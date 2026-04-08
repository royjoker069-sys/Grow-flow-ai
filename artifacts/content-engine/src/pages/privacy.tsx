import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";

export default function Privacy() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="mb-10">
          <Link href="/">
            <Logo size="md" />
          </Link>
        </div>

        <Link href="/">
          <span className="inline-flex items-center gap-1.5 text-sm text-white/40 hover:text-white/70 transition-colors mb-8 cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </span>
        </Link>

        <h1 className="text-3xl font-bold text-white mb-2">Privacy Policy</h1>
        <p className="text-white/40 text-sm mb-10">Last updated: April 2025</p>

        <div className="space-y-8 text-white/70 leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-white mb-3">1. Who we are</h2>
            <p>GrowFlow AI is a content generation platform that helps creators turn a single idea into multi-platform content. When we say "we", "us", or "GrowFlow AI", we mean the team behind this product.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">2. What we collect</h2>
            <p className="mb-3">We collect the minimum information needed to run the service:</p>
            <ul className="list-disc list-inside space-y-1.5 text-white/60">
              <li>Account information (name, email) provided during sign-up via Clerk</li>
              <li>Content you generate on the platform (ideas, outputs)</li>
              <li>Subscription and billing information, processed by Razorpay</li>
              <li>Basic usage data (generation count, feature usage) to improve the product</li>
              <li>Notification preferences you set in your account settings</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">3. How we use your data</h2>
            <ul className="list-disc list-inside space-y-1.5 text-white/60">
              <li>To provide and improve the GrowFlow AI service</li>
              <li>To manage your subscription and billing</li>
              <li>To send you account-related notifications (trial status, billing alerts)</li>
              <li>To send weekly digests if you've opted in</li>
              <li>To understand how people use the product and make it better</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">4. Who we share data with</h2>
            <p className="mb-3">We do not sell your data. We share it only with services that help us operate:</p>
            <ul className="list-disc list-inside space-y-1.5 text-white/60">
              <li><strong className="text-white/80">Clerk</strong> — authentication and user management</li>
              <li><strong className="text-white/80">Razorpay</strong> — payment processing and subscription billing</li>
              <li><strong className="text-white/80">OpenAI / Anthropic</strong> — AI model API calls for content generation (your ideas are sent to generate content; we do not use them to train models)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">5. Data retention</h2>
            <p>We retain your generated content and account data for as long as your account is active. If you delete your account, we delete your personal data within 30 days. Billing records may be retained for legal compliance.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">6. Your rights</h2>
            <p className="mb-3">You have the right to:</p>
            <ul className="list-disc list-inside space-y-1.5 text-white/60">
              <li>Access the data we hold about you</li>
              <li>Request deletion of your account and data</li>
              <li>Update your notification preferences at any time in Settings</li>
              <li>Opt out of marketing emails at any time</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">7. Cookies</h2>
            <p>We use cookies and local storage for authentication session management. We do not use advertising or tracking cookies.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">8. Security</h2>
            <p>We use industry-standard encryption in transit (HTTPS) and at rest. Authentication is handled by Clerk, a dedicated auth provider with SOC 2 compliance. Payment data is never stored on our servers — it is handled entirely by Razorpay.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">9. Contact</h2>
            <p>If you have questions about your privacy or want to request data deletion, contact us via the Support page in your account.</p>
          </section>
        </div>

        <div className="mt-16 pt-8 border-t border-white/8 flex items-center justify-between text-xs text-white/25">
          <span>© 2025 GrowFlow AI. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/terms"><span className="hover:text-white/50 transition-colors cursor-pointer">Terms</span></Link>
            <Link href="/privacy"><span className="hover:text-white/50 transition-colors cursor-pointer">Privacy</span></Link>
          </div>
        </div>
      </div>
    </div>
  );
}
