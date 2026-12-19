import { useId } from 'react'

export interface BittenRotiMarkProps {
  className?: string
  variant?: 'color' | 'mono-dark' | 'mono-light'
  decorative?: boolean
  label?: string
}

/**
 * Custom Pakistani bitten-roti emblem.
 * Imperfect hand-rolled circular silhouette with an upper-right scalloped bite
 * cutout and subtle tawa-toasted wheat spots.
 */
export function BittenRotiMark({
  className = 'w-8 h-8',
  variant = 'color',
  decorative = false,
  label = 'Rozi Roti emblem',
}: BittenRotiMarkProps) {
  const gradId = useId()

  const fill =
    variant === 'color'
      ? `url(#${gradId})`
      : variant === 'mono-dark'
        ? '#111111'
        : '#F7F7F2'

  const spotColor =
    variant === 'color'
      ? '#7A4516'
      : variant === 'mono-dark'
        ? '#F7F7F2'
        : '#111111'

  const strokeColor =
    variant === 'color'
      ? '#8A541D'
      : variant === 'mono-dark'
        ? '#111111'
        : '#F7F7F2'

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
    >
      {variant === 'color' && (
        <defs>
          <radialGradient id={gradId} cx="40%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#F1CE8E" />
            <stop offset="55%" stopColor="#DBA154" />
            <stop offset="100%" stopColor="#B8792E" />
          </radialGradient>
        </defs>
      )}
      <path
        d="M49.5 6C36 5.8 22.8 11.2 14.5 21.5C6.2 31.8 4.2 46.8 6.8 60.2C9.5 73.9 18.4 85.8 31.5 91.2C44.9 96.7 61.3 95.3 73.4 87.3C84.8 79.8 92.4 67.2 93.8 53.6C94.4 48.2 93.2 43.2 88.2 42.3C84.1 41.6 80.5 39.4 79.5 35.4C78.6 31.7 75.2 29.8 71.2 29.5C66.9 29.1 63.9 26.2 63.5 21.8C63.1 17.5 60.5 14.4 58.6 10.6C56.9 7.2 53.6 6.1 49.5 6Z"
        fill={fill}
        stroke={strokeColor}
        strokeWidth={variant === 'color' ? '2.2' : '0'}
      />
      <ellipse
        cx="31"
        cy="34"
        rx="6"
        ry="4.1"
        transform="rotate(-18 31 34)"
        fill={spotColor}
        opacity={variant === 'color' ? 0.44 : 0.22}
      />
      <ellipse
        cx="52"
        cy="57"
        rx="7.2"
        ry="4.8"
        transform="rotate(24 52 57)"
        fill={spotColor}
        opacity={variant === 'color' ? 0.4 : 0.2}
      />
      <ellipse
        cx="27"
        cy="65"
        rx="4.6"
        ry="3.2"
        transform="rotate(14 27 65)"
        fill={spotColor}
        opacity={variant === 'color' ? 0.48 : 0.24}
      />
      <circle
        cx="44"
        cy="23"
        r="3.2"
        fill={spotColor}
        opacity={variant === 'color' ? 0.36 : 0.18}
      />
      <circle
        cx="71"
        cy="68"
        r="4.2"
        fill={spotColor}
        opacity={variant === 'color' ? 0.42 : 0.2}
      />
      <circle
        cx="43"
        cy="76"
        r="2.7"
        fill={spotColor}
        opacity={variant === 'color' ? 0.38 : 0.18}
      />
      <circle
        cx="61"
        cy="43"
        r="2.5"
        fill={spotColor}
        opacity={variant === 'color' ? 0.32 : 0.16}
      />
    </svg>
  )
}
