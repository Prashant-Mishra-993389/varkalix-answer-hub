
import React, { useEffect, useRef } from 'react';

const InteractiveBackground: React.FC = () => {
  const bubbleRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const bubble = bubbleRef.current;
    if (!bubble) return;
    
    let animationFrameId: number;
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    
    // Initial position
    let bubbleX = window.innerWidth / 2;
    let bubbleY = window.innerHeight / 2;
    
    // Physics parameters
    const speed = 0.03; // How fast the bubble follows the mouse
    const breathSpeed = 0.005; // Speed of the breathing effect
    let breathSize = 0;
    
    // Track mouse position
    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    
    // Animation loop
    const animate = () => {
      // Smooth following of mouse with easing
      bubbleX += (mouseX - bubbleX) * speed;
      bubbleY += (mouseY - bubbleY) * speed;
      
      // Breathing effect
      breathSize = Math.sin(Date.now() * breathSpeed) * 20;
      
      // Apply transforms
      bubble.style.transform = `translate3d(${bubbleX - bubble.clientWidth / 2}px, ${bubbleY - bubble.clientHeight / 2}px, 0) scale(${1 + Math.sin(Date.now() * 0.001) * 0.05})`;
      
      // Update background gradient
      const hueRotation = Math.sin(Date.now() * 0.0005) * 20;
      bubble.style.filter = `hue-rotate(${hueRotation}deg)`;
      
      animationFrameId = requestAnimationFrame(animate);
    };
    
    animate();
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);
  
  return (
    <div className="interactive-background">
      <div className="bubble-container">
        <div 
          ref={bubbleRef} 
          className="interactive-bubble"
        />
      </div>
    </div>
  );
};

export default InteractiveBackground;
