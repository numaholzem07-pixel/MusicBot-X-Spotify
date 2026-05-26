import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import {
  createAudioResource,
  demuxProbe,
  NoSubscriberBehavior,
  createAudioPlayer,
} from '@discordjs/voice';

if (ffmpegPath) {
  process.env.FFMPEG_PATH = ffmpegPath;
}

export function createGuildAudioPlayer() {
  return createAudioPlayer({
    behaviors: {
      noSubscriber: NoSubscriberBehavior.Play,
    },
  });
}

export async function createAudioResourceForTrack(track) {
  const query = `${track.artists.map((artist) => artist.name).join(' ')} ${track.name} audio`;
  const child = spawn('yt-dlp', [
    '--quiet',
    '--no-playlist',
    '--format',
    'bestaudio[ext=webm]/bestaudio/best',
    '--output',
    '-',
    `ytsearch1:${query}`,
  ], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  child.once('error', (error) => {
    child.stdout.destroy(error);
  });

  child.once('close', (code) => {
    if (code !== 0 && stderr) {
      child.stdout.destroy(new Error(stderr.trim()));
    }
  });

  const probe = await demuxProbe(child.stdout);
  return createAudioResource(probe.stream, {
    inputType: probe.type,
    metadata: {
      title: track.name,
      artists: track.artists.map((artist) => artist.name).join(', '),
      spotifyUrl: track.external_urls?.spotify,
    },
  });
}
