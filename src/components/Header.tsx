import { Menu, Search } from "lucide-react";

interface HeaderProps {
  onMenuToggle: () => void;
}

const Header = ({ onMenuToggle }: HeaderProps) => {
  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-background/80 border-b border-border">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <button
          onClick={onMenuToggle}
          className="capsule-btn p-3 flex items-center justify-center"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5 text-foreground" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center animate-pulse-glow">
            <Search className="w-4 h-4 text-primary-foreground" />
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-foreground">
            Medi<span className="text-primary">Search</span>
          </h1>
        </div>

        <div className="w-11" /> {/* Spacer for alignment */}
      </div>
    </header>
  );
};

export default Header;
