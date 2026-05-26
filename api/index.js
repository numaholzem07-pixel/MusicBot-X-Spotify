import express from 'express';
import { renderLoginPage } from '../src/pages/login-page.js';
import { renderErrorPage } from '../src/pages/result-page.js';
import {
  createSpotifyAuthorizeUrl,
  isDiscordUserId,
  isEmail,
  normalizeEmail,
} from '../src/sites/spotify-oauth.js';

const app = express();

app.use(express.urlencoded({ extended: false }));

app.get('/', (request, response) => {
  response.type('html').send(renderLoginPage({
    email: request.query.email?.toString() ?? '',
    discordUserId: request.query.discordUserId?.toString() ?? '',
  }));
});

app.post('/login', (request, response) => {
  const env = getLoginEnv();
  if (!env.ok) {
    response.status(500).type('html').send(renderMissingEnvPage(env.missing));
    return;
  }

  const email = normalizeEmail(request.body.email);
  const discordUserId = request.body.discordUserId?.toString().trim() ?? '';
  const password = request.body.password?.toString() ?? '';

  if (!isEmail(email)) {
    response.status(400).type('html').send(renderLoginPage({
      email,
      discordUserId,
      error: 'Bitte gib eine gueltige Spotify E-Mail-Adresse ein.',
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

  if (password !== env.values.WEBSITE_LOGIN_PASSWORD) {
    response.status(401).type('html').send(renderLoginPage({
      email,
      discordUserId,
      error: 'Das Website-Passwort ist falsch.',
    }));
    return;
  }

  response.redirect(createSpotifyAuthorizeUrl({
    discordUserId,
    email,
    spotifyClientId: env.values.SPOTIFY_CLIENT_ID,
    spotifyRedirectUri: env.values.SPOTIFY_REDIRECT_URI,
    stateSecret: env.values.STATE_SECRET,
  }));
});

app.get('/callback', (_request, response) => {
  response.status(501).type('html').send(renderErrorPage(
    'Callback gehoert auf den Bot-Server.',
    'Vercel kann die Spotify Tokens nicht dauerhaft fuer den Discord Voice Bot speichern. Setze SPOTIFY_REDIRECT_URI auf die /callback URL deines dauerhaft laufenden Bot-Servers.',
  ));
});

app.get('/health', (_request, response) => {
  response.json({ ok: true, service: 'vercel-login-site' });
});

app.use((_request, response) => {
  response.redirect('/');
});

function getLoginEnv() {
  const keys = [
    'SPOTIFY_CLIENT_ID',
    'SPOTIFY_REDIRECT_URI',
    'STATE_SECRET',
    'WEBSITE_LOGIN_PASSWORD',
  ];
  const missing = keys.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    return { ok: false, missing };
  }

  return {
    ok: true,
    values: Object.fromEntries(keys.map((key) => [key, process.env[key]])),
  };
}

function renderMissingEnvPage(missing) {
  return renderErrorPage(
    'Vercel Environment Variablen fehlen.',
    `Bitte setze diese Variablen in Vercel: ${missing.join(', ')}.`,
  );
}

export default app;
