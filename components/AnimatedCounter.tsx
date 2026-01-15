
import React, { useEffect, useRef } from 'react';
import { useMotionValue, useSpring } from 'https://esm.sh/framer-motion@11.0.8?external=react,react-dom';

interface AnimatedCounterProps {
  value: number;
  className?: string;
  startAtZero?: boolean;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({ value, className, startAtZero = false }) => {
  const ref = useRef<HTMLSpanElement>(null);
  // If startAtZero is true, we initialize at 0 and then animate to the value
  const motionValue = useMotionValue(startAtZero ? 0 : value);
  const springValue = useSpring(motionValue, {
    damping: 30,
    stiffness: 80,
  });

  useEffect(() => {
    // If we want the "going up" effect, we can force it to 0 then to value, 
    // but the key-based remount in Dashboard.tsx is cleaner for the refresh button.
    motionValue.set(value);
  }, [value, motionValue]);

  useEffect(() => {
    const unsubscribe = springValue.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = Math.round(latest).toLocaleString();
      }
    });
    return () => unsubscribe();
  }, [springValue]);

  return <span ref={ref} className={className}>{startAtZero ? '0' : value.toLocaleString()}</span>;
};
