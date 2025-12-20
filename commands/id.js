// commands/id.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { hasRole } = require('../utils/Permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('id')
        .setDescription('Envia o ID e Senha da sala no canal da partida (Uso: Mediador).')
        .addStringOption(option =>
            option.setName('sala')
                .setDescription('O ID da sala (ex: 1234567)')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('senha')
                .setDescription('A senha da sala (ex: 1234)')
                .setRequired(true)),
    
    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: true });
        const dataHandler = client.dataHandler;
        const salaId = interaction.options.getString('sala');
        const senha = interaction.options.getString('senha');

        // Restrito: Mediador
        if (!hasRole(interaction.member, dataHandler, 'mediator')) {
            return interaction.editReply({ content: 'Você não tem permissão para usar este comando. Requer cargo de Mediador.' });
        }

        // Verifica se o comando está sendo usado em um canal de partida (opcional, mas recomendado)
        // Por enquanto, apenas envia a embed no canal atual.

        const embed = new EmbedBuilder()
            .setTitle('🔑 ID e Senha da Sala')
            .setDescription('Copie o ID e a Senha abaixo para entrar na partida.')
            .setColor('#e67e22')
            .addFields(
                { name: 'ID da Sala', value: `\`${salaId}\``, inline: true },
                { name: 'Senha', value: `\`${senha}\``, inline: true }
            )
            .setFooter({ text: `Comando enviado por ${interaction.user.tag}` })
            .setTimestamp();

        try {
            // Envia a embed no canal da partida (o canal onde o comando foi executado)
            await interaction.channel.send({ embeds: [embed] });
            
            await interaction.editReply({ 
                content: '✅ ID e Senha da sala enviados com sucesso no canal.' 
            });
        } catch (error) {
            console.error(`Erro ao enviar ID/Senha da sala:`, error);
            await interaction.editReply({ 
                content: '❌ Ocorreu um erro ao tentar enviar o ID e Senha da sala.' 
            });
        }
    },
};
