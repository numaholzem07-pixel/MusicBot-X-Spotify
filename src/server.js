import express from 'express';
import { config } from './config.js';
import { renderLoginPage } from './pages/login-page.js';
import { renderErrorPage, renderSuccessPage } from './pages/result-page.js';
import { createSpotifyLoginUrl, createState, exchangeCodeForTokens, getSpotifyProfile, parseState } from './spotify.js';
import { normalizeEmail, saveDiscordEmail, saveSpotifyTokens } from './storage.js';

export function startWebServer() {
  const app = express();

  app.use(express.urlencoded({ extended: false }));

  app.get('/', (request, response) => {
    const email = request.query.email?.toString() ?? '';
    const discordUserId = request.query.discordUserId?.toString() ?? '';
    response.type('html').send(renderLoginPage({ email, discordUserId }));
  });

  app.post('/login', (request, response) => {
    const email = normalizeEmail(request.body.email);
    const discordUserId = request.body.discordUserId?.toString().trim() ?? '';
    const password = request.body.password?.toString() ?? '';

    if (!isEmail(email)) {
      response.status(400).type('html').send(renderLoginPage({
        email,
        discordUserId,
        error: 'Bitte gib eine gueltige E-Mail-Adresse ein.',
      }));
      return;
    }

    if (!isDiscordUserId(discordUserId)) {
      response.status(400).type('html').send(renderLoginPage({
        email,
        discordUserId,
        error: 'Bitte gib eine gueltige Discord User ID ein.',
      }));
      return;
    }

    if (password !== config.websiteLoginPassword) {
      response.status(401).type('html').send(renderLoginPage({
        email,
        discordUserId,
        error: 'Das Website-Passwort ist falsch.',
      }));
      return;
    }

    const state = createState(email, discordUserId);
    response.redirect(createSpotifyLoginUrl(state));
  });

  app.get('/callback', async (request, response) => {
    try {
      const code = request.query.code?.toString();
      const state = request.query.state?.toString();
      const spotifyError = request.query.error?.toString();

      if (spotifyError) {
        response.status(400).type('html').send(renderErrorPage(
          'Spotify Login wurde abgebrochen.',
          'Spotify hat den Login nicht bestaetigt. Bitte starte den Login erneut.',
        ));
        return;
      }

      if (!code || !state) {
        response.status(400).type('html').send(renderErrorPage(
          'Ungueltiger Spotify Login.',
          'Bitte starte den Login erneut.',
        ));
        return;
      }

      const { email, discordUserId } = parseState(state);
      const tokens = await exchangeCodeForTokens(code);
      const profile = await getSpotifyProfile(tokens.accessToken);
      const spotifyEmail = normalizeEmail(profile.email ?? email);

      if (spotifyEmail && spotifyEmail !== normalizeEmail(email)) {
        response.status(400).type('html').send(renderErrorPage(
          'Spotify E-Mail stimmt nicht ueberein.',
          'Bitte melde dich mit dem Spotify Account an, dessen E-Mail du im Formular eingetragen hast.',
        ));
        return;
      }

      await saveSpotifyTokens(email, tokens, {
        discordUserId,
        spotifyEmail,
        spotifyUserId: profile.id,
        displayName: profile.display_name,
      });
      await saveDiscordEmail(discordUserId, email);

      response.type('html').send(renderSuccessPage({ email, discordUserId }));
    } catch (error) {
      console.error(error);
      response.status(500).type('html').send(renderErrorPage(
        'Spotify Verbindung fehlgeschlagen.',
        'Bitte versuche es nochmal oder schaue in die Bot-Konsole.',
      ));
    }
  });

  app.get('/health', (_request, response) => {
    response.json({ ok: true });
  });

  app.listen(config.port, () => {
    console.log(`Web server listening on ${config.publicBaseUrl}`);
  });
}

export function createLoginUrl(email = '', discordUserId = '') {
  const url = new URL('/', config.publicBaseUrl);
  if (email) url.searchParams.set('email', normalizeEmail(email));
  if (discordUserId) url.searchParams.set('discordUserId', discordUserId);
  return url.toString();
}

function isEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isDiscordUserId(value) {
  return typeof value === 'string' && /^\d{15,25}$/.test(value);
}
