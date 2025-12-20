// index.js
// Arquivo principal do Bot de Gerenciamento de Partidas Competitivas (Free Fire Wagers)

// Carrega as variáveis de ambiente do arquivo .env
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits } = require('discord.js');
const DataHandler = require('./utils/DataHandler'); // Módulo para manipulação de dados persistentes (JSON local)

// Cria uma nova instância do cliente Discord
const client = new Client({ 
    // Define as intenções (Intents) necessárias para o bot funcionar
    intents: [
        GatewayIntentBits.Guilds,           // Necessário para eventos de servidor (guild)
        GatewayIntentBits.GuildMessages,    // Necessário para receber mensagens de servidor
        GatewayIntentBits.MessageContent,   // Necessário para ler o conteúdo das mensagens (se ativado no portal)
        GatewayIntentBits.GuildMembers,     // Necessário para gerenciar membros e cargos
    ] 
});

// Inicializa o DataHandler e o anexa ao cliente para acesso global em comandos e eventos
// O caminho do arquivo de dados é lido da variável de ambiente DATA_FILE_PATH
client.dataHandler = new DataHandler(process.env.DATA_FILE_PATH || path.join(__dirname, 'data', 'data.json'));

// Coleções para armazenar comandos e eventos de forma eficiente
client.commands = new Collection();
client.events = new Collection();

// --- Carregamento de Comandos ---
// Lê todos os arquivos .js na pasta 'commands'
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    
    // Verifica se o arquivo exporta as propriedades 'data' (definição do comando) e 'execute' (lógica)
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } else {
        console.log(`[AVISO] O comando em ${filePath} está faltando uma propriedade "data" ou "execute" necessária.`);
    }
}

// --- Carregamento de Eventos ---
// Lê todos os arquivos .js na pasta 'events'
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    
    // Verifica se o evento deve ser executado apenas uma vez (once: true) ou sempre (client.on)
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
    // Processa apenas comandos de barra (Slash Commands)
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);

        if (!command) {
            console.error(`Nenhum comando correspondente a ${interaction.commandName} foi encontrado.`);
            return;
        }

        try {
            // Executa a lógica do comando, passando a interação e o cliente (com dataHandler)
            await command.execute(interaction, client); 
        } catch (error) {
            console.error(error);
            // Responde ao usuário com uma mensagem de erro, garantindo que a interação seja respondida
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ content: 'Houve um erro ao executar este comando!', ephemeral: true });
            } else {
                await interaction.reply({ content: 'Houve um erro ao executar este comando!', ephemeral: true });
            }
        }
    }
});

// --- Login do Bot ---
// Inicia a sessão do bot no Discord usando o token do arquivo .env
client.login(process.env.DISCORD_TOKEN);

// --- Tratamento de Erros Globais (Para Robustez) ---
// Captura e loga erros de Promessas não tratadas (unhandledRejection)
process.on('unhandledRejection', error => {
    console.error('Rejeição de Promessa Não Tratada:', error);
});

// Captura e loga exceções não capturadas (uncaughtException)
process.on('uncaughtException', error => {
    console.error('Exceção Não Capturada:', error);
    // Em um ambiente de produção, você pode querer reiniciar o processo aqui para evitar travamentos
    // process.exit(1); 
});
