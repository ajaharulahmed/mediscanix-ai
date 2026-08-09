import { useEffect, useRef } from "react";

interface AdSlotProps {
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

const AdSlot = ({ className = "" }: AdSlotProps) => {
  const adRef = useRef<HTMLDivElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    const el = adRef.current;
    if (!el) return;

    const tryPush = () => {
      if (pushed.current) return true;
      if (el.offsetWidth < 1) return false; // avoid "No slot size for availableWidth=0"
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushed.current = true;
      } catch {
        // AdSense not loaded or ad blocker active
      }
      return true;
    };

    if (tryPush()) return;
    const ro = new ResizeObserver(() => {
      if (tryPush()) ro.disconnect();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);


  return (
    <div className={`w-full flex justify-center ${className}`} ref={adRef}>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client="ca-pub-9825411629751712"
        data-ad-slot="auto"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};

export default AdSlot;
