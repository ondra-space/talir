import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { Login } from './Login'
import { PlateMascot } from './PlateMascot'
import './App.css'

type Household = { id: string; name: string }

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
  return <Home session={session} />
}

function Home({ session }: { session: Session }) {
  // undefined = loading
  const [households, setHouseholds] = useState<Household[] | undefined>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('households')
      .select('id, name')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setHouseholds(data)
      })
  }, [])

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

        {error && <p className="home-error">Chyba načítání: {error}</p>}
        {households === undefined && !error && <span className="pill">Načítám…</span>}
        {households?.length === 0 && (
          <span className="pill">Zatím nejsi v žádné domácnosti</span>
        )}
        {households?.map((h) => (
          <span className="pill" key={h.id}>
            Domácnost: {h.name}
          </span>
        ))}

        <button className="text-button" onClick={() => supabase.auth.signOut()}>
          Odhlásit se
        </button>
      </div>
    </main>
  )
}

export default App
