import crypto from 'node:crypto';
import { config } from './config.js';
import { getSpotifyTokens, saveSpotifyTokens, normalizeEmail } from './storage.js';

const authBaseUrl = 'https://accounts.spotify.com';
const apiBaseUrl = 'https://api.spotify.com/v1';
const scopes = ['user-read-currently-playing', 'user-read-playback-state', 'user-read-email'];

export function createSpotifyLoginUrl(state) {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.spotifyClientId,
    scope: scopes.join(' '),
    redirect_uri: config.spotifyRedirectUri,
    state,
  });

  return `${authBaseUrl}/authorize?${params.toString()}`;
}

export function createState(email, discordUserId = '') {
  const payload = Buffer.from(JSON.stringify({
    email: normalizeEmail(email),
    discordUserId,
    nonce: crypto.randomBytes(16).toString('hex'),
    createdAt: Date.now(),
  }), 'utf8').toString('base64url');

  return `${payload}.${signState(payload)}`;
}

export function parseState(state) {
  const [payload, signature] = String(state).split('.');
  if (!payload || !signature || !isValidSignature(payload, signature)) {
    throw new Error('Spotify State ist ungueltig.');
  }

  const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (!parsed.createdAt || Date.now() - parsed.createdAt > 15 * 60 * 1000) {
    throw new Error('Spotify Login ist abgelaufen. Bitte starte den Login erneut.');
  }

  return parsed;
}

export async function exchangeCodeForTokens(code) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: config.spotifyRedirectUri,
  });

  const response = await fetch(`${authBaseUrl}/api/token`, {
    method: 'POST',
    headers: tokenHeaders(),
    body,
  });

  if (!response.ok) {
    throw new Error(`Spotify token exchange failed: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  return normalizeTokenResponse(data);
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

export async function getValidSpotifyTokens(email) {
  const tokens = await getSpotifyTokens(email);
  if (!tokens) return null;

  if (Date.now() < tokens.expiresAt - 60_000) {
    return tokens;
  }

  const refreshed = await refreshSpotifyTokens(tokens.refreshToken);
  await saveSpotifyTokens(email, refreshed);
  return refreshed;
}

export async function getCurrentlyPlaying(email) {
  const tokens = await getValidSpotifyTokens(email);
  if (!tokens) return null;

  const response = await fetch(`${apiBaseUrl}/me/player/currently-playing`, {
    headers: {
      Authorization: `Bearer ${tokens.accessToken}`,
    },
  });

  if (response.status === 204) return { isPlaying: false };

  if (!response.ok) {
    throw new Error(`Spotify currently-playing failed: ${response.status} ${await response.text()}`);
  }

  return response.json();
}

async function refreshSpotifyTokens(refreshToken) {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const response = await fetch(`${authBaseUrl}/api/token`, {
    method: 'POST',
    headers: tokenHeaders(),
    body,
  });

  if (!response.ok) {
    throw new Error(`Spotify token refresh failed: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  return normalizeTokenResponse({ ...data, refresh_token: data.refresh_token ?? refreshToken });
}

function normalizeTokenResponse(data) {
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

function tokenHeaders() {
  const auth = Buffer.from(`${config.spotifyClientId}:${config.spotifyClientSecret}`).toString('base64');

  return {
    Authorization: `Basic ${auth}`,
    'Content-Type': 'application/x-www-form-urlencoded',
  };
}

function signState(payload) {
  return crypto.createHmac('sha256', config.stateSecret).update(payload).digest('base64url');
}

function isValidSignature(payload, signature) {
  const expected = signState(payload);
  const expectedBuffer = Buffer.from(expected);
  const signatureBuffer = Buffer.from(signature);

  if (expectedBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}
