import { PlateMascot } from '../PlateMascot'

const TITLES = {
  napady: ['Nápady', 'Tady budeš přetahovat recepty doprava a doleva.'],
  vybrano: ['Vybráno', 'Tady uvidíte, co jste si vybrali a kdo.'],
  tyden: ['Týden', 'Tady bude plán večeří na pondělí až neděli.'],
  nakup: ['Nákup', 'Tady bude nákupní seznam z týdenního plánu.'],
} as const

export function ComingSoonScreen({ route }: { route: keyof typeof TITLES }) {
  const [title, text] = TITLES[route]
  return (
    <main className="screen">
      <header className="screen-header">
        <h1>{title}</h1>
      </header>
      <div className="empty-card">
        <span className="empty-mascot">
          <PlateMascot size={72} />
        </span>
        <p className="empty-title">Připravujeme</p>
        <p className="empty-text">{text}</p>
      </div>
    </main>
  )
}
