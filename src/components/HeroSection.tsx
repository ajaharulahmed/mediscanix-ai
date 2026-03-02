import { Shield, Sparkles } from "lucide-react";

const HeroSection = () => {
  return (
    <section className="py-16 text-center">
      <div className="inline-flex items-center gap-2 capsule-btn px-5 py-2 text-sm text-muted-foreground mb-6">
        <Sparkles className="w-4 h-4 text-primary" />
        AI-Powered Medicine Scanner
      </div>

      <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground leading-tight mb-4">
        Your Health, <span className="text-primary text-glow">Decoded</span>
      </h2>

      <p className="text-muted-foreground text-lg max-w-xl mx-auto mb-8">
        Scan any medicine with your camera, upload a prescription, or type a name — get instant AI-powered dosage guidance.
      </p>

      <div className="flex items-center justify-center gap-3">
        <div className="neu-card flex items-center gap-3 px-5 py-3">
          <Shield className="w-5 h-5 text-primary" />
          <span className="text-sm font-medium text-foreground">Trusted by 50K+ users</span>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
