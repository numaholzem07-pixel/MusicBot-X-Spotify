import { escapeHtml, renderPage } from './layout.js';

export function renderSuccessPage({ email, discordUserId }) {
  return renderPage({
    title: 'Spotify verbunden',
    body: `
      <main class="shell">
        <section class="panel success">
          <p class="eyebrow">Fertig</p>
          <h1>Spotify ist verbunden</h1>
          <p class="lead">Dein Spotify Account wurde fuer <strong>${escapeHtml(email)}</strong> gespeichert und mit Discord User ID <strong>${escapeHtml(discordUserId)}</strong> verbunden.</p>
          <p>Du kannst dieses Fenster schliessen und in Discord <strong>/spotify join</strong> und danach <strong>/spotify sync</strong> verwenden.</p>
          <a class="button-link" href="/">Weiteren Account verbinden</a>
        </section>
      </main>
    `,
  });
}

export function renderErrorPage(title, message) {
  return renderPage({
    title,
    body: `
      <main class="shell">
        <section class="panel">
          <p class="eyebrow">Fehler</p>
          <h1>${escapeHtml(title)}</h1>
          <p class="lead">${escapeHtml(message)}</p>
          <a class="button-link" href="/">Zurueck zum Login</a>
        </section>
      </main>
    `,
  });
}
