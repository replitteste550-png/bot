// utils/deploy-commands.js
require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const commands = [];
// Pega todos os arquivos de comando da pasta commands
const commandsPath = path.join(__dirname, '..', 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const command = require(path.join(commandsPath, file));
    if ('data' in command && 'execute' in command) {
        commands.push(command.data.toJSON());
    } else {
        console.log(`[AVISO] O comando em ${file} está faltando uma propriedade "data" ou "execute" necessária.`);
    }
}

// Constrói e prepara a instância REST
const rest = new REST().setToken(process.env.DISCORD_TOKEN);

// E implanta os comandos!
(async () => {
    try {
        console.log(`Iniciando o registro de ${commands.length} comandos de aplicação (/).`);

        // O método put é usado para registrar todos os comandos de uma vez
        // para um guild específico (para desenvolvimento) ou globalmente.
        const data = await rest.put(
            process.env.GUILD_ID 
                ? Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
                : Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        console.log(`Comandos de aplicação (/) registrados com sucesso. Total: ${data.length}`);
    } catch (error) {
        // Certifique-se de capturar e logar quaisquer erros!
        console.error(error);
    }
})();
