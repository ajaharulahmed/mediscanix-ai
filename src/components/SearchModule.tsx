import { useState } from "react";
import { Camera, ImagePlus, Search, ScanLine } from "lucide-react";

interface SearchModuleProps {
  onSearch: (medicine: string) => void;
}

const SUGGESTIONS = [
  "Paracetamol", "Amoxicillin", "Ibuprofen", "Cetirizine",
  "Metformin", "Omeprazole", "Azithromycin", "Pantoprazole",
];

const SearchModule = ({ onSearch }: SearchModuleProps) => {
  const [activeTab, setActiveTab] = useState<"camera" | "upload" | "text">("text");
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filteredSuggestions = query.length > 0
    ? SUGGESTIONS.filter(s => s.toLowerCase().includes(query.toLowerCase()))
    : [];

  const handleSubmit = () => {
    if (query.trim()) {
      onSearch(query.trim());
      setShowSuggestions(false);
    }
  };

  const tabs = [
    { id: "camera" as const, label: "Camera", icon: Camera },
    { id: "upload" as const, label: "Upload", icon: ImagePlus },
    { id: "text" as const, label: "Search", icon: Search },
  ];

  return (
    <section className="max-w-2xl mx-auto mb-12">
      {/* Tab Selector */}
      <div className="flex justify-center gap-3 mb-8">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`capsule-btn px-6 py-3 flex items-center gap-2 text-sm font-semibold transition-all duration-200 ${
              activeTab === tab.id ? "capsule-btn-primary" : "text-muted-foreground"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="neu-card">
        {activeTab === "camera" && (
          <div className="flex flex-col items-center gap-4 py-10">
            <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center animate-float">
              <ScanLine className="w-10 h-10 text-primary" />
            </div>
            <p className="text-muted-foreground text-center">
              Point your camera at medicine packaging or a prescription
            </p>
            <button className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold">
              Open Camera
            </button>
          </div>
        )}

        {activeTab === "upload" && (
          <div className="flex flex-col items-center gap-4 py-10">
            <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center animate-float">
              <ImagePlus className="w-10 h-10 text-primary" />
            </div>
            <p className="text-muted-foreground text-center">
              Upload a photo of medicine or handwritten prescription
            </p>
            <button className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold">
              Choose File
            </button>
          </div>
        )}

        {activeTab === "text" && (
          <div className="relative">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={query}
                onChange={e => { setQuery(e.target.value); setShowSuggestions(true); }}
                onKeyDown={e => e.key === "Enter" && handleSubmit()}
                placeholder="Type a medicine name..."
                className="neu-input flex-1 text-foreground placeholder:text-muted-foreground"
              />
              <button
                onClick={handleSubmit}
                className="capsule-btn-primary capsule-btn px-6 py-3 flex items-center gap-2 text-sm font-semibold"
              >
                <Search className="w-4 h-4" />
                Search
              </button>
            </div>

            {/* Suggestions */}
            {showSuggestions && filteredSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 neu-card p-2 z-10 space-y-1">
                {filteredSuggestions.map(s => (
                  <button
                    key={s}
                    onClick={() => { setQuery(s); setShowSuggestions(false); onSearch(s); }}
                    className="w-full text-left px-4 py-2 rounded-full text-sm text-foreground hover:bg-accent transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default SearchModule;
