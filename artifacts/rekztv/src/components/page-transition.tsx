import { useLocation } from "wouter";
import { useRef } from "react";

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const keyRef = useRef(0);
  const prevLocation = useRef(location);

  if (prevLocation.current !== location) {
    prevLocation.current = location;
    keyRef.current += 1;
  }

  return (
    <div key={keyRef.current} className="page-enter" style={{ width: "100%" }}>
      {children}
    </div>
  );
}
