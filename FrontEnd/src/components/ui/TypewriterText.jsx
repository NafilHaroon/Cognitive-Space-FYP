import React from 'react';
import useTypewriter from '../../hooks/useTypewriter';

const TypewriterText = ({
  text,
  speed = 30,
  startTyping = true,
  loop = false,
  pauseTime = 1000,
  className = '',
  showCursor = true,
  cursorBlinkSpeed = 500,
  onComplete,
  onTypingStart,
  onTypingStop,
  children,
  ...props
}) => {
  const {
    displayText,
    isTyping,
    isComplete,
    progress,
    startTypingAnimation,
    stopTypingAnimation,
    resetAnimation
  } = useTypewriter(text, speed, startTyping, loop, pauseTime);

  // Handle callbacks
  React.useEffect(() => {
    if (isComplete && onComplete) {
      onComplete();
    }
  }, [isComplete, onComplete]);

  React.useEffect(() => {
    if (isTyping && onTypingStart) {
      onTypingStart();
    }
  }, [isTyping, onTypingStart]);

  React.useEffect(() => {
    if (!isTyping && !isComplete && onTypingStop) {
      onTypingStop();
    }
  }, [isTyping, isComplete, onTypingStop]);

  // Cursor blinking effect
  const [showCursorBlink, setShowCursorBlink] = React.useState(true);
  
  React.useEffect(() => {
    if (!showCursor) return;
    
    const interval = setInterval(() => {
      setShowCursorBlink(prev => !prev);
    }, cursorBlinkSpeed);

    return () => clearInterval(interval);
  }, [showCursor, cursorBlinkSpeed]);

  return (
    <span 
      className={`typewriter-text ${className}`}
      {...props}
    >
      {children ? children(displayText, isTyping, isComplete, progress) : displayText}
      {showCursor && isTyping && (
        <span 
          className={`inline-block w-0.5 h-4 bg-current ml-1 ${
            showCursorBlink ? 'opacity-100' : 'opacity-0'
          } transition-opacity duration-100`}
        />
      )}
    </span>
  );
};

export default TypewriterText;
