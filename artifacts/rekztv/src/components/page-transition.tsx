import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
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
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={keyRef.current}
        style={{ width: "100%" }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
