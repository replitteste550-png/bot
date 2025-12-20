// commands/config.js
const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { isAnalyst } = require('../utils/Permissions');

// Função auxiliar para construir o painel principal
function buildConfigPanel(dataHandler) {
    const config = dataHandler.getConfig('roles');
    const logs = dataHandler.getConfig('logs');
    const prices = dataHandler.getConfig('prices');

    const embed = new EmbedBuilder()
        .setTitle('⚙️ Painel de Configuração do Bot')
        .setDescription('Use os botões abaixo para configurar os aspectos principais do bot.')
        .setColor('#3498db')
        .addFields(
            { name: 'Cargos Configurados', value: `Analista: <@&${config.analyst || 'Não Setado'}>\nMediador: <@&${config.mediator || 'Não Setado'}>\nSuporte: <@&${config.support || 'Não Setado'}>\nBlacklist: <@&${config.blacklist || 'Não Setado'}>`, inline: true },
            { name: 'Canais de Log', value: `Geral: <#${logs.general || 'Não Setado'}>\nPartidas: <#${logs.matches || 'Não Setado'}>\nMediador: <#${logs.mediator || 'Não Setado'}>`, inline: true },
            { name: 'Valores de Apostas', value: `Total de valores: ${prices.length}`, inline: false }
        );

    const row1 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('config_valores')
                .setLabel('💰 Valores')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('config_cargos')
                .setLabel('🛡️ Cargos')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('config_logs')
                .setLabel('📝 Logs')
                .setStyle(ButtonStyle.Primary),
        );

    const row2 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('config_mediador_embed')
                .setLabel('🎨 Embed Mediador')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('config_match_embed')
                .setLabel('🎨 Embed Partidas')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('config_ticket_embed')
                .setLabel('🎫 Embed Ticket')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('config_ranking_embed')
                .setLabel('🏆 Embed Ranking')
                .setStyle(ButtonStyle.Secondary),
        );

    return { embed, components: [row1, row2] };
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('config')
        .setDescription('Abre o painel administrativo para configurar o bot.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator), // Apenas administradores podem usar
    
    async execute(interaction, client) {
        // Verifica se o usuário é Analista ou Administrador
        if (!isAnalyst(interaction.member, client.dataHandler)) {
            return interaction.reply({ content: 'Você não tem permissão para usar este comando. Requer cargo de Analista ou Administrador.', ephemeral: true });
        }

        const { embed, components } = buildConfigPanel(client.dataHandler);

        await interaction.reply({ 
            embeds: [embed], 
            components: components, 
            ephemeral: true 
        });
    },
};
