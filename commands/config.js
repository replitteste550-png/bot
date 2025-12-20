// commands/config.js
// Comando de barra para abrir o Painel Administrativo de Configuração do Bot.
const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { isAnalyst } = require('../utils/Permissions');

/**
 * Constrói e retorna o Modal para a configuração de Cargos.
 * Permite ao administrador definir os IDs dos cargos de Analista, Mediador, Suporte e Blacklist.
 * @param {object} roles - Os IDs de cargos atuais.
 * @returns {ModalBuilder}
 */
function buildRolesModal(roles) {
    const modal = new ModalBuilder()
        .setCustomId('modal_config_cargos')
        .setTitle('🛡️ Configuração de Cargos');

    // Campo para ID do Cargo de Analista (SS)
    const analystInput = new TextInputBuilder()
        .setCustomId('analyst_role_id')
        .setLabel('ID do Cargo de Analista (SS)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 123456789012345678')
        .setValue(roles.analyst || '')
        .setRequired(false);

    // Campo para ID do Cargo de Mediador
    const mediatorInput = new TextInputBuilder()
        .setCustomId('mediator_role_id')
        .setLabel('ID do Cargo de Mediador')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 123456789012345678')
        .setValue(roles.mediator || '')
        .setRequired(false);

    // Campo para ID do Cargo de Suporte
    const supportInput = new TextInputBuilder()
        .setCustomId('support_role_id')
        .setLabel('ID do Cargo de Suporte')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 123456789012345678')
        .setValue(roles.support || '')
        .setRequired(false);

    // Campo para ID do Cargo de Blacklist
    const blacklistInput = new TextInputBuilder()
        .setCustomId('blacklist_role_id')
        .setLabel('ID do Cargo de Blacklist')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 123456789012345678')
        .setValue(roles.blacklist || '')
        .setRequired(false);

    modal.addComponents(
        new ActionRowBuilder().addComponents(analystInput),
        new ActionRowBuilder().addComponents(mediatorInput),
        new ActionRowBuilder().addComponents(supportInput),
        new ActionRowBuilder().addComponents(blacklistInput)
    );

    return modal;
}

/**
 * Constrói e retorna o Modal para a configuração de Canais de Log.
 * Permite ao administrador definir os IDs dos canais de log.
 * @param {object} logs - Os IDs de canais de log atuais.
 * @returns {ModalBuilder}
 */
function buildLogsModal(logs) {
    const modal = new ModalBuilder()
        .setCustomId('modal_config_logs')
        .setTitle('📝 Configuração de Canais de Log');

    // Campo para ID do Canal de Log Geral (Ações administrativas)
    const generalInput = new TextInputBuilder()
        .setCustomId('general_log_id')
        .setLabel('ID do Canal de Log Geral (Ações Admin)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 123456789012345678')
        .setValue(logs.general || '')
        .setRequired(false);

    // Campo para ID do Canal de Log de Partidas (Início/Fim de partidas)
    const matchesInput = new TextInputBuilder()
        .setCustomId('matches_log_id')
        .setLabel('ID do Canal de Log de Partidas (Início/Fim)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 123456789012345678')
        .setValue(logs.matches || '')
        .setRequired(false);

    // Campo para ID do Canal de Log de Mediador (Entrada/Saída do painel)
    const mediatorInput = new TextInputBuilder()
        .setCustomId('mediator_log_id')
        .setLabel('ID do Canal de Log de Mediador (Entrada/Saída)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 123456789012345678')
        .setValue(logs.mediator || '')
        .setRequired(false);

    modal.addComponents(
        new ActionRowBuilder().addComponents(generalInput),
        new ActionRowBuilder().addComponents(matchesInput),
        new ActionRowBuilder().addComponents(mediatorInput)
    );

    return modal;
}

/**
 * Constrói e retorna o Modal para a configuração de Valores de Apostas.
 * Permite adicionar, remover ou limpar os valores de aposta.
 * @returns {ModalBuilder}
 */
function buildPricesModal() {
    const modal = new ModalBuilder()
        .setCustomId('modal_config_valores')
        .setTitle('💰 Configuração de Valores de Apostas');

    // Campo para adicionar um novo valor (Ex: 1v1 Mobile 100)
    const addInput = new TextInputBuilder()
        .setCustomId('add_price')
        .setLabel('Adicionar Valor (Ex: 1v1 Mobile 100)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 1v1 Mobile 100')
        .setRequired(false);

    // Campo para remover um valor existente (Ex: 1v1 Mobile)
    const removeInput = new TextInputBuilder()
        .setCustomId('remove_price')
        .setLabel('Remover Valor (Ex: 1v1 Mobile)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 1v1 Mobile')
        .setRequired(false);

    // Campo para limpar todos os valores
    const clearInput = new TextInputBuilder()
        .setCustomId('clear_prices')
        .setLabel('Limpar Todos os Valores? (Digite "SIM" para confirmar)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('SIM')
        .setRequired(false);

    modal.addComponents(
        new ActionRowBuilder().addComponents(addInput),
        new ActionRowBuilder().addComponents(removeInput),
        new ActionRowBuilder().addComponents(clearInput)
    );

    return modal;
}

/**
 * Constrói e retorna o Modal para a configuração de Embeds.
 * Permite a customização básica (Título, Descrição, Cor) das embeds do bot.
 * @param {string} customId - O ID customizado do Modal.
 * @param {string} title - O título do Modal.
 * @param {object} currentEmbed - A configuração atual da embed.
 * @returns {ModalBuilder}
 */
function buildEmbedModal(customId, title, currentEmbed) {
    const modal = new ModalBuilder()
        .setCustomId(customId)
        .setTitle(title);

    // Campo para o Título da Embed
    const titleInput = new TextInputBuilder()
        .setCustomId('embed_title')
        .setLabel('Título da Embed')
        .setStyle(TextInputStyle.Short)
        .setValue(currentEmbed.title || '')
        .setRequired(false);

    // Campo para a Descrição da Embed
    const descriptionInput = new TextInputBuilder()
        .setCustomId('embed_description')
        .setLabel('Descrição da Embed')
        .setStyle(TextInputStyle.Paragraph)
        .setValue(currentEmbed.description || '')
        .setRequired(false);

    // Campo para a Cor da Embed (Hex Code)
    const colorInput = new TextInputBuilder()
        .setCustomId('embed_color')
        .setLabel('Cor da Embed (Hex Code, Ex: #FF0000)')
        .setStyle(TextInputStyle.Short)
        .setValue(currentEmbed.color || '')
        .setRequired(false);

    modal.addComponents(
        new ActionRowBuilder().addComponents(titleInput),
        new ActionRowBuilder().addComponents(descriptionInput),
        new ActionRowBuilder().addComponents(colorInput)
    );

    return modal;
}

/**
 * Constrói o painel principal de configuração.
 * Exibe o status atual das configurações e os botões para abrir os Modals.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @returns {{embed: EmbedBuilder, components: ActionRowBuilder[]}}
 */
function buildConfigPanel(dataHandler) {
    const config = dataHandler.getConfig('roles');
    const logs = dataHandler.getConfig('logs');
    const prices = dataHandler.getConfig('prices');

    const embed = new EmbedBuilder()
        .setTitle('⚙️ Painel de Configuração do Bot')
        .setDescription('Use os botões abaixo para configurar os aspectos principais do bot.')
        .setColor('#3498db')
        .addFields(
            { 
                name: '🛡️ Cargos Configurados', 
                value: `Analista: <@&${config.analyst || 'Não Setado'}>\nMediador: <@&${config.mediator || 'Não Setado'}>\nSuporte: <@&${config.support || 'Não Setado'}>\nBlacklist: <@&${config.blacklist || 'Não Setado'}>`, 
                inline: true 
            },
            { 
                name: '📝 Canais de Log', 
                value: `Geral: <#${logs.general || 'Não Setado'}>\nPartidas: <#${logs.matches || 'Não Setado'}>\nMediador: <#${logs.mediator || 'Não Setado'}>`, 
                inline: true 
            },
            { 
                name: '💰 Valores de Apostas', 
                value: `Total de valores configurados: **${prices.length}**`, 
                inline: false 
            }
        );

    // Linha 1 de botões (Configurações de Dados)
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

    // Linha 2 de botões (Configurações de Embeds)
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
    // Exporta as funções de construção de Modal para serem usadas no manipulador de interações
    buildRolesModal,
    buildLogsModal,
    buildPricesModal,
    buildEmbedModal,
    buildConfigPanel, 
    
    // Definição do Comando de Barra /config
    data: new SlashCommandBuilder()
        .setName('config')
        .setDescription('Abre o painel administrativo para configurar o bot.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator), // Apenas administradores podem usar
    
    /**
     * Executa o comando /config.
     * @param {CommandInteraction} interaction - A interação do comando.
     * @param {Client} client - O cliente Discord.
     */
    async execute(interaction, client) {
        // Verifica se o usuário é Analista ou Administrador
        if (!isAnalyst(interaction.member, client.dataHandler)) {
            return interaction.reply({ content: 'Você não tem permissão para usar este comando. Requer cargo de Analista ou Administrador.', ephemeral: true });
        }

        // Constrói e exibe o painel principal
        const { embed, components } = buildConfigPanel(client.dataHandler);

        await interaction.reply({ 
            embeds: [embed], 
            components: components, 
            ephemeral: true 
        });
    },
};
