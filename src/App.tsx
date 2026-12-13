import { PlateMascot } from './PlateMascot'
import './App.css'

function App() {
  return (
    <main className="welcome">
      <div className="welcome-card">
        <span className="welcome-mascot">
          <PlateMascot size={112} />
        </span>
        <h1>Talíř</h1>
        <p>Co dnes uvaříme?</p>
        <span className="pill">Aplikace se připravuje</span>
      </div>
    </main>
  )
}

export default App
