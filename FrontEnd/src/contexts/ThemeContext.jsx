import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSelector } from 'react-redux';

const ThemeContext = createContext();

// Available themes - Simplified to Light and Dark only
export const themes = {
  light: {
    name: 'Light',
    description: 'Clean and bright interface',
    colors: {
      primary: '#3B82F6',
      secondary: '#6366F1',
      background: '#FFFFFF',
      surface: '#F8FAFC',
      surfaceSecondary: '#F1F5F9',
      text: '#1F2937',
      textSecondary: '#6B7280',
      textMuted: '#9CA3AF',
      border: '#E5E7EB',
      borderSecondary: '#D1D5DB',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6'
    },
    className: 'theme-light'
  },
  dark: {
    name: 'Dark',
    description: 'Easy on the eyes in low light',
    colors: {
      primary: '#60A5FA',
      secondary: '#818CF8',
      background: '#111827',
      surface: '#1F2937',
      surfaceSecondary: '#374151',
      text: '#F9FAFB',
      textSecondary: '#D1D5DB',
      textMuted: '#9CA3AF',
      border: '#374151',
      borderSecondary: '#4B5563',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#F87171',
      info: '#60A5FA'
    },
    className: 'theme-dark'
  }
};

export const ThemeProvider = ({ children }) => {
  const { userData } = useSelector((state) => state.auth);
  const [currentTheme, setCurrentTheme] = useState(themes.light);
  const [isLoading, setIsLoading] = useState(true);

  // Get user-specific theme key
  const getThemeKey = () => {
    if (!userData?.uid) return 'default-theme';
    return `theme-${userData.uid}`;
  };

  // Get theme preference (default to light)
  const getBrowserTheme = () => {
    if (typeof window !== 'undefined') {
      // Check if user has a saved theme preference
      const savedTheme = localStorage.getItem(getThemeKey());
      if (savedTheme && themes[savedTheme]) {
        return savedTheme;
      }
      
      // Default to light theme (no auto-detection)
      return 'light';
    }
    return 'light';
  };

  // Load saved theme or default to light
  useEffect(() => {
    const loadTheme = () => {
      try {
        const themeKey = getBrowserTheme();
        const selectedTheme = themes[themeKey];
        
        setCurrentTheme(selectedTheme);
        applyTheme(selectedTheme);
        
        // Save the default theme as user preference if no saved theme exists
        if (!localStorage.getItem(getThemeKey())) {
          saveTheme(themeKey);
          console.log(`🎨 Default theme applied: ${themeKey}`);
        }
      } catch (error) {
        console.error('Error loading theme:', error);
        applyTheme(themes.light);
      } finally {
        setIsLoading(false);
      }
    };

    if (userData?.uid) {
      loadTheme();
    } else {
      // For non-authenticated users, apply default light theme
      const themeKey = getBrowserTheme();
      const selectedTheme = themes[themeKey];
      setCurrentTheme(selectedTheme);
      applyTheme(selectedTheme);
      setIsLoading(false);
    }
  }, [userData?.uid]);

  // Note: System theme auto-detection removed - default theme is now light

  // Apply theme to document
  const applyTheme = (theme) => {
    // Remove existing theme classes
    Object.values(themes).forEach(t => {
      document.documentElement.classList.remove(t.className);
    });

    // Add new theme class
    document.documentElement.classList.add(theme.className);

    // Set CSS custom properties
    const root = document.documentElement;
    Object.entries(theme.colors).forEach(([key, value]) => {
      root.style.setProperty(`--color-${key}`, value);
    });
  };

  // Save theme to localStorage
  const saveTheme = (themeKey) => {
    try {
      localStorage.setItem(getThemeKey(), themeKey);
      console.log(`Theme saved: ${themeKey} for user: ${userData?.uid}`);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  // Change theme
  const changeTheme = (themeKey) => {
    if (!themes[themeKey]) {
      console.error(`Invalid theme: ${themeKey}`);
      return;
    }

    const newTheme = themes[themeKey];
    setCurrentTheme(newTheme);
    applyTheme(newTheme);
    saveTheme(themeKey);
  };

  // Reset to default theme
  const resetTheme = () => {
    changeTheme('light');
  };

  // Get theme preview colors
  const getThemePreview = (theme) => {
    return {
      primary: theme.colors.primary,
      secondary: theme.colors.secondary,
      background: theme.colors.background,
      surface: theme.colors.surface,
      text: theme.colors.text
    };
  };

  const value = {
    currentTheme,
    themes,
    changeTheme,
    resetTheme,
    getThemePreview,
    isLoading
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export default ThemeContext;
