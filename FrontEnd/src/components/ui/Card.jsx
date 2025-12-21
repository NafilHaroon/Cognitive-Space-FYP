import React from 'react';

const Card = ({ 
  children, 
  variant = 'default', 
  padding = 'md',
  className = '',
  onClick,
  hover = false,
  ...props 
}) => {
  const getVariantClasses = () => {
    switch (variant) {
      case 'elevated':
        return 'shadow-xl border-none';
      case 'outlined':
        return 'shadow-none border border-gray-200';
      case 'ghost':
        return 'shadow-none border-none bg-transparent';
      default:
        return 'shadow-sm border border-gray-100';
    }
  };

  const getPaddingClasses = () => {
    switch (padding) {
      case 'sm':
        return 'p-4';
      case 'md':
        return 'p-6';
      case 'lg':
        return 'p-8';
      case 'xl':
        return 'p-10';
      case 'none':
        return 'p-0';
      default:
        return 'p-6';
    }
  };

  const baseClasses = 'bg-white rounded-xl transition-all duration-200';
  const cursorClass = onClick ? 'cursor-pointer' : 'cursor-default';
  const hoverClass = (hover || onClick) ? 'hover:-translate-y-1 hover:shadow-lg' : '';

  return (
    <div
      className={`${baseClasses} ${getVariantClasses()} ${getPaddingClasses()} ${cursorClass} ${hoverClass} ${className}`}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
