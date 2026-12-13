import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { loadHousehold, type Household } from './lib/household'
import { useRoute } from './lib/router'
import { Login } from './Login'
import { PlateMascot } from './PlateMascot'
import { BottomNav } from './components/BottomNav'
import { RecipesScreen } from './screens/RecipesScreen'
import { EditRecipeScreen, NewRecipeScreen } from './screens/RecipeFormScreens'
import { RecipeDetailScreen } from './screens/RecipeDetailScreen'
import { ComingSoonScreen } from './screens/ComingSoonScreen'
import './App.css'
import './screens/screens.css'

function App() {
  // undefined = still checking the saved session, null = logged out
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <main className="welcome" />
  if (session === null) return <Login />
  return <LoggedIn session={session} />
}

function LoggedIn({ session }: { session: Session }) {
  // undefined = loading
  const [household, setHousehold] = useState<Household | null | undefined>()
  const [error, setError] = useState<string | null>(null)
  const route = useRoute()

  useEffect(() => {
    loadHousehold()
      .then(setHousehold)
      .catch((e: Error) => setError(e.message))
  }, [])

  if (error || household === null) {
    return (
      <main className="welcome">
        <div className="welcome-card">
          <span className="welcome-mascot">
            <PlateMascot size={96} />
          </span>
          <h1>Talíř</h1>
          <p>
            Přihlášen jako <strong>{session.user.email}</strong>
          </p>
          <span className="pill">
            {error ? 'Chyba načítání: ' + error : 'Zatím nejsi v žádné domácnosti'}
          </span>
          <button className="text-button" onClick={() => supabase.auth.signOut()}>
            Odhlásit se
          </button>
        </div>
      </main>
    )
  }
  if (household === undefined) return <main className="welcome" />

  switch (route.name) {
    case 'novy-recept':
      return <NewRecipeScreen household={household} />
    case 'upravit-recept':
      return <EditRecipeScreen key={route.id} id={route.id} />
    case 'recept':
      return (
        <>
          <RecipeDetailScreen key={route.id} id={route.id} />
          <BottomNav active="recepty" />
        </>
      )
    case 'recepty':
      return (
        <>
          <RecipesScreen household={household} email={session.user.email ?? ''} />
          <BottomNav active="recepty" />
        </>
      )
    default:
      return (
        <>
          <ComingSoonScreen route={route.name} />
          <BottomNav active={route.name} />
        </>
      )
  }
}

export default App
