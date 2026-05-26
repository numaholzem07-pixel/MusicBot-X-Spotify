import { AudioPlayerStatus, VoiceConnectionStatus, entersState, joinVoiceChannel } from '@discordjs/voice';
import { config } from './config.js';
import { getCurrentlyPlaying } from './spotify.js';
import { getDiscordEmail } from './storage.js';
import { createAudioResourceForTrack, createGuildAudioPlayer } from './youtube-audio.js';

const sessions = new Map();

export async function joinUserVoiceChannel(interaction) {
  const channel = interaction.member?.voice?.channel;
  if (!channel) {
    throw new Error('Du musst zuerst einem Voice-Channel beitreten.');
  }

  const existing = sessions.get(interaction.guildId);
  if (existing?.connection) {
    existing.connection.destroy();
  }

  const connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: interaction.guildId,
    adapterCreator: interaction.guild.voiceAdapterCreator,
    selfDeaf: false,
  });

  await entersState(connection, VoiceConnectionStatus.Ready, 20_000);

  const player = createGuildAudioPlayer();
  connection.subscribe(player);

  sessions.set(interaction.guildId, {
    connection,
    player,
    ownerUserId: interaction.user.id,
    interval: null,
    lastTrackKey: null,
    lastMessageChannel: interaction.channel,
  });

  return channel;
}

export function hasGuildSession(guildId) {
  return sessions.has(guildId);
}

export function leaveGuild(guildId) {
  const session = sessions.get(guildId);
  if (!session) return false;

  stopSync(guildId);
  session.player.stop(true);
  session.connection.destroy();
  sessions.delete(guildId);
  return true;
}

export async function startSync(interaction) {
  const session = sessions.get(interaction.guildId);
  if (!session) {
    await joinUserVoiceChannel(interaction);
  }

  const activeSession = sessions.get(interaction.guildId);
  activeSession.ownerUserId = interaction.user.id;
  activeSession.lastMessageChannel = interaction.channel;

  stopSync(interaction.guildId);
  await syncOnce(interaction.guildId);
  activeSession.interval = setInterval(() => {
    syncOnce(interaction.guildId).catch((error) => {
      console.error('Spotify sync error:', error);
    });
  }, config.pollIntervalMs);
}

export function stopPlayback(guildId) {
  const session = sessions.get(guildId);
  if (!session) return false;

  stopSync(guildId);
  session.player.stop(true);
  session.lastTrackKey = null;
  return true;
}

function stopSync(guildId) {
  const session = sessions.get(guildId);
  if (session?.interval) {
    clearInterval(session.interval);
    session.interval = null;
  }
}

async function syncOnce(guildId) {
  const session = sessions.get(guildId);
  if (!session) return;

  const email = await getDiscordEmail(session.ownerUserId);
  if (!email) return;

  const currentlyPlaying = await getCurrentlyPlaying(email);
  const track = currentlyPlaying?.item;

  if (!currentlyPlaying?.is_playing || currentlyPlaying.currently_playing_type !== 'track' || !track) {
    if (session.player.state.status !== AudioPlayerStatus.Idle) {
      session.player.stop(true);
    }
    return;
  }

  const trackKey = `${track.id}:${currentlyPlaying.progress_ms ?? 0}`;
  const sameTrack = session.lastTrackKey?.startsWith(`${track.id}:`);

  if (sameTrack && session.player.state.status !== AudioPlayerStatus.Idle) {
    return;
  }

  session.lastTrackKey = trackKey;

  const resource = await createAudioResourceForTrack(track);
  session.player.play(resource);

  session.player.once(AudioPlayerStatus.Idle, () => {
    if (session.lastTrackKey?.startsWith(`${track.id}:`)) {
      session.lastTrackKey = null;
    }
  });
}
