import React, { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { motion } from 'framer-motion';
export function OrientationGuard() {
  const [isLandscape, setIsLandscape] = useState(false);
  useEffect(() => {
    const checkOrientation = () => {
      // Check if device is mobile (rough check via touch capability or width)
      const isMobile = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
      // Check orientation
      const landscape = window.innerWidth > window.innerHeight;
      setIsLandscape(isMobile && landscape);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);
  if (!isLandscape) return null;
  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-8 text-center">
      <motion.div
        animate={{ rotate: [0, -90, 0] }}
        transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
        className="mb-8"
      >
        <Smartphone className="w-24 h-24 text-neon-blue" />
      </motion.div>
      <h2 className="text-3xl font-display font-bold italic text-white mb-4">
        PORTRAIT MODE ONLY
      </h2>
      <p className="text-muted-foreground font-mono max-w-md">
        Velocity Legends is designed for one-handed play. Please rotate your device to continue.
      </p>
    </div>
  );
}