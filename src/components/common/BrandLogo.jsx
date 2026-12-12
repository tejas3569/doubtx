import React from 'react';

export function BrandLogo({ showTagline = false, size = 'md', dark = true }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl bg-gradient-to-br from-[#8A0826] via-[#6D001A] to-[#3B000D] p-[1.5px] shadow-[0_6px_20px_rgba(109,0,26,0.45)]`}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#000000]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
            <path
              d="M5 6.5C5 5.67 5.67 5 6.5 5H11.5C15.09 5 18 7.91 18 11.5C18 15.09 15.09 18 11.5 18H6.5C5.67 18 5 17.33 5 16.5V6.5Z"
              stroke="#E85D75"
              strokeWidth="2"
            />
            <path
              d="M14.5 9.5L19.5 14.5M19.5 9.5L14.5 14.5"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-extrabold tracking-tight ${dark ? 'text-white' : 'text-[#000000]'}`}>
          Doubt<span className={dark ? 'text-[#E85D75]' : 'text-[#6D001A]'}>X</span>
        </span>
        {showTagline && (
          <span
            className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] ${
              dark ? 'text-[#F2B8C6]' : 'text-[#6D001A]'
            }`}
          >
            Ask. Explain. Earn.
          </span>
        )}
      </div>
    </div>
  );
}
