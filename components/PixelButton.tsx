"use client";

import { ButtonHTMLAttributes, ReactNode } from "react";
import { clsx } from "clsx";

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
}

const press =
  "hover:translate-x-[2px] hover:translate-y-[2px] active:shadow-none active:translate-x-[4px] active:translate-y-[4px]";

// Colours come from the theme variables in app/globals.css.
const variantStyles = {
  primary: `bg-primary text-primary-ink border-primary-line shadow-[4px_4px_0_var(--gr-primary-shadow)] hover:shadow-[2px_2px_0_var(--gr-primary-shadow)] ${press}`,
  secondary: `bg-secondary text-secondary-ink border-secondary-line shadow-[4px_4px_0_var(--gr-secondary-shadow)] hover:shadow-[2px_2px_0_var(--gr-secondary-shadow)] ${press}`,
  danger: `bg-danger text-ink border-[#CC1144] shadow-[4px_4px_0_#7B0022] hover:shadow-[2px_2px_0_#7B0022] ${press}`,
  ghost: `bg-transparent text-accent-2 border-accent-2 shadow-[4px_4px_0_var(--gr-outline-shadow)] hover:shadow-[2px_2px_0_var(--gr-outline-shadow)] ${press}`,
};

const sizeStyles = {
  sm: "px-4 py-3 text-[10px] border-2",
  md: "px-5 py-3 text-[11px] border-[3px]",
  lg: "px-8 py-4 text-[13px] border-4",
};

export default function PixelButton({
  children,
  variant = "primary",
  size = "md",
  className,
  disabled,
  ...props
}: PixelButtonProps) {
  return (
    <button
      className={clsx(
        "font-display uppercase tracking-wider leading-normal cursor-pointer",
        "transition-all duration-75 select-none",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
