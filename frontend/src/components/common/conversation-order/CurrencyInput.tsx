"use client"

import { useState, useEffect } from "react";

interface CurrencyInputProps {
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  min?: number;
  disabled?: boolean;
  className?: string;
}

/**
 * Simple Currency Input với format VND
 * Không debounce để tránh delay khi nhập
 */
export default function CurrencyInput({ 
  value, 
  onChange, 
  placeholder, 
  min = 0,
  disabled = false,
  className = "input-normal"
}: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  // Format number sang VND format
  const formatVND = (num: number): string => {
    if (num === 0) return "";
    return new Intl.NumberFormat("vi-VN").format(num);
  };

  // Parse VND format về number
  const parseVND = (str: string): number => {
    if (!str) return 0;
    const cleaned = str.replace(/[^\d]/g, "");
    return parseInt(cleaned) || 0;
  };

  // Update display value khi value prop thay đổi (từ bên ngoài)
  useEffect(() => {
    if (!isFocused) {
      setDisplayValue(formatVND(value));
    }
  }, [value, isFocused]);

  const handleFocus = () => {
    setIsFocused(true);
    // Khi focus, hiện raw number để dễ edit
    setDisplayValue(value === 0 ? "" : value.toString());
  };

  const handleBlur = () => {
    setIsFocused(false);
    // Khi blur, format lại
    const numValue = parseVND(displayValue);
    onChange(numValue);
    setDisplayValue(formatVND(numValue));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    
    // Chỉ cho phép số
    const cleaned = inputValue.replace(/[^\d]/g, "");
    const numValue = parseInt(cleaned) || 0;
    
    if (numValue >= min) {
      setDisplayValue(cleaned);
      onChange(numValue); // Update ngay không delay
    }
  };

  return (
    <input
      type="text"
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      disabled={disabled}
      className={className}
    />
  );
}

