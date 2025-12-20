// index.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits } = require('discord.js');
const DataHandler = require('./utils/DataHandler'); // Importa o DataHandler

// Cria uma nova instância do cliente Discord
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ] 
});

// Inicializa o DataHandler e o anexa ao cliente para acesso global
client.dataHandler = new DataHandler(process.env.DATA_FILE_PATH || path.join(__dirname, 'data', 'data.json'));

// Coleções para comandos e eventos
client.commands = new Collection();
client.events = new Collection();

// --- Carregamento de Comandos ---
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    // Define um novo item na Collection com a chave sendo o nome do comando e o valor sendo o módulo exportado
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } else {
        console.log(`[AVISO] O comando em ${filePath} está faltando uma propriedade "data" ou "execute" necessária.`);
    }
}

// --- Carregamento de Eventos ---
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args, client)); // Passa o client para o evento
    } else {
        client.on(event.name, (...args) => event.execute(...args, client)); // Passa o client para o evento
    }
}

// --- Tratamento de Interações (Comandos de Barra) ---
// A lógica de interação (botões, select menus, modais) foi movida para events/interactionCreate.js
// Apenas o tratamento de comandos de barra permanece aqui para manter a estrutura original de carregamento.
client.on('interactionCreate', async interaction => {
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);

        if (!command) {
            console.error(`Nenhum comando correspondente a ${interaction.commandName} foi encontrado.`);
            return;
        }

        try {
            // Passa o client (que contém o dataHandler) para o comando
            await command.execute(interaction, client); 
        } catch (error) {
            console.error(error);
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ content: 'Houve um erro ao executar este comando!', ephemeral: true });
            } else {
                await interaction.reply({ content: 'Houve um erro ao executar este comando!', ephemeral: true });
            }
        }
    }
});

// --- Login do Bot ---
client.login(process.env.DISCORD_TOKEN);

// --- Tratamento de Erros Globais (Para Robustez) ---
process.on('unhandledRejection', error => {
    console.error('Rejeição de Promessa Não Tratada:', error);
});

process.on('uncaughtException', error => {
    console.error('Exceção Não Capturada:', error);
    // Em um ambiente de produção, você pode querer reiniciar o processo aqui
    // process.exit(1); 
});
