import { useEffect, useState } from 'react';
import { getInitials } from '../lib/matching';

interface WorkerAvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<WorkerAvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export function WorkerAvatar({ name, src, size = 'md' }: WorkerAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeClass = SIZE_CLASSES[size];

  if (!src || failed) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} font-display inline-flex shrink-0 items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#0F172A] font-bold text-white select-none`}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} profile photo`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] object-cover`}
    />
  );
}
