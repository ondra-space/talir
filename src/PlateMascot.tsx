// Original plate mascot: hand-drawn style line art, stroke 4 on a 96px viewBox.
type Props = { size?: number; title?: string }

export function PlateMascot({ size = 96, title }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {/* plate rim, slightly open like a hand-drawn stroke */}
      <path d="M80 30 A38 38 0 1 1 66 15" />
      {/* inner well */}
      <circle cx="48" cy="48" r="25" />
      {/* face */}
      <path d="M39 44 v2" />
      <path d="M57 44 v2" />
      <path d="M40 55 q8 7 16 0" />
    </svg>
  )
}
