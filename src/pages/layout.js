export function renderPage({ title, body }) {
  return `<!doctype html>
<html lang="de">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)} | Discord Spotify Sync</title>
    <style>
      :root {
        color-scheme: dark;
        --bg: #111318;
        --panel: #1b2029;
        --panel-border: #303849;
        --text: #f4f7fb;
        --muted: #aab4c2;
        --accent: #1ed760;
        --accent-dark: #149644;
        --danger: #ff6b6b;
      }

      * {
        box-sizing: border-box;
      }

      body {
        min-height: 100vh;
        margin: 0;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background:
          linear-gradient(135deg, rgba(30, 215, 96, 0.18), transparent 34%),
          linear-gradient(315deg, rgba(88, 101, 242, 0.16), transparent 38%),
          var(--bg);
        color: var(--text);
      }

      .shell {
        width: min(960px, calc(100% - 32px));
        min-height: 100vh;
        margin: 0 auto;
        display: grid;
        grid-template-columns: 1fr 420px;
        gap: 40px;
        align-items: center;
        padding: 48px 0;
      }

      .hero,
      .panel {
        min-width: 0;
      }

      .eyebrow {
        margin: 0 0 12px;
        color: var(--accent);
        font-size: 0.82rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0;
      }

      h1 {
        margin: 0 0 16px;
        font-size: clamp(2.2rem, 6vw, 4.6rem);
        line-height: 0.95;
        letter-spacing: 0;
      }

      .panel h1 {
        font-size: 2.1rem;
        line-height: 1.05;
      }

      .lead {
        margin: 0 0 24px;
        color: var(--muted);
        font-size: 1.08rem;
        line-height: 1.55;
      }

      .panel {
        border: 1px solid var(--panel-border);
        border-radius: 8px;
        background: rgba(27, 32, 41, 0.88);
        padding: 28px;
        box-shadow: 0 24px 80px rgba(0, 0, 0, 0.28);
      }

      label {
        display: block;
        margin-bottom: 8px;
        color: var(--muted);
        font-size: 0.95rem;
        font-weight: 700;
      }

      input {
        width: 100%;
        height: 48px;
        border: 1px solid var(--panel-border);
        border-radius: 6px;
        background: #10141b;
        color: var(--text);
        font: inherit;
        padding: 0 14px;
        outline: none;
      }

      input:focus {
        border-color: var(--accent);
        box-shadow: 0 0 0 3px rgba(30, 215, 96, 0.18);
      }

      button,
      .button-link {
        display: inline-flex;
        width: 100%;
        min-height: 48px;
        margin-top: 14px;
        align-items: center;
        justify-content: center;
        border: 0;
        border-radius: 6px;
        background: var(--accent);
        color: #07130b;
        font: inherit;
        font-weight: 850;
        text-decoration: none;
        cursor: pointer;
      }

      button:hover,
      .button-link:hover {
        background: var(--accent-dark);
        color: white;
      }

      .hint {
        margin-top: 18px;
        color: var(--muted);
        font-size: 0.94rem;
        line-height: 1.45;
      }

      .hint strong {
        display: block;
        color: var(--text);
        margin-bottom: 4px;
      }

      .alert {
        margin: 0 0 16px;
        border: 1px solid rgba(255, 107, 107, 0.44);
        border-radius: 6px;
        background: rgba(255, 107, 107, 0.12);
        color: #ffd3d3;
        padding: 12px 14px;
      }

      .success {
        grid-column: 1 / -1;
        max-width: 640px;
        margin: 0 auto;
      }

      @media (max-width: 760px) {
        .shell {
          grid-template-columns: 1fr;
          gap: 24px;
          align-content: center;
        }

        h1 {
          font-size: 2.7rem;
        }

        .panel {
          padding: 22px;
        }
      }
    </style>
  </head>
  <body>
    ${body}
  </body>
</html>`;
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
