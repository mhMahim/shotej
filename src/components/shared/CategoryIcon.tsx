import {
  Apple,
  Carrot,
  Flame,
  Leaf,
  Package,
  Salad,
  Sparkles,
  Sprout,
} from "lucide-react";

export function CategoryIcon({
  name,
  className = "h-4 w-4",
}: {
  name?: string | null;
  className?: string;
}) {
  switch (name) {
    case "Flame":
      return <Flame className={className} />;
    case "Leaf":
      return <Leaf className={className} />;
    case "Apple":
      return <Apple className={className} />;
    case "Salad":
      return <Salad className={className} />;
    case "Carrot":
      return <Carrot className={className} />;
    case "Package":
      return <Package className={className} />;
    case "Sparkles":
      return <Sparkles className={className} />;
    case "Sprout":
    default:
      return <Sprout className={className} />;
  }
}
