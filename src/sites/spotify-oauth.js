import crypto from 'node:crypto';

const authBaseUrl = 'https://accounts.spotify.com';
const apiBaseUrl = 'https://api.spotify.com/v1';
const scopes = ['user-read-currently-playing', 'user-read-playback-state', 'user-read-email'];

export function createSpotifyAuthorizeUrl({
  discordUserId,
  email,
  spotifyClientId,
  spotifyRedirectUri,
  stateSecret,
}) {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: spotifyClientId,
    scope: scopes.join(' '),
    redirect_uri: spotifyRedirectUri,
    state: createSignedState({ discordUserId, email, stateSecret }),
  });

  return `${authBaseUrl}/authorize?${params.toString()}`;
}

export function createSignedState({ discordUserId, email, stateSecret }) {
  const payload = Buffer.from(JSON.stringify({
    discordUserId,
    email: normalizeEmail(email),
    nonce: crypto.randomBytes(16).toString('hex'),
    createdAt: Date.now(),
  }), 'utf8').toString('base64url');

  return `${payload}.${sign(payload, stateSecret)}`;
}

export function parseSignedState(state, stateSecret) {
  const [payload, signature] = String(state).split('.');
  if (!payload || !signature) {
    throw new Error('Spotify State ist ungueltig.');
  }

  const expected = sign(payload, stateSecret);
  if (!timingSafeEqual(signature, expected)) {
    throw new Error('Spotify State Signatur ist ungueltig.');
  }

  const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (!parsed.createdAt || Date.now() - parsed.createdAt > 15 * 60 * 1000) {
    throw new Error('Spotify Login ist abgelaufen. Bitte starte den Login erneut.');
  }

  return parsed;
}

export async function exchangeCodeForTokens({
  code,
  spotifyClientId,
  spotifyClientSecret,
  spotifyRedirectUri,
}) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: spotifyRedirectUri,
  });

  const auth = Buffer.from(`${spotifyClientId}:${spotifyClientSecret}`).toString('base64');
  const response = await fetch(`${authBaseUrl}/api/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (!response.ok) {
    throw new Error(`Spotify token exchange failed: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

export async function getSpotifyProfile(accessToken) {
  const response = await fetch(`${apiBaseUrl}/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Spotify profile failed: ${response.status} ${await response.text()}`);
  }

  return response.json();
}

export function requireEnv(keys) {
  const env = {};

  for (const key of keys) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    env[key] = process.env[key];
  }

  return env;
}

export function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

export function isEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isDiscordUserId(value) {
  return typeof value === 'string' && /^\d{15,25}$/.test(value);
}

function sign(payload, stateSecret) {
  return crypto.createHmac('sha256', stateSecret).update(payload).digest('base64url');
}

function timingSafeEqual(left, right) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}
