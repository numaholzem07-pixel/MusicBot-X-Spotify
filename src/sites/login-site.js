import 'dotenv/config';
import express from 'express';
import { renderLoginPage } from '../pages/login-page.js';
import {
  createSpotifyAuthorizeUrl,
  isDiscordUserId,
  isEmail,
  normalizeEmail,
  requireEnv,
} from './spotify-oauth.js';

const env = requireEnv([
  'SPOTIFY_CLIENT_ID',
  'SPOTIFY_REDIRECT_URI',
  'STATE_SECRET',
  'WEBSITE_LOGIN_PASSWORD',
]);

const app = express();
const port = Number(process.env.PORT ?? process.env.LOGIN_PORT ?? 3000);

app.use(express.urlencoded({ extended: false }));

app.get('/', (request, response) => {
  response.type('html').send(renderLoginPage({
    email: request.query.email?.toString() ?? '',
    discordUserId: request.query.discordUserId?.toString() ?? '',
  }));
});

app.post('/login', (request, response) => {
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

  if (password !== env.WEBSITE_LOGIN_PASSWORD) {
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
    spotifyClientId: env.SPOTIFY_CLIENT_ID,
    spotifyRedirectUri: env.SPOTIFY_REDIRECT_URI,
    stateSecret: env.STATE_SECRET,
  }));
});

app.get('/health', (_request, response) => {
  response.json({ ok: true, service: 'login-site' });
});

app.listen(port, () => {
  console.log(`Login site listening on port ${port}`);
});
