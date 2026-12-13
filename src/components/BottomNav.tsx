import { navigate, type Route } from '../lib/router'
import { ChosenIcon, IdeasIcon, RecipesIcon, ShopIcon, WeekIcon } from './icons'
import './BottomNav.css'

const ITEMS = [
  { route: 'napady', label: 'Nápady', Icon: IdeasIcon },
  { route: 'vybrano', label: 'Vybráno', Icon: ChosenIcon },
  { route: 'tyden', label: 'Týden', Icon: WeekIcon },
  { route: 'nakup', label: 'Nákup', Icon: ShopIcon },
  { route: 'recepty', label: 'Recepty', Icon: RecipesIcon },
] as const

type TabName = (typeof ITEMS)[number]['route']

export function BottomNav({ active }: { active: TabName }) {
  return (
    <nav className="bottom-nav" aria-label="Hlavní navigace">
      {ITEMS.map(({ route, label, Icon }) => {
        const isActive = route === active
        return (
          <button
            key={route}
            className={isActive ? 'nav-item nav-item-active' : 'nav-item'}
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => navigate({ name: route } as Route)}
          >
            <Icon />
            {isActive && <span>{label}</span>}
          </button>
        )
      })}
    </nav>
  )
}
