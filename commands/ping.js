// commands/ping.js
const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Responde com Pong! (Comando de teste)'),
    async execute(interaction) {
        await interaction.reply('Pong!');
    },
};
