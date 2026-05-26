import 'dotenv/config';
import express from 'express';
import { renderErrorPage, renderSuccessPage } from '../pages/result-page.js';
import { saveDiscordEmail, saveSpotifyTokens } from '../storage.js';
import {
  exchangeCodeForTokens,
  getSpotifyProfile,
  normalizeEmail,
  parseSignedState,
  requireEnv,
} from './spotify-oauth.js';

export function createCallbackApp(env = callbackEnv()) {
  const app = express();

  app.get('/', (_request, response) => {
    response.type('html').send(renderErrorPage(
      'Callback Server laeuft',
      'Starte den Login ueber die Login-Website.',
    ));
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

      const { discordUserId, email } = parseSignedState(state, env.STATE_SECRET);
      const tokens = await exchangeCodeForTokens({
        code,
        spotifyClientId: env.SPOTIFY_CLIENT_ID,
        spotifyClientSecret: env.SPOTIFY_CLIENT_SECRET,
        spotifyRedirectUri: env.SPOTIFY_REDIRECT_URI,
      });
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
        'Bitte versuche es nochmal oder schaue in die Server-Konsole.',
      ));
    }
  });

  app.get('/health', (_request, response) => {
    response.json({ ok: true, service: 'callback-site' });
  });

  return app;
}

export function startCallbackSite({
  port = Number(process.env.PORT ?? process.env.CALLBACK_PORT ?? 3000),
  env = callbackEnv(),
} = {}) {
  const app = createCallbackApp(env);

  return app.listen(port, () => {
    console.log(`Callback site listening on port ${port}`);
  });
}

function callbackEnv() {
  return requireEnv([
    'SPOTIFY_CLIENT_ID',
    'SPOTIFY_CLIENT_SECRET',
    'SPOTIFY_REDIRECT_URI',
    'STATE_SECRET',
  ]);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startCallbackSite();
}
