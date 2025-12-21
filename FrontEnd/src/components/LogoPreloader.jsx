import React, { useEffect } from 'react';
import logo from '../assets/logo.png';

// Ultra-aggressive logo preloading component
const LogoPreloader = () => {
  useEffect(() => {
    // Multiple preloading strategies
    const strategies = [
      // Strategy 1: Multiple Image instances
      () => {
        const images = Array.from({ length: 5 }, () => {
          const img = new Image();
          img.src = logo;
          return img;
        });
        return images;
      },
      
      // Strategy 2: Fetch API preload
      () => {
        fetch(logo, { 
          method: 'GET',
          cache: 'force-cache'
        }).then(() => {
        });
      },
      
      // Strategy 3: Link preload (already in HTML)
      () => {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.href = logo;
        link.as = 'image';
        link.type = 'image/png';
        document.head.appendChild(link);
      }
    ];

    // Execute all strategies
    strategies.forEach(strategy => {
      try {
        strategy();
      } catch (error) {
        console.warn('Logo preload strategy failed:', error);
      }
    });

  }, []);

  return null; // This component doesn't render anything
};

export default LogoPreloader;
