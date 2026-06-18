import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Download, Share2, CloudDownload } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import iconMedicalReport from "@/assets/icon-medical-report.png";
import iconPrescription from "@/assets/icon-prescription.png";
import iconSkinHair from "@/assets/icon-skin-hair.png";
import iconHealthChat from "@/assets/icon-health-chat.png";
import iconMedicineSearch from "@/assets/icon-medicine-search.png";
import iconNutritionGuide from "@/assets/icon-nutrition-guide.png";
import iconBloodDonate from "@/assets/icon-blood-donate.png";
import iconBloodReceive from "@/assets/icon-blood-receive.png";
import iconFoodCalories from "@/assets/icon-food-calories.png";
import ToolModal from "./ToolModal";
import SearchToolModal from "./SearchToolModal";
import BloodDonateModal from "./BloodDonateModal";
import BloodReceiveModal from "./BloodReceiveModal";
import FoodCaloriesModal from "./FoodCaloriesModal";
import NutritionGuideModal from "./NutritionGuideModal";
import IOSInstallSheet from "./IOSInstallSheet";
import { downloadOfflineAssets, hasOfflineAssets } from "@/lib/offlineAssets";
import type { SearchCategory } from "./CategorySelector";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

interface ActionDashboardProps {
  onNavigate: (section: string) => void;
}

const cards = [
  { id: "medicine-search", icon: iconMedicineSearch, labelKey: "dashMedicineSearch", descKey: "dashMedicineSearchDesc", color: "from-indigo-500/20 to-blue-500/20", type: "search" as const, searchCategory: "medicines" as SearchCategory },
  { id: "health-chat", icon: iconHealthChat, labelKey: "dashHealthChat", descKey: "dashHealthChatDesc", color: "from-red-500/20 to-orange-500/20", type: "tool" as const },
  { id: "prescription", icon: iconPrescription, labelKey: "dashPrescription", descKey: "dashPrescriptionDesc", color: "from-green-500/20 to-emerald-500/20", type: "tool" as const },
  { id: "medical-report", icon: iconMedicalReport, labelKey: "dashMedicalReport", descKey: "dashMedicalReportDesc", color: "from-blue-500/20 to-cyan-500/20", type: "tool" as const },
  { id: "skin-hair", icon: iconSkinHair, labelKey: "dashSkinHair", descKey: "dashSkinHairDesc", color: "from-pink-500/20 to-purple-500/20", type: "tool" as const },
  { id: "nutrition-guide", icon: iconNutritionGuide, labelKey: "dashNutritionGuide", descKey: "dashNutritionGuideDesc", color: "from-lime-500/20 to-amber-500/20", type: "nutrition-guide" as const },
  { id: "food-calories", icon: iconFoodCalories, labelKey: "dashFoodCalories", descKey: "dashFoodCaloriesDesc", color: "from-orange-500/30 to-red-500/20", type: "food-calories" as const },
  { id: "donate-blood", icon: iconBloodDonate, labelKey: "donateBlood", descKey: "donateBloodDesc", color: "from-rose-500/30 to-red-500/20", type: "blood-donate" as const },
  { id: "need-blood", icon: iconBloodReceive, labelKey: "needBlood", descKey: "needBloodDesc", color: "from-pink-500/30 to-rose-500/20", type: "blood-receive" as const },
];

const ActionDashboard = ({ onNavigate }: ActionDashboardProps) => {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [activeSearch, setActiveSearch] = useState<{ category: SearchCategory; title: string } | null>(null);
  const [donateOpen, setDonateOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [foodOpen, setFoodOpen] = useState(false);
  const [nutritionOpen, setNutritionOpen] = useState(false);
  const [installEvent, setInstallEvent] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [iosSheetOpen, setIosSheetOpen] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const [updateWaiting, setUpdateWaiting] = useState<ServiceWorker | null>(null);

  const isIOS = useMemo(
    () => typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent) && !(/CriOS|FxiOS/.test(navigator.userAgent)),
    []
  );
  const isStandalone =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  useEffect(() => {
    const onBIP = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BIPEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
      toast.success("App installed successfully");
    };
    window.addEventListener("beforeinstallprompt", onBIP);
    window.addEventListener("appinstalled", onInstalled);
    if (isStandalone) setInstalled(true);
    hasOfflineAssets().then(setOfflineReady);

    // Service Worker update lifecycle: surface "Update App" when a new
    // version is waiting. No-op when no SW is registered.
    let cleanupSW: (() => void) | undefined;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (!reg) return;
        if (reg.waiting) setUpdateWaiting(reg.waiting);
        const onUpdateFound = () => {
          const sw = reg.installing;
          if (!sw) return;
          sw.addEventListener("statechange", () => {
            if (sw.state === "installed" && navigator.serviceWorker.controller) {
              setUpdateWaiting(sw);
            }
          });
        };
        reg.addEventListener("updatefound", onUpdateFound);
        const onControllerChange = () => window.location.reload();
        navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
        cleanupSW = () => {
          reg.removeEventListener("updatefound", onUpdateFound);
          navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
        };
      }).catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBIP);
      window.removeEventListener("appinstalled", onInstalled);
      cleanupSW?.();
    };
  }, [isStandalone]);

  const hasUpdate = !!updateWaiting;
  const canPrompt = !!installEvent && !installed;
  const installLabel = hasUpdate
    ? "Update App"
    : installed
    ? "App Installed"
    : installEvent
    ? "Install App"
    : isIOS
    ? "Install on iPhone"
    : "Install App";

  const handleInstall = async () => {
    if (hasUpdate && updateWaiting) {
      toast("Updating to the latest version...", { description: "The app will reload momentarily" });
      try {
        updateWaiting.postMessage({ type: "SKIP_WAITING" });
        setTimeout(() => window.location.reload(), 800);
      } catch {
        window.location.reload();
      }
      return;
    }
    if (installed) {
      toast.success("App is already installed on your device");
      return;
    }
    if (installEvent) {
      toast("Installing App...", { description: "Opening install dialog" });
      try {
        await installEvent.prompt();
        const { outcome } = await installEvent.userChoice;
        if (outcome === "accepted") {
          toast.success("Downloading file... Check notification for status");
        } else {
          toast("Installation cancelled");
        }
        setInstallEvent(null);
      } catch {
        toast.error("Could not start installation");
      }
      return;
    }
    if (isIOS) {
      setIosSheetOpen(true);
      return;
    }
    toast("Install not available yet", {
      description: "Open your browser menu and choose 'Install app' or 'Add to Home Screen'.",
      duration: 6000,
    });
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/?ref=share`;
    const shareData = {
      title: "MediScanix AI",
      text: "Install MediScanix AI — your smart guide to safe medicine use.",
      url,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
    } catch {
      // user cancelled or share failed — fall through to clipboard
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Referral link copied", { description: url });
    } catch {
      toast.error("Could not copy link", { description: url });
    }
  };

  const handleOfflineDownload = async () => {
    if (downloadingOffline) return;
    setDownloadingOffline(true);
    try {
      await downloadOfflineAssets();
      setOfflineReady(await hasOfflineAssets());
    } finally {
      setDownloadingOffline(false);
    }
  };

  // Deep-link: /nutrition-guide and /food-analyzer auto-open their modals
  useEffect(() => {
    if (location.pathname === "/nutrition-guide") setNutritionOpen(true);
    if (location.pathname === "/food-analyzer") setFoodOpen(true);
  }, [location.pathname]);

  const closeDeepLink = (setter: (v: boolean) => void) => {
    setter(false);
    if (location.pathname === "/nutrition-guide" || location.pathname === "/food-analyzer") {
      navigate("/", { replace: true });
    }
  };

  const handleClick = (card: typeof cards[number]) => {
    if (card.type === "search" && (card as any).searchCategory) {
      setActiveSearch({ category: (card as any).searchCategory, title: t(card.labelKey as any) });
    } else if (card.type === "blood-donate") {
      setDonateOpen(true);
    } else if (card.type === "blood-receive") {
      setReceiveOpen(true);
    } else if (card.type === "food-calories") {
      navigate("/food-analyzer");
      setFoodOpen(true);
    } else if (card.type === "nutrition-guide") {
      navigate("/nutrition-guide");
      setNutritionOpen(true);
    } else {
      setActiveTool(card.id);
    }
  };

  return (
    <>
      <section className="py-6">
        <h2 className="font-display text-lg font-bold text-foreground text-center mb-4">
          {t("quickActions")}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() => handleClick(card)}
              className={`neu-card flex flex-col items-center gap-2 p-4 bg-gradient-to-br ${card.color} group cursor-pointer
                transition-all duration-200
                hover:scale-[1.04] hover:shadow-xl
                active:scale-[0.96] active:shadow-inner active:translate-y-0.5
              `}
              style={{
                boxShadow: "6px 6px 12px hsl(var(--muted) / 0.4), -4px -4px 10px hsl(var(--background) / 0.8)",
              }}
            >
              <img
                src={card.icon}
                alt={t(card.labelKey as any)}
                loading="lazy"
                width={56}
                height={56}
                className="w-14 h-14 object-contain group-hover:scale-110 transition-transform duration-300 drop-shadow-lg"
              />
              <span className="text-xs font-bold text-foreground text-center leading-tight">
                {t(card.labelKey as any)}
              </span>
              <span className="text-[10px] text-muted-foreground text-center leading-tight hidden sm:block">
                {t(card.descKey as any)}
              </span>
            </button>
          ))}
        </div>

        <div className="max-w-4xl mx-auto mt-4 px-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={handleInstall}
            disabled={!hasUpdate && (installed || (!canPrompt && !isIOS))}
            aria-label={installLabel}
            title={
              hasUpdate
                ? "A new version is available — tap to update"
                : installed
                ? "App already installed"
                : canPrompt
                ? "Install MediScanix AI on your device"
                : isIOS
                ? "Show iOS install instructions"
                : "Install prompt not available — use browser menu"
            }
            className={`sm:col-span-2 w-full neu-card flex items-center justify-center gap-3 p-4 rounded-2xl cursor-pointer
              ${hasUpdate ? "bg-gradient-to-r from-amber-500 to-orange-600 animate-pulse" : "bg-gradient-to-r from-emerald-500 to-teal-600"}
              text-white font-bold
              transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-[0.98] active:shadow-inner
              disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none`}
            style={{
              boxShadow: "6px 6px 14px hsl(var(--muted) / 0.5), -4px -4px 12px hsl(var(--background) / 0.9)",
            }}
          >
            <Download className="w-5 h-5" strokeWidth={2.5} />
            <span className="text-sm sm:text-base tracking-wide">{installLabel}</span>
          </button>

          <button
            onClick={handleShare}
            aria-label="Share App"
            title="Copy or share the install link"
            className="w-full neu-card flex items-center justify-center gap-2 p-4 rounded-2xl cursor-pointer
              bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold
              transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-[0.98] active:shadow-inner"
            style={{
              boxShadow: "6px 6px 14px hsl(var(--muted) / 0.5), -4px -4px 12px hsl(var(--background) / 0.9)",
            }}
          >
            <Share2 className="w-5 h-5" strokeWidth={2.5} />
            <span className="text-sm tracking-wide">Share App</span>
          </button>

          <button
            onClick={handleOfflineDownload}
            disabled={downloadingOffline}
            aria-label="Download offline assets"
            title={offlineReady ? "Re-download offline assets" : "Download assets for offline use"}
            className="sm:col-span-3 w-full neu-card flex items-center justify-center gap-2 px-4 py-3 rounded-2xl cursor-pointer
              bg-card text-foreground font-semibold border border-border
              transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]
              disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <CloudDownload className="w-4 h-4" strokeWidth={2.5} />
            <span className="text-xs sm:text-sm">
              {downloadingOffline
                ? "Downloading offline assets..."
                : offlineReady
                ? "Offline assets ready — tap to refresh"
                : "Download offline assets"}
            </span>
          </button>
        </div>
      </section>

      <IOSInstallSheet open={iosSheetOpen} onClose={() => setIosSheetOpen(false)} />

      <ToolModal open={!!activeTool} onClose={() => setActiveTool(null)} toolId={activeTool} />
      <SearchToolModal
        open={!!activeSearch} onClose={() => setActiveSearch(null)}
        category={activeSearch?.category || "medicines"} title={activeSearch?.title || "Search"}
      />
      <BloodDonateModal open={donateOpen} onClose={() => setDonateOpen(false)} />
      <BloodReceiveModal open={receiveOpen} onClose={() => setReceiveOpen(false)} />
      <FoodCaloriesModal open={foodOpen} onClose={() => closeDeepLink(setFoodOpen)} />
      <NutritionGuideModal open={nutritionOpen} onClose={() => closeDeepLink(setNutritionOpen)} />
    </>
  );
};

export default ActionDashboard;
