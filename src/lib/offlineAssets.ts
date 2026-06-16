import { toast } from "sonner";

// Curated list of critical assets to cache for faster repeat loads.
const OFFLINE_ASSETS: string[] = [
  "/",
  "/manifest.json",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/favicon.jpg",
];

const CACHE_NAME = "mediscanix-offline-v1";

export async function downloadOfflineAssets(): Promise<void> {
  if (!("caches" in window)) {
    toast.error("Offline caching is not supported on this browser");
    return;
  }

  const toastId = toast.loading("Downloading offline assets... 0%", {
    description: "Preparing app for offline use",
    duration: Infinity,
  });

  try {
    const cache = await caches.open(CACHE_NAME);
    let done = 0;
    const total = OFFLINE_ASSETS.length;

    await Promise.all(
      OFFLINE_ASSETS.map(async (url) => {
        try {
          const res = await fetch(url, { cache: "reload" });
          if (res.ok) await cache.put(url, res.clone());
        } catch {
          // Skip failed asset, continue with rest
        } finally {
          done += 1;
          const pct = Math.round((done / total) * 100);
          toast.loading(`Downloading offline assets... ${pct}%`, {
            id: toastId,
            description: `${done} of ${total} files cached`,
            duration: Infinity,
          });
        }
      })
    );

    toast.success("Offline assets ready", {
      id: toastId,
      description: `${total} files cached for faster loading`,
      duration: 4000,
    });
  } catch (err) {
    toast.error("Could not download offline assets", {
      id: toastId,
      description: err instanceof Error ? err.message : "Unknown error",
      duration: 4000,
    });
  }
}

export async function hasOfflineAssets(): Promise<boolean> {
  if (!("caches" in window)) return false;
  try {
    const names = await caches.keys();
    return names.includes(CACHE_NAME);
  } catch {
    return false;
  }
}
