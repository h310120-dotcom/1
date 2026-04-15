import React, { useEffect, useState, useRef } from 'react';
import gsap from 'gsap';

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [cursorText, setCursorText] = useState('');
  const [hasMoved, setHasMoved] = useState(false);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    // Set initial centering
    gsap.set(cursor, { xPercent: -50, yPercent: -50 });

    // Use quickTo for much smoother performance than standard gsap.to
    const xTo = gsap.quickTo(cursor, 'x', { duration: 0.15, ease: 'power3.out' });
    const yTo = gsap.quickTo(cursor, 'y', { duration: 0.15, ease: 'power3.out' });

    const onMouseMove = (e: MouseEvent) => {
      setHasMoved(true);
      xTo(e.clientX);
      yTo(e.clientY);
    };

    const onMouseOver = (e: MouseEvent) => {
      let target = e.target as HTMLElement | null;
      
      // Handle text nodes
      if (target && target.nodeType === Node.TEXT_NODE) {
        target = target.parentElement;
      }

      if (!target || typeof target.closest !== 'function') return;

      // Ignore elements with .no-cursor
      if (target.closest('.no-cursor')) {
        setIsHovering(false);
        setCursorText('');
        return;
      }

      // Look for data-cursor-text anywhere in the parent chain first
      const textEl = target.closest('[data-cursor-text]');
      // Look for interactive elements
      const interactiveEl = target.closest('a, button, input, select, .interactive');
      
      if (textEl) {
        setIsHovering(true);
        setCursorText(textEl.getAttribute('data-cursor-text') || '');
      } else if (interactiveEl) {
        setIsHovering(true);
        setCursorText('');
      } else {
        setIsHovering(false);
        setCursorText('');
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseover', onMouseOver);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseover', onMouseOver);
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      className={`fixed top-0 left-0 pointer-events-none z-[9999] flex items-center justify-center transition-all duration-300 ease-out ${
        hasMoved ? 'opacity-100' : 'opacity-0'
      } ${
        isHovering ? 'w-24 h-24 bg-slate-800/95 backdrop-blur-sm' : 'w-4 h-4 bg-slate-400/80'
      } rounded-full`}
    >
      <span 
        ref={textRef} 
        className={`text-white font-semibold uppercase tracking-wider transition-all duration-200 ${
          cursorText.length > 5 ? 'text-sm' : 'text-base'
        } ${
          cursorText ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        }`}
      >
        {cursorText}
      </span>
    </div>
  );
}
