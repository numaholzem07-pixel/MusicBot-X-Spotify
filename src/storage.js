import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dataDir = path.resolve(process.env.DATA_DIR ?? 'data');
const usersFile = path.join(dataDir, 'users.json');
const discordLinksFile = path.join(dataDir, 'discord-email-links.json');

async function ensureJsonFile(filePath) {
  await mkdir(dataDir, { recursive: true });

  try {
    await readFile(filePath, 'utf8');
  } catch {
    await writeFile(filePath, '{}\n', 'utf8');
  }
}

async function readJson(filePath) {
  await ensureJsonFile(filePath);
  const raw = await readFile(filePath, 'utf8');
  return JSON.parse(raw || '{}');
}

async function writeJson(filePath, data) {
  await ensureJsonFile(filePath);
  await writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

export function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

export async function getSpotifyTokens(email) {
  const users = await readJson(usersFile);
  return users[normalizeEmail(email)] ?? null;
}

export async function saveSpotifyTokens(email, tokens, metadata = {}) {
  const users = await readJson(usersFile);
  users[normalizeEmail(email)] = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: tokens.expiresAt,
    spotifyEmail: normalizeEmail(metadata.spotifyEmail ?? email),
    discordUserId: metadata.discordUserId ?? null,
    spotifyUserId: metadata.spotifyUserId ?? null,
    displayName: metadata.displayName ?? null,
    linkedAt: new Date().toISOString(),
  };
  await writeJson(usersFile, users);
}

export async function deleteSpotifyTokens(email) {
  const users = await readJson(usersFile);
  delete users[normalizeEmail(email)];
  await writeJson(usersFile, users);
}

export async function getDiscordEmail(discordUserId) {
  const links = await readJson(discordLinksFile);
  return links[discordUserId] ?? null;
}

export async function saveDiscordEmail(discordUserId, email) {
  if (!discordUserId) return;

  const links = await readJson(discordLinksFile);
  links[discordUserId] = normalizeEmail(email);
  await writeJson(discordLinksFile, links);
}

export async function deleteDiscordEmail(discordUserId) {
  const links = await readJson(discordLinksFile);
  delete links[discordUserId];
  await writeJson(discordLinksFile, links);
}
