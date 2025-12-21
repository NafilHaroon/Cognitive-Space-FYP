import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { SwatchIcon } from '@heroicons/react/24/outline';

const ThemeToggle = ({ className = '', showLabel = true }) => {
  const { currentTheme, changeTheme, themes } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const getNextTheme = () => {
    const themeKeys = Object.keys(themes);
    const currentIndex = themeKeys.indexOf(currentTheme.name.toLowerCase());
    const nextIndex = (currentIndex + 1) % themeKeys.length;
    return themeKeys[nextIndex];
  };

  const handleToggle = () => {
    const nextTheme = getNextTheme();
    changeTheme(nextTheme);
  };

  const handleThemeSelect = (themeKey) => {
    changeTheme(themeKey);
    setIsOpen(false);
  };

  return (
    <div className={`relative ${className}`}>
      {/* Quick Toggle Button */}
      <button
        onClick={handleToggle}
        className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
          showLabel 
            ? 'bg-theme-surface hover:bg-theme-background border border-theme-border' 
            : 'p-2 bg-theme-surface hover:bg-theme-background rounded-full border border-theme-border'
        }`}
        title="Quick theme toggle"
      >
        <SwatchIcon className="w-4 h-4 text-theme-text" />
        {showLabel && (
          <span className="text-sm text-theme-text font-medium">
            {currentTheme.name}
          </span>
        )}
      </button>

      {/* Full Theme Selector (Optional) */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-48 bg-theme-surface border border-theme-border rounded-lg shadow-lg z-50">
          <div className="p-2">
            <div className="text-xs font-medium text-theme-textSecondary mb-2 px-2">
              Choose Theme
            </div>
            {Object.entries(themes).map(([key, theme]) => (
              <button
                key={key}
                onClick={() => handleThemeSelect(key)}
                className={`w-full flex items-center justify-between px-2 py-2 text-sm rounded-md transition-colors ${
                  currentTheme.name === theme.name
                    ? 'bg-theme-primary text-white'
                    : 'text-theme-text hover:bg-theme-background'
                }`}
              >
                <span>{theme.name}</span>
                {currentTheme.name === theme.name && (
                  <span className="text-xs">✓</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeToggle;
