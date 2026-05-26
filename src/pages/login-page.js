import { escapeHtml, renderPage } from './layout.js';

export function renderLoginPage({ email = '', discordUserId = '', error = '' } = {}) {
  return renderPage({
    title: 'Spotify verbinden',
    body: `
      <main class="shell">
        <section class="hero">
          <p class="eyebrow">Discord Spotify Sync</p>
          <h1>Verbinde Spotify mit dem Bot</h1>
          <p class="lead">Gib deine Discord User ID, die Spotify-E-Mail und das Website-Passwort ein. Danach meldest du dich offiziell bei Spotify an.</p>
        </section>

        <section class="panel" aria-label="Spotify Login">
          ${error ? `<p class="alert">${escapeHtml(error)}</p>` : ''}
          <form method="post" action="/login">
            <label for="discordUserId">Discord User ID</label>
            <input
              id="discordUserId"
              name="discordUserId"
              inputmode="numeric"
              pattern="[0-9]{15,25}"
              placeholder="123456789012345678"
              value="${escapeHtml(discordUserId)}"
              required
            />

            <label for="email">Spotify E-Mail</label>
            <input
              id="email"
              name="email"
              type="email"
              autocomplete="email"
              placeholder="name@example.com"
              value="${escapeHtml(email)}"
              required
            />

            <label for="password">Website-Passwort</label>
            <input
              id="password"
              name="password"
              type="password"
              autocomplete="current-password"
              placeholder="Zugangspasswort"
              required
            />

            <button type="submit">Weiter zum offiziellen Spotify Login</button>
          </form>
          <div class="hint">
            Das Passwort ist nur der Zugangscode fuer diese Website. Gib hier niemals dein Discord- oder Spotify-Passwort ein.
          </div>
        </section>
      </main>
    `,
  });
}
