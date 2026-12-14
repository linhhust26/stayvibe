import {
  AirVent,
  Bath,
  Check,
  ConciergeBell,
  Coffee,
  CookingPot,
  Dumbbell,
  Flower2,
  PawPrint,
  PlaneLanding,
  SquareParking,
  Umbrella,
  UtensilsCrossed,
  WavesLadder,
  Wifi,
  Wine,
  type LucideIcon,
} from "lucide-react";

/**
 * Ánh xạ tên icon lưu ở bảng amenities (backend) sang component Lucide.
 * Import tường minh từng icon để giữ bundle nhỏ (tree-shaking).
 */
const AMENITY_ICONS: Record<string, LucideIcon> = {
  AirVent,
  Bath,
  ConciergeBell,
  Coffee,
  CookingPot,
  Dumbbell,
  Flower2,
  PawPrint,
  PlaneLanding,
  SquareParking,
  Umbrella,
  UtensilsCrossed,
  WavesLadder,
  Wifi,
  Wine,
};

interface AmenityIconProps {
  iconName: string;
  className?: string;
}

export function AmenityIcon({ iconName, className }: AmenityIconProps) {
  const IconComponent = AMENITY_ICONS[iconName] ?? Check;
  return <IconComponent className={className} aria-hidden />;
}
