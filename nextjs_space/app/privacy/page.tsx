'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPolicy() {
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
              <h1 className="text-3xl md:text-4xl font-formal font-light text-white tracking-wide">Privacy Policy</h1>
              <p className="text-sm text-platinum-500 font-formal mt-1">Last updated: March 18, 2026</p>
            </div>
          </div>
          <p className="text-platinum-400 font-formal text-lg leading-relaxed max-w-2xl">
            Your privacy matters to us. This policy explains what data we collect, how we use it, and the choices you have.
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
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">1. Introduction</h2>
            <p className="mb-3">Semona&apos;s Dreams LLC (&quot;Company,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) operates the Semona&apos;s Dreams platform at <a href="https://semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">semonasdreams.com</a> (the &quot;Platform&quot;). This Privacy Policy describes how we collect, use, store, and protect your personal information when you use our services.</p>
            <p>By using the Platform, you consent to the practices described in this policy. If you do not agree, please do not use the Platform.</p>
          </section>

          {/* 2 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">2. Information We Collect</h2>
            
            <h3 className="text-white font-semibold mb-3 mt-6">Information You Provide</h3>
            <ul className="list-none space-y-2 pl-4 mb-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Account Information:</span> Name, email address, and password when you create an account</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Payment Information:</span> Billing details processed securely through Stripe. We do not store your full credit card number on our servers</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Content:</span> Books you upload, text prompts you provide, and any content you create using the Platform</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Communications:</span> Messages you send to us through support channels or feedback forms</span></li>
            </ul>

            <h3 className="text-white font-semibold mb-3">Information Collected Automatically</h3>
            <ul className="list-none space-y-2 pl-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Usage Data:</span> Pages visited, features used, books created, videos generated, session duration, and interaction patterns</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Device Information:</span> Browser type, operating system, device type, screen resolution, and IP address</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Cookies:</span> Session cookies for authentication and platform functionality (see Section 7)</span></li>
            </ul>
          </section>

          {/* 3 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">3. How We Use Your Information</h2>
            <p className="mb-3">We use collected information for the following purposes:</p>
            <ul className="list-none space-y-2 pl-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Providing the Service:</span> To create your account, process your content through AI models, generate books and videos, and deliver the core Platform experience</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Payment Processing:</span> To manage subscriptions, process payments through Stripe, and handle billing inquiries</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Platform Improvement:</span> To analyze usage patterns, fix bugs, improve AI output quality, and develop new features</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Communication:</span> To send service-related notifications, respond to support requests, and (with your consent) send product updates</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Security:</span> To detect and prevent fraud, abuse, and unauthorized access</span></li>
            </ul>
          </section>

          {/* 4 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">4. AI Processing & Your Content</h2>
            <div className="bg-gold-400/5 border border-gold-400/20 rounded-xl p-6 mb-4">
              <p className="mb-3">When you use the Platform, your content (text prompts, uploaded books, generated scenes) is processed by AI models to provide the service. This processing is covered by the limited license described in our Terms of Service.</p>
              <p className="mb-3"><span className="text-white font-medium">We do not use your personal content to train AI models.</span> Your stories, books, and creative inputs are processed solely to generate your requested outputs and are not incorporated into model training datasets.</p>
              <p>Generated content (books, videos, images, audio) is stored on our servers and accessible through your account until you choose to delete it.</p>
            </div>
          </section>

          {/* 5 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">5. Third-Party Services</h2>
            <p className="mb-3">We share limited information with the following categories of third-party service providers:</p>
            <ul className="list-none space-y-3 pl-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Payment Processing (Stripe):</span> Receives your billing information to process subscription payments. Stripe&apos;s privacy practices are governed by <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer" className="text-gold-400 hover:text-gold-300 transition-colors">Stripe&apos;s Privacy Policy</a></span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">AI Service Providers:</span> Your content is processed by AI models for text generation, image creation, text-to-speech, and video synthesis. Content is transmitted securely and used solely for generation purposes</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Cloud Storage (AWS):</span> Generated files (images, audio, video) are stored on Amazon Web Services infrastructure in the United States</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Analytics:</span> We may use analytics services to understand Platform usage and improve the experience. Analytics data is aggregated and does not identify individual users</span></li>
            </ul>
            <p className="mt-4">We do not sell your personal information to third parties.</p>
          </section>

          {/* 6 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">6. Data Storage & Security</h2>
            <p className="mb-3">Your data is stored on servers located in the United States. We implement industry-standard security measures to protect your information, including:</p>
            <ul className="list-none space-y-2 pl-4 mb-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Encryption of data in transit (TLS/SSL)</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Hashed and salted password storage (bcrypt)</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Secure token-based authentication (JWT)</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> Access controls limiting employee access to personal data</li>
            </ul>
            <p>While we strive to protect your data, no method of electronic storage or transmission is 100% secure. We cannot guarantee absolute security.</p>
          </section>

          {/* 7 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">7. Cookies</h2>
            <p className="mb-3">The Platform uses cookies and similar technologies for the following purposes:</p>
            <ul className="list-none space-y-2 pl-4 mb-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Essential Cookies:</span> Required for authentication, session management, and core Platform functionality. These cannot be disabled without affecting your ability to use the Platform</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Analytics Cookies:</span> Help us understand how the Platform is used and identify areas for improvement. These can be disabled through your browser settings</span></li>
            </ul>
            <p>We do not use advertising or tracking cookies. We do not participate in cross-site tracking or behavioral advertising networks.</p>
          </section>

          {/* 8 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">8. Data Retention</h2>
            <p className="mb-3">We retain your data as follows:</p>
            <ul className="list-none space-y-2 pl-4 mb-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Account Information:</span> Retained as long as your account is active. Deleted within 30 days of account deletion request</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Generated Content:</span> Retained as long as your account is active. Books, videos, and associated files are deleted within 30 days of account deletion</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Payment Records:</span> Retained for up to 7 years as required by tax and financial regulations</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Usage Analytics:</span> Aggregated analytics data may be retained indefinitely in anonymized form</span></li>
            </ul>
          </section>

          {/* 9 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">9. Your Rights</h2>
            <p className="mb-3">Depending on your jurisdiction, you may have the following rights regarding your personal data:</p>
            <ul className="list-none space-y-2 pl-4 mb-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Access:</span> Request a copy of the personal data we hold about you</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Correction:</span> Request correction of inaccurate personal data</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Deletion:</span> Request deletion of your personal data and account</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Export:</span> Request a portable copy of your data in a standard format</span></li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> <span><span className="text-white font-medium">Opt-Out:</span> Opt out of non-essential communications at any time</span></li>
            </ul>
            <p>To exercise any of these rights, contact us at <a href="mailto:privacy@semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">privacy@semonasdreams.com</a>. We will respond to your request within 30 days.</p>
            <div className="mt-4 bg-gold-400/5 border border-gold-400/20 rounded-xl p-4">
              <p className="text-white font-medium mb-1">Account & Data Deletion</p>
              <p className="text-sm mb-2">You can permanently delete your account and all associated data directly at <Link href="/account/delete" className="text-gold-400 hover:text-gold-300 transition-colors">semonasdreams.com/account/delete</Link>. Deletion is typically processed immediately; residual backup data is cycled out within 30 days.</p>
              <p className="text-sm">You can also email <a href="mailto:support@semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">support@semonasdreams.com</a> from your registered address to request deletion if you can&apos;t access your account.</p>
            </div>
          </section>

          {/* 10 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">10. Children&apos;s Privacy</h2>
            <p>The Platform is not directed at children under 13 years of age. We do not knowingly collect personal information from children under 13. If we become aware that we have collected data from a child under 13, we will delete it promptly. If you believe a child under 13 has provided us with personal information, please contact us at <a href="mailto:privacy@semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">privacy@semonasdreams.com</a>.</p>
          </section>

          {/* 11 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">11. California Residents (CCPA)</h2>
            <p className="mb-3">If you are a California resident, you have additional rights under the California Consumer Privacy Act (CCPA):</p>
            <ul className="list-none space-y-2 pl-4 mb-4">
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> The right to know what personal information is collected, used, and shared</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> The right to request deletion of your personal information</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> The right to opt out of the sale of personal information (we do not sell your data)</li>
              <li className="flex items-start gap-2"><span className="text-gold-400 mt-1">•</span> The right to non-discrimination for exercising your privacy rights</li>
            </ul>
          </section>

          {/* 12 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">12. Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. When we make material changes, we will notify you by posting the updated policy on the Platform with a new &quot;Last updated&quot; date and, when appropriate, sending you an email notification. Your continued use of the Platform after changes are posted constitutes your acceptance of the updated policy.</p>
          </section>

          {/* 13 */}
          <section>
            <h2 className="text-xl font-semibold text-gold-400 mb-4 tracking-wide">13. Contact Us</h2>
            <p className="mb-3">If you have questions or concerns about this Privacy Policy or our data practices, please contact us:</p>
            <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-6">
              <p className="text-white font-medium mb-1">Semona&apos;s Dreams LLC</p>
              <p className="text-sm text-platinum-400">Privacy Inquiries: <a href="mailto:privacy@semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">privacy@semonasdreams.com</a></p>
              <p className="text-sm text-platinum-400">General Support: <a href="mailto:support@semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">support@semonasdreams.com</a></p>
              <p className="text-sm text-platinum-400">Website: <a href="https://semonasdreams.com" className="text-gold-400 hover:text-gold-300 transition-colors">semonasdreams.com</a></p>
            </div>
          </section>

        </div>

        {/* Bottom nav */}
        <div className="mt-16 pt-8 border-t border-white/5 flex items-center justify-between">
          <Link href="/" className="text-sm text-platinum-500 hover:text-gold-400 transition-colors font-formal">
            ← Back to Home
          </Link>
          <Link href="/terms" className="text-sm text-platinum-500 hover:text-gold-400 transition-colors font-formal">
            Terms of Service →
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
