import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-14 w-14 text-base',
};

export function Avatar({ name, src, size = 'md' }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={`${name} student profile portrait`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-lg border border-[#243452] object-cover bg-[#11192B]`}
      />
    );
  }

  return (
    <div
      aria-label={`${name} initials`}
      className={`${SIZE_CLASSES[size]} shrink-0 rounded-lg border border-[#263656] bg-gradient-to-br from-[#17233B] to-[#1D1B3A] flex items-center justify-center font-display font-semibold text-slate-200 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}
