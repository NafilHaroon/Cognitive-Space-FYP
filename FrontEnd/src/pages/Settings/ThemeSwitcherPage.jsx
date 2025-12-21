import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  ArrowLeftIcon,
  CheckIcon,
  SunIcon,
  MoonIcon,
  SwatchIcon,
  EyeIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { useTheme } from '../../contexts/ThemeContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import toast from 'react-hot-toast';

const ThemeSwitcherPage = () => {
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.auth);
  const { currentTheme, themes, changeTheme, getThemePreview } = useTheme();
  const [selectedTheme, setSelectedTheme] = useState(currentTheme.name.toLowerCase());

  const handleThemeSelect = (themeKey) => {
    setSelectedTheme(themeKey);
  };

  const handleSaveTheme = () => {
    changeTheme(selectedTheme);
    toast.success(`Theme changed to ${themes[selectedTheme].name}!`, {
      duration: 3000,
      icon: '🎨'
    });
  };

  const handleReset = () => {
    setSelectedTheme('light');
    changeTheme('light');
    toast.success('Theme reset to default!', {
      duration: 3000,
      icon: '🔄'
    });
  };

  const getThemeIcon = (themeKey) => {
    const iconMap = {
      light: SunIcon,
      dark: MoonIcon
    };
    return iconMap[themeKey] || SunIcon;
  };

  const ThemeCard = ({ themeKey, theme }) => {
    const Icon = getThemeIcon(themeKey);
    const preview = getThemePreview(theme);
    const isSelected = selectedTheme === themeKey;
    const isCurrent = currentTheme.name === theme.name;

    return (
      <div
        className={`relative p-6 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
          isSelected
            ? 'border-blue-500 shadow-lg scale-105'
            : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
        }`}
        onClick={() => handleThemeSelect(themeKey)}
      >
        {/* Selection indicator */}
        {isSelected && (
          <div className="absolute top-3 right-3 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
            <CheckIcon className="w-4 h-4 text-white" />
          </div>
        )}

        {/* Current theme indicator */}
        {isCurrent && !isSelected && (
          <div className="absolute top-3 right-3 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
            <CheckIcon className="w-4 h-4 text-white" />
          </div>
        )}

        {/* Theme preview */}
        <div className="mb-4">
          <div 
            className="w-full h-20 rounded-lg mb-3 relative overflow-hidden"
            style={{ backgroundColor: preview.background }}
          >
            {/* Header bar */}
            <div 
              className="h-6 w-full"
              style={{ backgroundColor: preview.primary }}
            />
            
            {/* Content area */}
            <div className="p-3 flex items-center space-x-2">
              <div 
                className="w-8 h-8 rounded-full"
                style={{ backgroundColor: preview.secondary }}
              />
              <div className="flex-1">
                <div 
                  className="h-2 w-3/4 rounded mb-1"
                  style={{ backgroundColor: preview.text }}
                />
                <div 
                  className="h-1 w-1/2 rounded"
                  style={{ backgroundColor: preview.textSecondary }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Theme info */}
        <div className="text-center">
          <div className="flex items-center justify-center mb-2">
            <Icon className="w-5 h-5 mr-2 text-gray-600" />
            <h3 className="font-semibold text-gray-900">{theme.name}</h3>
          </div>
          <p className="text-sm text-gray-600 mb-3">{theme.description}</p>
          
          {/* Color palette preview */}
          <div className="flex justify-center space-x-1 mb-3">
            {[
              preview.primary,
              preview.secondary,
              preview.success,
              preview.warning,
              preview.error
            ].map((color, index) => (
              <div
                key={index}
                className="w-4 h-4 rounded-full border border-gray-300"
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>

          {/* Status */}
          {isCurrent && (
            <div className="text-xs text-green-600 font-medium">
              Currently Active
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="flex items-center space-x-2"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              <span>Back</span>
            </Button>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <SwatchIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Theme Settings</h1>
                <p className="text-gray-600">
                  Customize your interface appearance. Changes are saved automatically.
                </p>
              </div>
            </div>
            
            {/* Current theme info */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <EyeIcon className="w-5 h-5 text-gray-600" />
                  <div>
                    <span className="text-sm font-medium text-gray-700">Current Theme:</span>
                    <span className="ml-2 text-sm font-semibold text-gray-900">
                      {currentTheme.name}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-gray-500">
                  {localStorage.getItem(`theme-${userData?.uid || 'default'}`) ? 
                    `Theme saved for ${userData?.role || 'user'} account` :
                    'Auto-detected from system preference'
                  }
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Theme Selection */}
        <Card className="p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Choose Your Theme</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {Object.entries(themes).map(([key, theme]) => (
              <ThemeCard key={key} themeKey={key} theme={theme} />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-200">
            <Button
              onClick={handleSaveTheme}
              disabled={selectedTheme === currentTheme.name.toLowerCase()}
              className="flex-1 sm:flex-none sm:min-w-[140px]"
            >
              {selectedTheme === currentTheme.name.toLowerCase() ? (
                'Current Theme'
              ) : (
                `Apply ${themes[selectedTheme]?.name}`
              )}
            </Button>
            
            <Button
              variant="outline"
              onClick={handleReset}
              className="flex-1 sm:flex-none sm:min-w-[140px]"
            >
              Reset to Default
            </Button>
          </div>
        </Card>

        {/* Theme Information */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">About Themes</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Theme Features</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Auto-detects system preference</li>
                <li>• Persistent across sessions</li>
                <li>• User-specific theme storage</li>
                <li>• Instant theme switching</li>
                <li>• Follows system theme changes</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Color Accessibility</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• High contrast ratios</li>
                <li>• Colorblind-friendly palettes</li>
                <li>• Consistent visual hierarchy</li>
                <li>• Optimized for readability</li>
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ThemeSwitcherPage;
