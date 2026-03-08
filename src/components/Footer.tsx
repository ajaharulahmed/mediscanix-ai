import AdSlot from "@/components/AdSlot";

const Footer = () => {
  return (
    <footer className="border-t border-border py-8 mt-12">
      <div className="container mx-auto px-4">
        <AdSlot className="mb-6" />
        <p className="text-center text-xs text-muted-foreground mb-2 font-semibold">
          Version 0.2
        </p>
        <p className="text-center text-xs text-muted-foreground italic mb-4">
          AI-generated guidance. Consult a doctor before use.
        </p>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} All Rights Reserved — <span className="font-semibold text-foreground">MediScanix AI</span>
          </p>
          <nav className="flex items-center gap-6">
            {["Privacy Policy", "Terms of Service", "Contact Us"].map(link => (
              <button key={link} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                {link}
              </button>
            ))}
          </nav>
        </div>
        <p className="text-xs text-muted-foreground text-center mt-4 max-w-xl mx-auto">
          Your Name, DOB, Blood Group, and physical stats are stored securely for personalized health tracking. We never share your data with third parties.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
