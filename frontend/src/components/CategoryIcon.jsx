import {
  Utensils,
  Car,
  ShoppingBag,
  Film,
  GraduationCap,
  Receipt,
  HeartPulse,
  Tag,
  TrendingUp,
} from 'lucide-react';

const ICON_MAP = {
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  film: Film,
  'graduation-cap': GraduationCap,
  receipt: Receipt,
  'heart-pulse': HeartPulse,
  'trending-up': TrendingUp,
  tag: Tag,
};

export default function CategoryIcon({ icon, color = '#6366F1', size = 'md' }) {
  const Icon = ICON_MAP[icon] || Tag;
  const dims = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl';
  const iconDims = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';

  return (
    <div
      className={`${dims} flex items-center justify-center shrink-0`}
      style={{ backgroundColor: `${color}15`, color }}
    >
      <Icon className={iconDims} />
    </div>
  );
}
