import React, { forwardRef } from 'react';

const Input = forwardRef(({ 
  label, 
  error, 
  variant = 'default',
  className = '',
  id,
  ...props 
}, ref) => {
  const generatedId = id || Math.random().toString(36).substr(2, 9);
  
  const baseInputStyles = "w-full transition-colors duration-200 focus:outline-none placeholder:text-gray-400";
  
  const variants = {
    default: "bg-white border border-gray-300 rounded-lg px-4 py-2 focus:border-hospital-green focus:ring-1 focus:ring-hospital-green disabled:bg-gray-100 disabled:text-gray-500",
    underline: "bg-transparent border-b border-gray-400 px-1 pb-1 focus:border-hospital-green font-medium text-hospital-dark rounded-none",
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={generatedId} className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={generatedId}
          className={`${baseInputStyles} ${variants[variant]} ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
          {...props}
        />
      </div>
      {error && (
        <p className="mt-1 text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
