import { useLocation } from "wouter";
import { useRef, useLayoutEffect } from "react";

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const keyRef = useRef(0);
  const prevLocation = useRef(location);

  if (prevLocation.current !== location) {
    prevLocation.current = location;
    keyRef.current += 1;
  }

  // Snap scroll to top synchronously, before the new page paints, so it
  // doesn't visually race against the sticky header's nav-pill animation.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [location]);

  return (
    <div key={keyRef.current} className="page-enter" style={{ width: "100%" }}>
      {children}
    </div>
  );
}
