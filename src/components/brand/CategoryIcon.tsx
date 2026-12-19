import {
  AirVent,
  Hammer,
  Home,
  LayoutGrid,
  PaintRoller,
  Sparkles,
  Truck,
  Tv,
  Wrench,
  Zap,
  Droplets,
} from 'lucide-react'

export function CategoryIcon({
  slug,
  className = 'h-4 w-4',
}: {
  slug: string
  className?: string
}) {
  switch (slug) {
    case 'electrical':
      return <Zap className={className} />
    case 'mechanics':
      return <Wrench className={className} />
    case 'plumbing':
      return <Droplets className={className} />
    case 'ac-repair':
      return <AirVent className={className} />
    case 'carpentry':
      return <Hammer className={className} />
    case 'painting':
      return <PaintRoller className={className} />
    case 'cleaning':
      return <Sparkles className={className} />
    case 'appliance-repair':
      return <Tv className={className} />
    case 'home-maintenance':
      return <Home className={className} />
    case 'moving-help':
      return <Truck className={className} />
    default:
      return <LayoutGrid className={className} />
  }
}
