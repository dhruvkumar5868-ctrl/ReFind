import { Camera, Glasses, Headphones, KeyRound, Package } from 'lucide-react';
import { useState } from 'react';

interface ItemVisualProps {
  imageUrl?: string;
  svgIllustrationKey?: 'keys' | 'eyewear' | 'tumbler' | 'earbuds';
  itemName: string;
  category: string;
  className?: string;
}

export function ItemVisual({
  imageUrl,
  svgIllustrationKey,
  itemName,
  category,
  className = 'aspect-[4/3]',
}: ItemVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#EDE5D8] ${className}`}>
        <img
          src={imageUrl}
          alt={itemName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Solid Warm Cream fallback for non-photo items or failed loads (no gradients)
  return (
    <div
      className={`relative overflow-hidden bg-[#EDE5D8] flex flex-col items-center justify-center p-6 ${className}`}
    >
      <div className="w-16 h-16 rounded-full border border-[#D6C7B5] bg-[#FFFFFF] flex items-center justify-center text-[#B45309] mb-3">
        {svgIllustrationKey === 'keys' ? (
          <KeyRound className="w-7 h-7 stroke-[1.5]" />
        ) : svgIllustrationKey === 'eyewear' ? (
          <Glasses className="w-7 h-7 stroke-[1.5]" />
        ) : svgIllustrationKey === 'earbuds' ? (
          <Headphones className="w-7 h-7 stroke-[1.5]" />
        ) : category.toLowerCase().includes('camera') ? (
          <Camera className="w-7 h-7 stroke-[1.5]" />
        ) : (
          <Package className="w-7 h-7 stroke-[1.5]" />
        )}
      </div>
      <span className="text-xs font-medium text-[#6B584B] text-center max-w-[200px] truncate">
        {category}
      </span>
    </div>
  );
}
