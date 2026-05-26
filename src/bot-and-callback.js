import { Client, Events, GatewayIntentBits } from 'discord.js';
import { config } from './config.js';
import { handleSpotifyCommand } from './commands.js';
import { deployCommands } from './deploy-commands.js';
import { startCallbackSite } from './sites/callback-site.js';

startCallbackSite({
  port: Number(process.env.PORT ?? process.env.CALLBACK_PORT ?? 3000),
});

await deployCommands();
console.log('Slash commands registered.');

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
