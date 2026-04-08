import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";

export default function Terms() {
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

        <h1 className="text-3xl font-bold text-white mb-2">Terms & Conditions</h1>
        <p className="text-white/40 text-sm mb-10">Last updated: April 2025</p>

        <div className="space-y-8 text-white/70 leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-white mb-3">1. Acceptance of terms</h2>
            <p>By creating an account or using GrowFlow AI, you agree to these Terms & Conditions. If you do not agree, please do not use the service.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">2. The service</h2>
            <p>GrowFlow AI provides an AI-powered content generation platform that helps creators produce platform-native content (Instagram, YouTube Shorts, Twitter threads, LinkedIn posts) from a single idea. The service is provided as-is and may change over time.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">3. Your account</h2>
            <ul className="list-disc list-inside space-y-1.5 text-white/60">
              <li>You must be at least 13 years old to use GrowFlow AI</li>
              <li>You are responsible for keeping your account credentials secure</li>
              <li>You may not share your account with others or create multiple accounts</li>
              <li>We reserve the right to suspend accounts that violate these terms</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">4. Subscriptions and billing</h2>
            <ul className="list-disc list-inside space-y-1.5 text-white/60">
              <li><strong className="text-white/80">Free plan</strong>: 1 content generation, no time limit</li>
              <li><strong className="text-white/80">Starter plan</strong>: ₹299/month, 50 generations per month</li>
              <li><strong className="text-white/80">Pro plan</strong>: ₹499/month, unlimited generations</li>
              <li>Subscriptions are billed monthly and renew automatically</li>
              <li>You can cancel at any time from your settings — your plan remains active until the end of the billing period</li>
              <li>Refunds are not provided for partial months</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">5. Acceptable use</h2>
            <p className="mb-3">You agree not to use GrowFlow AI to generate:</p>
            <ul className="list-disc list-inside space-y-1.5 text-white/60">
              <li>Content that is illegal, harmful, or violates any applicable laws</li>
              <li>Spam, phishing, or deceptive content</li>
              <li>Content that harasses, threatens, or discriminates against individuals or groups</li>
              <li>Misinformation designed to deceive people</li>
            </ul>
            <p className="mt-3">We reserve the right to terminate accounts that misuse the platform.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">6. Content ownership</h2>
            <p>You own the content you generate using GrowFlow AI. We do not claim any rights to your outputs. By using the platform, you grant us a limited license to process your inputs through AI models solely to provide the service.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">7. AI limitations</h2>
            <p>AI-generated content may sometimes be inaccurate, incomplete, or unsuitable for your intended use. Always review and edit generated content before publishing. We are not responsible for outcomes resulting from use of AI-generated content.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">8. Limitation of liability</h2>
            <p>GrowFlow AI is provided "as is" without warranties of any kind. We are not liable for indirect, incidental, or consequential damages arising from use of the service. Our total liability to you shall not exceed the amount you paid us in the past 3 months.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">9. Changes to terms</h2>
            <p>We may update these terms from time to time. We'll notify you of material changes via email or in-app notice. Continued use of the service after changes constitutes acceptance of the updated terms.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">10. Contact</h2>
            <p>For questions about these terms, reach us through the Support page in your account.</p>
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
