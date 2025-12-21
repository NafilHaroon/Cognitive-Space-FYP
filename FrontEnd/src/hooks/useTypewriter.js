import { useState, useEffect, useRef } from 'react';

/**
 * Custom hook for typewriter animation effect
 * @param {string} text - The text to animate
 * @param {number} speed - Typing speed in milliseconds (default: 30)
 * @param {boolean} startTyping - Whether to start typing immediately
 * @param {boolean} loop - Whether to loop the animation
 * @param {number} pauseTime - Pause time at the end in milliseconds (default: 1000)
 */
const useTypewriter = (text, speed = 30, startTyping = true, loop = false, pauseTime = 1000) => {
  const [displayText, setDisplayText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const intervalRef = useRef(null);
  const pauseTimeoutRef = useRef(null);

  useEffect(() => {
    if (!text || !startTyping) {
      setDisplayText('');
      setIsTyping(false);
      setIsComplete(false);
      setCurrentIndex(0);
      return;
    }

    // Clear any existing intervals/timeouts
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    if (pauseTimeoutRef.current) {
      clearTimeout(pauseTimeoutRef.current);
    }

    // Reset state
    setDisplayText('');
    setIsTyping(true);
    setIsComplete(false);
    setCurrentIndex(0);

    // Start typing animation
    intervalRef.current = setInterval(() => {
      setCurrentIndex(prevIndex => {
        const nextIndex = prevIndex + 1;
        
        if (nextIndex <= text.length) {
          setDisplayText(text.slice(0, nextIndex));
          return nextIndex;
        } else {
          // Typing complete
          setIsTyping(false);
          setIsComplete(true);
          
          if (loop) {
            // Start pause before looping
            pauseTimeoutRef.current = setTimeout(() => {
              setCurrentIndex(0);
              setDisplayText('');
              setIsTyping(true);
              setIsComplete(false);
            }, pauseTime);
          }
          
          clearInterval(intervalRef.current);
          return prevIndex;
        }
      });
    }, speed);

    // Cleanup function
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (pauseTimeoutRef.current) {
        clearTimeout(pauseTimeoutRef.current);
      }
    };
  }, [text, speed, startTyping, loop, pauseTime]);

  // Manual control functions
  const startTypingAnimation = () => {
    if (text && !isTyping) {
      setCurrentIndex(0);
      setDisplayText('');
      setIsTyping(true);
      setIsComplete(false);
    }
  };

  const stopTypingAnimation = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    if (pauseTimeoutRef.current) {
      clearTimeout(pauseTimeoutRef.current);
    }
    setIsTyping(false);
    setIsComplete(true);
    setDisplayText(text);
  };

  const resetAnimation = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    if (pauseTimeoutRef.current) {
      clearTimeout(pauseTimeoutRef.current);
    }
    setDisplayText('');
    setIsTyping(false);
    setIsComplete(false);
    setCurrentIndex(0);
  };

  return {
    displayText,
    isTyping,
    isComplete,
    currentIndex,
    progress: text ? (currentIndex / text.length) * 100 : 0,
    startTypingAnimation,
    stopTypingAnimation,
    resetAnimation
  };
};

export default useTypewriter;
