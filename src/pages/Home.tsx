import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import PageTransition from '../components/PageTransition';
import MagneticButton from '../components/MagneticButton';
import { ArrowRight, Sparkles } from 'lucide-react';

export default function Home() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Staggered entrance animation for elements
    gsap.fromTo(
      '.hero-element',
      { y: 50, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1,
        stagger: 0.1,
        ease: 'power3.out',
      }
    );

    // Parallax effect for floating shapes
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const { clientX, clientY } = e;
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      
      const moveX = (clientX - centerX) / centerX;
      const moveY = (clientY - centerY) / centerY;

      gsap.to('.shape-bg', {
        x: moveX * -30,
        y: moveY * -30,
        duration: 1.5,
        ease: 'power2.out'
      });
      
      gsap.to('.shape-fg', {
        x: moveX * 20,
        y: moveY * 20,
        duration: 1.5,
        ease: 'power2.out'
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <PageTransition>
      <div ref={containerRef} className="min-h-screen flex flex-col items-center justify-center p-8 bg-[#E0DED8] relative overflow-hidden">
        {/* Background decorative elements - Parallax */}
        <div className="shape-bg absolute top-20 left-10 md:left-32 w-32 h-32 md:w-48 md:h-48 bg-amber-100 rounded-full opacity-60 animate-[pulse_4s_infinite]" />
        <div className="shape-fg absolute bottom-20 right-10 md:right-32 w-40 h-40 md:w-56 md:h-56 bg-rose-100 rounded-3xl opacity-60 animate-[pulse_5s_infinite] rotate-12" />
        <div className="shape-bg absolute top-1/3 right-1/4 w-20 h-20 md:w-32 md:h-32 bg-sky-100 rounded-full opacity-60 animate-[pulse_6s_infinite]" />
        <div className="shape-fg absolute bottom-1/3 left-1/4 w-16 h-16 bg-teal-100 rounded-2xl opacity-60 rotate-45" />

        <div className="z-10 text-center max-w-5xl w-full">
          <h1 
            className="hero-element text-6xl md:text-[10rem] font-bold mb-6 tracking-tight text-slate-800 leading-none"
            data-cursor-text="HELLO!"
          >
            Hello <br /> World.
          </h1>
          <p 
            className="hero-element text-lg md:text-2xl font-medium mb-16 max-w-3xl mx-auto bg-white px-8 py-4 brutal-border brutal-shadow-sm inline-block text-slate-600"
            data-cursor-text="PLAY"
          >
            Welcome to my interactive playground.
          </p>

          <div className="hero-element flex flex-col sm:flex-row gap-6 justify-center items-center mt-8">
            <Link to="/feed" data-cursor-text="GO">
              <MagneticButton className="group bg-sky-50 text-slate-700 px-8 py-4 text-xl md:text-2xl font-semibold brutal-border brutal-shadow hover:bg-sky-100 transition-colors">
                <Sparkles className="w-6 h-6 md:w-8 md:h-8 group-hover:animate-pulse text-sky-500" />
                Explore Feed
              </MagneticButton>
            </Link>
            
            <Link to="/profile" data-cursor-text="GO">
              <MagneticButton className="group bg-amber-50 text-slate-700 px-8 py-4 text-xl md:text-2xl font-semibold brutal-border brutal-shadow hover:bg-amber-100 transition-colors">
                My Profile
                <ArrowRight className="w-6 h-6 md:w-8 md:h-8 group-hover:translate-x-2 transition-transform text-amber-500" />
              </MagneticButton>
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
