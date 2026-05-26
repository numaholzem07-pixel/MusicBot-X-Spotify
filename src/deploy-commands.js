import { REST, Routes } from 'discord.js';
import { config } from './config.js';
import { spotifyCommand } from './commands.js';

export async function deployCommands() {
  const rest = new REST({ version: '10' }).setToken(config.discordToken);

  await rest.put(
    Routes.applicationGuildCommands(config.discordClientId, config.discordGuildId),
    { body: [spotifyCommand.toJSON()] },
  );
}
