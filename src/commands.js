import { SlashCommandBuilder } from 'discord.js';
import { createLoginUrl } from './server.js';
import {
  deleteDiscordEmail,
  deleteSpotifyTokens,
  getDiscordEmail,
  getSpotifyTokens,
  normalizeEmail,
} from './storage.js';
import { hasGuildSession, joinUserVoiceChannel, leaveGuild, startSync, stopPlayback } from './player.js';

export const spotifyCommand = new SlashCommandBuilder()
  .setName('spotify')
  .setDescription('Spotify mit Discord Voice synchronisieren')
  .addSubcommand((subcommand) =>
    subcommand
      .setName('link')
      .setDescription('Spotify Account per E-Mail verbinden')
      .addStringOption((option) =>
        option
          .setName('email')
          .setDescription('E-Mail-Adresse fuer diese Spotify-Verknuepfung')
          .setRequired(true)))
  .addSubcommand((subcommand) =>
    subcommand.setName('unlink').setDescription('Spotify Verbindung entfernen'))
  .addSubcommand((subcommand) =>
    subcommand.setName('join').setDescription('Bot tritt deinem Voice-Channel bei'))
  .addSubcommand((subcommand) =>
    subcommand.setName('sync').setDescription('Aktuell laufenden Spotify Track im Voice-Channel abspielen'))
  .addSubcommand((subcommand) =>
    subcommand.setName('stop').setDescription('Wiedergabe und Sync stoppen'))
  .addSubcommand((subcommand) =>
    subcommand.setName('leave').setDescription('Bot verlaesst den Voice-Channel'))
  .addSubcommand((subcommand) =>
    subcommand.setName('status').setDescription('Status anzeigen'));

export async function handleSpotifyCommand(interaction) {
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === 'link') {
    const email = normalizeEmail(interaction.options.getString('email', true));
    const loginUrl = createLoginUrl(email, interaction.user.id);
    await interaction.reply({
      content: `Verbinde Spotify fuer **${email}** hier: ${loginUrl}`,
      ephemeral: true,
    });
    return;
  }

  if (subcommand === 'unlink') {
    const email = await getDiscordEmail(interaction.user.id);
    if (email) {
      await deleteSpotifyTokens(email);
    }
    await deleteDiscordEmail(interaction.user.id);
    await interaction.reply({ content: 'Spotify Verbindung wurde entfernt.', ephemeral: true });
    return;
  }

  if (subcommand === 'status') {
    const email = await getDiscordEmail(interaction.user.id);
    const linked = Boolean(email && await getSpotifyTokens(email));
    const inVoice = hasGuildSession(interaction.guildId);
    await interaction.reply({
      content: `Spotify: ${linked ? `verbunden (${email})` : 'nicht verbunden'} | Voice: ${inVoice ? 'verbunden' : 'nicht verbunden'}`,
      ephemeral: true,
    });
    return;
  }

  if (subcommand === 'join') {
    const channel = await joinUserVoiceChannel(interaction);
    await interaction.reply(`Bin **${channel.name}** beigetreten.`);
    return;
  }

  if (subcommand === 'sync') {
    const email = await getDiscordEmail(interaction.user.id);
    const linked = Boolean(email && await getSpotifyTokens(email));
    if (!linked) {
      await interaction.reply({
        content: 'Du musst zuerst `/spotify link email:<deine-email>` benutzen.',
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();
    await startSync(interaction);
    await interaction.editReply('Spotify Sync ist aktiv. Starte oder wechsle jetzt einen Song in Spotify.');
    return;
  }

  if (subcommand === 'stop') {
    const stopped = stopPlayback(interaction.guildId);
    await interaction.reply(stopped ? 'Wiedergabe gestoppt.' : 'Ich spiele gerade nichts ab.');
    return;
  }

  if (subcommand === 'leave') {
    const left = leaveGuild(interaction.guildId);
    await interaction.reply(left ? 'Voice-Channel verlassen.' : 'Ich bin in keinem Voice-Channel.');
  }
}
