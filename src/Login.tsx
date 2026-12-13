import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { PlateMascot } from './PlateMascot'
import './Login.css'

const RESEND_SECONDS = 60

// Supabase error messages -> Czech text for the user.
function czechError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('signups not allowed') || m.includes('user not found'))
    return 'Tenhle e-mail nemá do Talíře přístup.'
  if (m.includes('expired') || m.includes('invalid'))
    return 'Kód nesedí nebo už vypršel. Zkus ho opsat znovu, nebo si pošli nový.'
  if (m.includes('rate limit') || m.includes('security purposes'))
    return 'Moc pokusů za sebou. Chvíli počkej a zkus to znovu.'
  if (m.includes('504') || m.includes('sending') || m.includes('smtp'))
    return 'E-mail s kódem se nepodařilo odeslat. Zkus to za chvíli znovu.'
  if (m.includes('fetch') || m.includes('network'))
    return 'Nejde se připojit. Zkontroluj internet.'
  return 'Něco se nepovedlo: ' + message
}

export function Login() {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function sendCode() {
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      // Only existing accounts may log in; nobody can register from the app.
      options: { shouldCreateUser: false },
    })
    setBusy(false)
    if (error) {
      setError(czechError(error.message))
      return
    }
    setStep('code')
    setCode('')
    setCooldown(RESEND_SECONDS)
  }

  async function onSubmitEmail(e: FormEvent) {
    e.preventDefault()
    await sendCode()
  }

  async function onSubmitCode(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: 'email',
    })
    setBusy(false)
    // On success onAuthStateChange in App switches the screen.
    if (error) setError(czechError(error.message))
  }

  return (
    <main className="login">
      <div className="login-inner">
        <span className="login-mascot">
          <PlateMascot size={104} />
        </span>
        <h1>Talíř</h1>

        {step === 'email' ? (
          <form onSubmit={onSubmitEmail} className="login-form">
            <p className="login-lead">Přihlas se e-mailem. Pošleme ti kód.</p>
            <label className="login-label" htmlFor="email">
              E-mail
            </label>
            <input
              id="email"
              className="login-input"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jmeno@example.cz"
            />
            <button className="login-button" type="submit" disabled={busy}>
              {busy ? 'Posílám…' : 'Poslat kód'}
            </button>
          </form>
        ) : (
          <form onSubmit={onSubmitCode} className="login-form">
            <p className="login-lead">
              Kód jsme poslali na <strong>{email.trim()}</strong>.
            </p>
            <label className="login-label" htmlFor="code">
              Kód z e-mailu
            </label>
            <input
              id="code"
              className="login-input login-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,10}"
              maxLength={10}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
            />
            <button className="login-button" type="submit" disabled={busy}>
              {busy ? 'Ověřuji…' : 'Přihlásit'}
            </button>
            <div className="login-links">
              <button
                type="button"
                className="login-link"
                disabled={busy || cooldown > 0}
                onClick={sendCode}
              >
                {cooldown > 0 ? `Nový kód za ${cooldown} s` : 'Poslat nový kód'}
              </button>
              <button
                type="button"
                className="login-link"
                onClick={() => {
                  setStep('email')
                  setError(null)
                }}
              >
                Jiný e-mail
              </button>
            </div>
          </form>
        )}

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </main>
  )
}
