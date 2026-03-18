'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Hero Banner */}
      <div className="relative border-b border-white/5">
        <div className="absolute inset-0 bg-gradient-to-b from-gold-400/5 to-transparent pointer-events-none" />
        <div className="max-w-4xl mx-auto px-6 py-16 md:py-24 relative z-10">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-platinum-500 hover:text-gold-400 transition-colors mb-8 font-formal">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 relative flex-shrink-0">
              <Image src="/hummingbird-logo.png" alt="Semona's Dreams" fill className="object-contain drop-shadow-[0_0_8px_rgba(212,175,55,0.3)]" sizes="48px" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-formal font-light text-white tracking-wide">Terms of Service</h1>
              <p className="text-sm text-platinum-500 font-formal mt-1">Last updated: March 18, 2026</p>
            </div>
          </div>
          <p className="text-platinum-400 font-formal text-lg leading-relaxed max-w-2xl">
            Please read these terms carefully before using Semona&apos;s Dreams. By accessing or using our platform, you agree to be bound by these terms.
          </p>
        </div>
      </div>

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="max-w-4xl mx-auto px-6 py-12 md:py-16"
      >
        <div className="space-y-12 text-platinum-300 font-formal leading-relaxed">

          {/* 1 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">1. Acceptance of Terms</h2>
            <p className="mb-3">By creating an account or using any part of Semona&apos;s Dreams (the &quot;Platform&quot;), operated by Semona&apos;s Dreams LLC (&quot;Company,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;), you agree to these Terms of Service (&quot;Terms&quot;). If you do not agree, do not use the Platform.</p>
            <p>These Terms apply to all users, including visitors, registered users, and subscribers of any tier. We may update these Terms from time to time, and continued use of the Platform after changes constitutes acceptance of the revised Terms.</p>
          </section>

          {/* 2 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">2. Description of Service</h2>
            <p className="mb-3">Semona&apos;s Dreams is an AI-powered creative platform that enables users to generate original books from text prompts and transform written stories into cinematic video experiences. The Platform uses artificial intelligence for text generation, scene analysis, image creation, text-to-speech narration, and video motion synthesis.</p>
            <p>The quality, style, and output of AI-generated content may vary and is not guaranteed to meet specific expectations. AI-generated content should be reviewed by the user before distribution or commercial use.</p>
          </section>

          {/* 3 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">3. Account Registration</h2>
            <p className="mb-3">To access most features, you must create an account with a valid email address and password. You are responsible for maintaining the confidentiality of your credentials and for all activity that occurs under your account.</p>
            <p className="mb-3">You must be at least 13 years of age to use the Platform. If you are under 18, you represent that you have your parent or guardian&apos;s consent.</p>
            <p>You agree to provide accurate, current, and complete information during registration and to update such information as necessary.</p>
          </section>

          {/* 4 — THE KEY SECTION */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">4. Content Ownership & Intellectual Property</h2>
            <div className="bg-gold-400/5 border border-gold-400/20 rounded-xl p-6 mb-6">
              <h3 className="text-white font-semibold mb-3">Your Content — You Own It</h3>
              <p className="mb-3">You retain full ownership of all content you create using the Platform, including AI-generated books, videos, images, and audio narrations (&quot;User Content&quot;). Semona&apos;s Dreams claims no ownership rights over your creations.</p>
              <p>This applies to all paid subscription tiers. You are free to use, distribute, sell, modify, and commercialize your User Content without restriction or additional fees.</p>
            </div>
            <h3 className="text-white font-semibold mb-3">Limited Platform License</h3>
            <p className="mb-3">By using the Platform, you grant Semona&apos;s Dreams a limited, non-exclusive, royalty-free license to process, store, and transmit your content solely for the purpose of providing the service to you (e.g., running your text through AI models, storing your generated videos, rendering your scenes).</p>
            <p className="mb-3">This license terminates when you delete your content or your account.</p>
            <h3 className="text-white font-semibold mb-3">Showcase Permission</h3>
            <p className="mb-3">We may, with your explicit opt-in consent, feature anonymized or credited examples of content created on the Platform in our marketing materials, showcase gallery, or social media. You may opt out at any time by contacting us.</p>
            <h3 className="text-white font-semibold mb-3">Platform Intellectual Property</h3>
            <p>The Semona&apos;s Dreams name, logo (the golden hummingbird mark), brand identity, website design, user interface, and underlying technology are the exclusive property of Semona&apos;s Dreams LLC. You may not copy, modify, distribute, or create derivative works based on our brand assets without written permission.</p>
          </section>

          {/* 5 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">5. AI-Generated Content Disclaimer</h2>
            <p className="mb-3">Content generated by the Platform is produced by artificial intelligence. While we strive for quality, we do not guarantee that AI-generated content is accurate, original, non-infringing, or suitable for any particular purpose.</p>
            <p className="mb-3">The current legal landscape regarding copyright protection for AI-generated works is evolving. We make no representations about the copyrightability of AI-generated content under applicable law. You are responsible for understanding and complying with the intellectual property laws in your jurisdiction.</p>
            <p>You acknowledge that AI-generated outputs may occasionally produce content that resembles existing works. You are solely responsible for reviewing generated content before publication or commercial use.</p>
          </section>

          {/* 6 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">6. Acceptable Use</h2>
            <p className="mb-3">You agree not to use the Platform to:</p>
            <ul className="list-none space-y-2 pl-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Generate content that is illegal, harmful, threatening, abusive, harassing, defamatory, or otherwise objectionable</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Create content that exploits or harms minors in any way</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Upload books or content for which you do not hold the necessary rights or permissions</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Impersonate any person, author, or entity</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Attempt to reverse-engineer, decompile, or extract the underlying AI models or algorithms</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Use automated systems (bots, scrapers) to access the Platform in a manner that exceeds reasonable use</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Interfere with or disrupt the Platform&apos;s infrastructure or other users&apos; experience</li>
            </ul>
            <p className="mt-4">We reserve the right to suspend or terminate accounts that violate these guidelines, with or without notice.</p>
          </section>

          {/* 7 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">7. Subscriptions & Payments</h2>
            <p className="mb-3">Semona&apos;s Dreams offers subscription plans (Dreamer, Visionary, Studio) with varying levels of access and generation capacity. Pricing and plan details are displayed on the Platform and may change with notice.</p>
            <p className="mb-3"><span className="text-white font-medium">Billing.</span> Subscriptions are billed on a recurring monthly or annual basis through Stripe, our payment processor. By subscribing, you authorize us to charge your payment method on each billing cycle.</p>
            <p className="mb-3"><span className="text-white font-medium">Auto-Renewal.</span> Subscriptions automatically renew unless you cancel before the end of the current billing period. You can cancel at any time from your account settings.</p>
            <p className="mb-3"><span className="text-white font-medium">Refunds.</span> We generally do not offer refunds for partial billing periods. If you believe you were charged in error, please contact us at <a href="mailto:support@semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">support@semonasdreams.com</a> within 14 days of the charge.</p>
            <p><span className="text-white font-medium">Plan Changes.</span> You may upgrade or downgrade your plan at any time. Upgrades take effect immediately; downgrades take effect at the start of the next billing cycle.</p>
          </section>

          {/* 8 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">8. Uploaded Content</h2>
            <p className="mb-3">If you upload a book or manuscript to the Platform, you represent and warrant that you own or have the necessary rights and permissions to use that content for video generation on the Platform.</p>
            <p>You are solely responsible for ensuring that uploaded content does not infringe on any third party&apos;s copyrights, trademarks, or other intellectual property rights. We reserve the right to remove content that we believe, in good faith, infringes on others&apos; rights.</p>
          </section>

          {/* 9 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">9. Service Availability</h2>
            <p className="mb-3">We strive to maintain high availability of the Platform but do not guarantee uninterrupted access. The Platform may experience downtime for maintenance, updates, or unforeseen technical issues.</p>
            <p>We reserve the right to modify, suspend, or discontinue any feature of the Platform at any time, with reasonable notice when possible. We are not liable for any losses resulting from service interruptions.</p>
          </section>

          {/* 10 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">10. Account Termination</h2>
            <p className="mb-3"><span className="text-white font-medium">By You.</span> You may delete your account at any time. Upon deletion, your personal data will be removed in accordance with our Privacy Policy. Generated content stored on our servers will be deleted within 30 days.</p>
            <p className="mb-3"><span className="text-white font-medium">By Us.</span> We may suspend or terminate your account if you violate these Terms, engage in abusive behavior, or if required by law. We will provide notice when reasonably possible.</p>
            <p><span className="text-white font-medium">Data Export.</span> Before account deletion, you may download your generated content. We recommend exporting your books and videos before requesting account termination.</p>
          </section>

          {/* 11 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">11. Limitation of Liability</h2>
            <p className="mb-3">To the maximum extent permitted by applicable law, Semona&apos;s Dreams LLC, its officers, directors, employees, and affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including but not limited to loss of profits, data, or goodwill, arising out of or in connection with your use of the Platform.</p>
            <p>Our total liability for any claim arising from these Terms or your use of the Platform shall not exceed the amount you paid to us in the twelve (12) months preceding the claim.</p>
          </section>

          {/* 12 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">12. Indemnification</h2>
            <p>You agree to indemnify and hold harmless Semona&apos;s Dreams LLC and its officers, directors, employees, and agents from any claims, damages, losses, or expenses (including reasonable attorneys&apos; fees) arising from your use of the Platform, your User Content, or your violation of these Terms.</p>
          </section>

          {/* 13 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">13. Governing Law</h2>
            <p>These Terms shall be governed by and construed in accordance with the laws of the State of Oregon, United States, without regard to conflict of law principles. Any disputes arising under these Terms shall be resolved in the state or federal courts located in Oregon.</p>
          </section>

          {/* 14 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">14. Contact</h2>
            <p className="mb-3">If you have questions about these Terms, please contact us:</p>
            <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-6">
              <p className="text-white font-medium mb-1">Semona&apos;s Dreams LLC</p>
              <p className="text-sm text-platinum-400">Email: <a href="mailto:legal@semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">legal@semonasdreams.com</a></p>
              <p className="text-sm text-platinum-400">Website: <a href="https://semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">semonasdreams.com</a></p>
            </div>
          </section>

        </div>

        {/* Bottom nav */}
        <div className="mt-16 pt-8 border-t border-white/5 flex items-center justify-between">
          <Link href="/" className="text-sm text-platinum-500 hover:text-gold-400 transition-colors font-formal">
            ← Back to Home
          </Link>
          <Link href="/privacy" className="text-sm text-platinum-500 hover:text-gold-400 transition-colors font-formal">
            Privacy Policy →
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
