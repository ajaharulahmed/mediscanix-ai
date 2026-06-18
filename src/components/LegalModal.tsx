import { X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

interface LegalModalProps {
  open: boolean;
  onClose: () => void;
  type: "privacy" | "terms" | "contact";
}

const LegalModal = ({ open, onClose, type }: LegalModalProps) => {
  const { t } = useLanguage();

  if (!open) return null;

  const titles: Record<string, string> = {
    privacy: t("privacyPolicy"),
    terms: t("termsOfService"),
    contact: t("contactUs"),
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[80vh] bg-background rounded-3xl shadow-2xl overflow-hidden animate-fade-in">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="font-display text-xl font-bold text-foreground">{titles[type]}</h2>
          <button onClick={onClose} className="capsule-btn p-2" aria-label={t("close")}>
            <X className="w-5 h-5 text-foreground" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[65vh] prose prose-sm dark:prose-invert">
          {type === "privacy" && <PrivacyContent />}
          {type === "terms" && <TermsContent />}
          {type === "contact" && <ContactContent />}
        </div>
      </div>
    </div>
  );
};

const PrivacyContent = () => (
  <div className="space-y-4 text-sm text-foreground">
    <h3 className="text-lg font-bold">Privacy Policy — MediScanix AI</h3>
    <p className="text-muted-foreground"><strong>Effective Date:</strong> April 2026</p>

    <h4 className="font-semibold mt-4">1. Information We Collect</h4>
    <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
      <li><strong>Account Data:</strong> Name, email address, and password (encrypted) when you sign up.</li>
      <li><strong>Profile Data:</strong> Date of birth, blood group, weight, height, phone number, and country — voluntarily provided for personalized health guidance.</li>
      <li><strong>Usage Data:</strong> Search queries, uploaded images (processed in real-time and not stored), and interaction logs.</li>
      <li><strong>Device Data:</strong> Browser type, device type, and language preference.</li>
    </ul>

    <h4 className="font-semibold mt-4">2. How We Use Your Data</h4>
    <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
      <li>To provide AI-powered health analysis and personalized dosage recommendations.</li>
      <li>To maintain your search history and favorites for convenience.</li>
      <li>To improve our AI models and service quality (anonymized data only).</li>
      <li>To communicate important updates about the service.</li>
    </ul>

    <h4 className="font-semibold mt-4">3. Data Storage & Security</h4>
    <p className="text-muted-foreground">Your Name, DOB, Blood Group, and physical stats are stored securely for personalized health tracking. We never share your data with third parties.</p>
    <p className="text-muted-foreground">All data is encrypted at rest and in transit using industry-standard AES-256 encryption. We use secure cloud infrastructure with SOC 2 Type II compliance. Uploaded images are processed in real-time and are <strong>never permanently stored</strong> on our servers.</p>

    <h4 className="font-semibold mt-4">4. Data Sharing</h4>
    <p className="text-muted-foreground">We <strong>never sell, rent, or share</strong> your personal data with third parties. Data may only be disclosed if required by law or to protect the safety of our users.</p>

    <h4 className="font-semibold mt-4">5. Your Rights</h4>
    <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
      <li>Access, update, or delete your profile data at any time.</li>
      <li>Delete your entire account and all associated data permanently.</li>
      <li>Export your search history and favorites.</li>
    </ul>

    <h4 className="font-semibold mt-4">6. Cookies</h4>
    <p className="text-muted-foreground">We use essential cookies only for authentication and session management. No third-party tracking cookies are used.</p>

    <h4 className="font-semibold mt-4">7. Children's Privacy</h4>
    <p className="text-muted-foreground">MediScanix AI is not intended for users under 13 years of age. We do not knowingly collect data from children.</p>
  </div>
);

const TermsContent = () => (
  <div className="space-y-4 text-sm text-foreground">
    <h3 className="text-lg font-bold">Terms of Service — MediScanix AI</h3>
    <p className="text-muted-foreground"><strong>Effective Date:</strong> April 2026</p>

    <h4 className="font-semibold mt-4">1. Acceptance of Terms</h4>
    <p className="text-muted-foreground">By using MediScanix AI, you agree to these Terms of Service. If you do not agree, please do not use the service.</p>

    <h4 className="font-semibold mt-4">2. Service Description</h4>
    <p className="text-muted-foreground">MediScanix AI provides AI-powered health information including medicine analysis, prescription reading, skin/hair analysis, and nutritional guidance. <strong>This is not a substitute for professional medical advice, diagnosis, or treatment.</strong></p>

    <h4 className="font-semibold mt-4">3. Medical Disclaimer</h4>
    <p className="text-muted-foreground font-semibold">⚠️ MediScanix AI provides informational guidance only. Always consult a qualified healthcare professional before making medical decisions. Never disregard professional medical advice based on AI-generated content.</p>

    <h4 className="font-semibold mt-4">4. User Responsibilities</h4>
    <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
      <li>Provide accurate profile information for personalized guidance.</li>
      <li>Do not upload inappropriate or non-medical images.</li>
      <li>Do not attempt to misuse the AI for non-health purposes.</li>
      <li>Keep your account credentials secure.</li>
    </ul>

    <h4 className="font-semibold mt-4">5. Rate Limits</h4>
    <p className="text-muted-foreground">To ensure fair usage, each user is limited to a reasonable number of AI queries per hour. Excessive usage may be temporarily restricted.</p>

    <h4 className="font-semibold mt-4">6. Intellectual Property</h4>
    <p className="text-muted-foreground">All content, design, and AI models within MediScanix AI are proprietary. Users may not reproduce, distribute, or reverse-engineer any part of the service.</p>

    <h4 className="font-semibold mt-4">7. Account Termination</h4>
    <p className="text-muted-foreground">We reserve the right to suspend or terminate accounts that violate these terms. Users may delete their account at any time from the profile settings.</p>

    <h4 className="font-semibold mt-4">8. Limitation of Liability</h4>
    <p className="text-muted-foreground">MediScanix AI is provided "as is" without warranties. We are not liable for any health outcomes resulting from the use of AI-generated information.</p>
  </div>
);

const ContactContent = () => (
  <div className="space-y-4 text-sm text-foreground">
    <h3 className="text-lg font-bold">Contact Us — MediScanix AI</h3>

    <div className="neu-card p-4 space-y-3">
      <div>
        <p className="font-semibold text-foreground">📧 Email Support</p>
        <p className="text-muted-foreground">support@mediscanix.ai</p>
      </div>
      <div>
        <p className="font-semibold text-foreground">🐛 Report a Bug</p>
        <p className="text-muted-foreground">bugs@mediscanix.ai</p>
      </div>
      <div>
        <p className="font-semibold text-foreground">💼 Business Inquiries</p>
        <p className="text-muted-foreground">business@mediscanix.ai</p>
      </div>
      <div>
        <p className="font-semibold text-foreground">📍 Location</p>
        <p className="text-muted-foreground">MediScanix AI — Global Health Technology Platform</p>
      </div>
    </div>

    <p className="text-muted-foreground mt-4">We typically respond within 24-48 hours. For urgent medical concerns, please contact your local healthcare provider or emergency services.</p>

    <div className="mt-4 p-4 rounded-2xl bg-primary/10 border border-primary/20">
      <p className="text-sm text-primary font-semibold">💡 Feedback</p>
      <p className="text-sm text-muted-foreground mt-1">Your feedback helps us improve MediScanix AI. Use the "Reviews & Feedback" option in the app menu to share your experience.</p>
    </div>
  </div>
);

export default LegalModal;
