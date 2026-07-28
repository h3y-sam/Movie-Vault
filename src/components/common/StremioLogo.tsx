'use client';

import Link from 'next/link';

interface StremioLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  kidsMode?: boolean;
}

export default function StremioLogo({
  className = '',
  size = 'md',
  kidsMode = false,
}: StremioLogoProps) {
  const sizeClasses = {
    sm: 'h-9 sm:h-10',
    md: 'h-11 sm:h-12 md:h-14',
    lg: 'h-16 sm:h-20 md:h-24',
  };

  return (
    <Link
      href="/"
      id="navbar-logo"
      className={`inline-flex items-center gap-2 shrink-0 group transition-all cursor-pointer ${className}`}
    >
      <div className="flex flex-col items-start justify-center">
        {/* Dark mode logo asset */}
        <img
          src="/logo/newlogo.png"
          alt="StremioTV - Stream Beyond"
          className={`${sizeClasses[size]} w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_2px_14px_rgba(229,9,20,0.5)] hidden dark:block`}
        />
        {/* Light mode logo asset with minimal black drop shadow outline for crisp text contrast */}
        <img
          src="/logo/newlogo.png"
          alt="StremioTV - Stream Beyond"
          className={`${sizeClasses[size]} w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] drop-shadow-[0_0_16px_rgba(0,0,0,0.75)] block dark:hidden`}
        />
      </div>

      {kidsMode && (
        <span className="bg-emerald-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded leading-none shadow-md">
          KIDS
        </span>
      )}
    </Link>
  );
}
