'use client';

import Link from 'next/link';

interface StremioLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  kidsMode?: boolean;
  href?: string;
}

export default function StremioLogo({
  className = '',
  size = 'md',
  kidsMode = false,
  href = '/browse',
}: StremioLogoProps) {
  const sizeClasses = {
    sm: 'h-9 sm:h-10',
    md: 'h-11 sm:h-12 md:h-14',
    lg: 'h-16 sm:h-20 md:h-24',
  };

  return (
    <Link
      href={href}
      id="navbar-logo"
      className={`inline-flex items-center gap-2 shrink-0 group transition-all cursor-pointer ${className}`}
    >
      <div className="relative flex items-center justify-center overflow-hidden rounded-xl">
        <img
          src="/logo/newlogo.png"
          alt="StremioTV - Stream Beyond"
          className={`${sizeClasses[size]} w-auto object-contain transition-all duration-300 group-hover:scale-105 drop-shadow-[0_2px_14px_rgba(229,9,20,0.5)]`}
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
