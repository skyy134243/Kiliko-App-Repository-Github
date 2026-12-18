import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface FloatingBackdropProps {
  intense?: boolean;
}

export const FloatingBackdrop: React.FC<FloatingBackdropProps> = ({ intense = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to('.kiliko-orb-orange', {
        y: -28,
        x: 18,
        scale: 1.08,
        duration: 5.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('.kiliko-orb-blue', {
        y: 26,
        x: -22,
        scale: 1.06,
        duration: 6.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.7,
      });
      gsap.to('.kiliko-orb-white', {
        y: -18,
        x: -12,
        duration: 4.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.1,
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-kiliko-grid"
    >
      {/* Top-right vibrant orange atmospheric glow */}
      <div
        className={`kiliko-orb-orange absolute -top-28 -right-20 rounded-full blur-[110px] ${
          intense ? 'w-[440px] h-[440px] bg-orange-500/25' : 'w-[380px] h-[380px] bg-orange-500/18'
        }`}
      />

      {/* Bottom-left electric blue atmospheric glow */}
      <div
        className={`kiliko-orb-blue absolute -bottom-32 -left-24 rounded-full blur-[120px] ${
          intense ? 'w-[460px] h-[460px] bg-sky-500/22' : 'w-[400px] h-[400px] bg-sky-500/16'
        }`}
      />

      {/* Center subtle white/blue rim light */}
      <div className="kiliko-orb-white absolute top-1/3 left-1/2 -translate-x-1/2 w-[300px] h-[300px] rounded-full bg-blue-400/10 blur-[100px]" />

      {/* Subtle architectural vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(7,8,13,0.65)_100%)]" />
    </div>
  );
};
