import { Client, Events, GatewayIntentBits } from 'discord.js';
import { config } from './config.js';
import { handleSpotifyCommand } from './commands.js';
import { deployCommands } from './deploy-commands.js';
import { startWebServer } from './server.js';

if (!config.websiteLoginPassword) {
  throw new Error('Missing required environment variable: WEBSITE_LOGIN_PASSWORD');
}

await deployCommands();
console.log('Slash commands registered.');

startWebServer();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== 'spotify') {
    return;
  }

  try {
    await handleSpotifyCommand(interaction);
  } catch (error) {
    console.error(error);

    const message = error instanceof Error ? error.message : 'Unbekannter Fehler.';
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(`Fehler: ${message}`);
    } else {
      await interaction.reply({ content: `Fehler: ${message}`, ephemeral: true });
    }
  }
});

await client.login(config.discordToken);
