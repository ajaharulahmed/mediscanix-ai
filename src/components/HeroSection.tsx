import { Shield, Sparkles, ArrowDown } from "lucide-react";

const HeroSection = () => {
  return (
    <section className="py-16 text-center">
      <div className="inline-flex items-center gap-2 capsule-btn px-5 py-2 text-sm text-muted-foreground mb-6">
        <Sparkles className="w-4 h-4 text-primary" />
        AI-Powered Medicine Scanner
      </div>

      <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground leading-tight mb-4">
        Your Smart Guide to <span className="text-primary text-glow">Safe Medicine Use</span>
      </h1>

      <p className="text-muted-foreground text-lg max-w-xl mx-auto mb-8">
        Scan any medicine with your camera, upload a prescription, or type a name — get instant AI-powered dosage guidance.
      </p>

      <div className="flex items-center justify-center gap-3 mb-12">
        <div className="neu-card flex items-center gap-3 px-5 py-3">
          <Shield className="w-5 h-5 text-primary" />
          <span className="text-sm font-medium text-foreground">Trusted by 50K+ users</span>
        </div>
      </div>

      {/* How It Works SEO Section */}
      <div className="max-w-3xl mx-auto">
        <h2 className="font-display text-2xl font-bold text-foreground mb-6">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: "1", title: "Scan or Search", desc: "Use your camera, upload a photo of medicine packaging, or type the name." },
            { step: "2", title: "AI Analyzes", desc: "Our machine learning cross-references verified medical databases for accuracy." },
            { step: "3", title: "Get Guidance", desc: "Receive dosage, timing, intake method, and recovery tips — in your language." },
          ].map(item => (
            <div key={item.step} className="neu-card text-center">
              <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-3 font-display font-bold">
                {item.step}
              </div>
              <h3 className="font-display font-bold text-foreground mb-1">{item.title}</h3>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>
        <div className="flex justify-center mt-6">
          <ArrowDown className="w-5 h-5 text-muted-foreground animate-float" />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
