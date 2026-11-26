import React from 'react';

/**
 * Dynamic white-label logo placeholder.
 * Strictly uses object-fit: contain to preserve original logo colors,
 * transparency, and aspect ratio without stretching, cropping, or distortion.
 */
export default function LogoSlot({
  logo,
  fallbackText = 'uffizio',
  surface = 'light', // 'light' | 'dark' | 'circle-dark'
  className = '',
  imgClassName = '',
  alt = 'Company Logo',
}) {
  const hasLogo = Boolean(logo?.dataUrl);

  if (surface === 'circle-dark') {
    return (
      <div
        className={`flex items-center justify-center rounded-full overflow-hidden shrink-0 ${
          hasLogo ? 'bg-white border border-white/25 p-1.5' : 'bg-[#02040a] border border-white/15'
        } ${className}`}
        title={hasLogo ? alt : 'Default Brand Logo'}
      >
        {hasLogo ? (
          <img
            src={logo.dataUrl}
            alt={alt}
            className={`w-full h-full object-contain select-none ${imgClassName}`}
            draggable={false}
          />
        ) : (
          <span className="text-[11px] font-bold tracking-tight text-white select-none">
            {fallbackText}
            <span className="text-[#4d77e4]">▸</span>
          </span>
        )}
      </div>
    );
  }

  if (surface === 'dark') {
    return (
      <div
        className={`flex items-center justify-center overflow-hidden shrink-0 ${
          hasLogo ? 'bg-white/95 rounded-[3px] px-2 py-1 shadow-sm' : ''
        } ${className}`}
        title={hasLogo ? alt : 'Default Brand Logo'}
      >
        {hasLogo ? (
          <img
            src={logo.dataUrl}
            alt={alt}
            className={`w-full h-full object-contain select-none ${imgClassName}`}
            draggable={false}
          />
        ) : (
          <span className="text-[13px] font-bold tracking-tight text-white select-none whitespace-nowrap">
            {fallbackText}
            <span className="text-[#4d77e4]">▸</span>
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-start overflow-hidden shrink-0 ${className}`}
      title={hasLogo ? alt : 'Default Brand Logo'}
    >
      {hasLogo ? (
        <img
          src={logo.dataUrl}
          alt={alt}
          className={`w-full h-full object-contain object-left select-none ${imgClassName}`}
          draggable={false}
        />
      ) : (
        <span className="text-[15px] font-bold tracking-tight text-[#07163d] select-none whitespace-nowrap">
          {fallbackText}
          <span className="text-[#1542b7]">▸</span>
        </span>
      )}
    </div>
  );
}
