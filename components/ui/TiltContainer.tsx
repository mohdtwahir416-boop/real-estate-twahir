"use client";

import { motion, useMotionValue, useTransform } from "framer-motion";
import { ReactNode, useState, useEffect } from "react";

interface TiltContainerProps {
  children: ReactNode;
  className?: string;
}

export default function TiltContainer({ children, className }: TiltContainerProps) {
  const [shouldTilt, setShouldTilt] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isMobile = window.innerWidth < 768;
    if (!mediaQuery.matches && !isMobile) {
      setShouldTilt(true);
    }
  }, []);

  const x = useMotionValue(200);
  const y = useMotionValue(200);

  // Map coordinate range 0-400 to rotation bounds -10deg to 10deg
  const rotateX = useTransform(y, [0, 400], [8, -8]);
  const rotateY = useTransform(x, [0, 400], [-8, 8]);

  function handleMouseMove(event: React.MouseEvent<HTMLDivElement, MouseEvent>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    x.set((mouseX / width) * 400);
    y.set((mouseY / height) * 400);
  }

  function handleMouseLeave() {
    x.set(200);
    y.set(200);
  }

  if (!shouldTilt) {
    return (
      <div className={className}>
        {children}
      </div>
    );
  }

  return (
    <div style={{ perspective: 1000 }} className={className}>
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        whileHover={{
          scale: 1.02,
          z: 8,
        }}
        transition={{ type: "spring", stiffness: 350, damping: 25 }}
        className="w-full h-full"
      >
        {children}
      </motion.div>
    </div>
  );
}
