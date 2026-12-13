// Line icons (24px grid, stroke 2) and cuisine illustrations (96px grid, stroke ~4.4),
// drawn in currentColor. Cuisine drawings follow the Talíř design mockups.

type IconProps = { size?: number }

function Icon({ size = 22, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const IdeasIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="6" width="11" height="14" rx="2.5" />
    <path d="M8 3.5 H17.5 A3 3 0 0 1 20.5 6.5 V15.5" />
  </Icon>
)
export const ChosenIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 20 C5 15 3.5 11 3.5 8.5 A4.2 4.2 0 0 1 12 7 A4.2 4.2 0 0 1 20.5 8.5 C20.5 11 19 15 12 20 Z" />
  </Icon>
)
export const WeekIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="5.5" width="17" height="15" rx="3" />
    <path d="M3.5 10 H20.5 M8 3.5 V7 M16 3.5 V7" />
  </Icon>
)
export const ShopIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 8 H19 L18 20 H6 Z" />
    <path d="M9 8 V6.5 A3 3 0 0 1 15 6.5 V8" />
  </Icon>
)
export const RecipesIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 4.5 H17 A2 2 0 0 1 19 6.5 V19.5 H7 A2 2 0 0 1 5 17.5 Z" />
    <path d="M5 17.5 A2 2 0 0 1 7 15.5 H19" />
  </Icon>
)
export const SearchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16 L20.5 20.5" />
  </Icon>
)
export const PlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5 V19 M5 12 H19" />
  </Icon>
)
export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6 L18 18 M18 6 L6 18" />
  </Icon>
)
export const BackIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M15 5 L8 12 L15 19" />
  </Icon>
)
export const MinusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12 H19" />
  </Icon>
)
export const ExternalIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14 4.5 H19.5 V10 M19.5 4.5 L11 13" />
    <path d="M17 14 V18.5 A1.5 1.5 0 0 1 15.5 20 H6 A1.5 1.5 0 0 1 4.5 18.5 V9 A1.5 1.5 0 0 1 6 7.5 H10" />
  </Icon>
)
export const MicIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11 A6.5 6.5 0 0 0 18.5 11 M12 17.5 V21" />
  </Icon>
)

// ---------------------------------------------------------------------------
// Cuisine illustrations
// ---------------------------------------------------------------------------

function Illustration({ size = 40, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      strokeWidth={4.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const SteamBowl = (p: IconProps) => (
  <Illustration {...p}>
    <path d="M10 50 C30 53 66 52 86 49 C85 70 70 83 48 83 C26 83 11 71 10 50 Z" />
    <path d="M33 39 C27 33 39 28 33 19 M49 39 C43 32 56 27 49 17 M65 39 C60 33 70 29 65 22" />
  </Illustration>
)
const PastaBowl = (p: IconProps) => (
  <Illustration {...p}>
    <path d="M10 52 C30 55 66 54 86 51 C85 72 70 84 48 84 C26 84 11 73 10 52 Z" />
    <path d="M22 50 C25 36 34 35 38 47 C41 33 52 33 56 46 C59 36 68 37 72 48" />
    <path d="M78 40 V10 M72 10 V26 C72 32 84 32 84 26 V10" />
  </Illustration>
)
const PizzaSlice = (p: IconProps) => (
  <Illustration {...p}>
    <path d="M48 88 C42 68 24 42 10 24 C30 12 66 12 86 24 C72 42 54 68 48 88 Z" />
    <path d="M13 28 C32 19 64 19 83 28" />
    <circle cx="38" cy="36" r="5" />
    <circle cx="58" cy="38" r="5" />
    <circle cx="48" cy="58" r="4.5" />
  </Illustration>
)
const BurritoBowl = (p: IconProps) => (
  <Illustration {...p}>
    <path d="M10 54 C30 57 66 57 86 54 C85 74 70 86 48 86 C26 86 11 74 10 54 Z" />
    <path d="M18 52 C19 38 30 35 34 46 C37 33 50 30 55 44 C58 36 70 36 74 50" />
  </Illustration>
)
const SproutBowl = (p: IconProps) => (
  <Illustration {...p}>
    <path d="M10 54 C30 57 66 57 86 54 C85 74 70 86 48 86 C26 86 11 74 10 54 Z" />
    <path d="M48 52 C48 42 48 34 49 26" />
    <path d="M49 34 C40 34 32 28 30 18 C41 18 48 24 49 34 Z" />
    <path d="M49 30 C56 28 62 22 64 13 C55 13 50 19 49 30 Z" />
  </Illustration>
)

export function CuisineIllustration({ cuisine, size }: { cuisine: string | null; size?: number }) {
  switch (cuisine) {
    case 'indická':
    case 'asijská':
      return <SteamBowl size={size} />
    case 'italská':
      return <PastaBowl size={size} />
    case 'pizza':
      return <PizzaSlice size={size} />
    case 'mexická':
      return <BurritoBowl size={size} />
    default:
      return <SproutBowl size={size} />
  }
}
