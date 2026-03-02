const Footer = () => {
  return (
    <footer className="border-t border-border py-8 mt-12">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} All Rights Reserved — <span className="font-semibold text-foreground">MediSearch</span>
          </p>
          <nav className="flex items-center gap-6">
            {["Privacy Policy", "Terms of Service", "Contact Us"].map(link => (
              <button key={link} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                {link}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
