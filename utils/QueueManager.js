// utils/QueueManager.js
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, EmbedBuilder } = require('discord.js');
const { buildCustomEmbed } = require('./EmbedBuilder');
const { isBlacklisted } = require('./Permissions');

const MODALIDADES = {
    'Mobile': {
        '1v1': {
            size: 2,
            buttons: [
                { id: 'join_mobile_1v1_inf', label: 'Gelo Infinito', style: ButtonStyle.Success },
                { id: 'join_mobile_1v1_norm', label: 'Gelo Normal', style: ButtonStyle.Success },
                { id: 'leave_queue', label: 'Sair', style: ButtonStyle.Danger }
            ]
        },
        '2v2': {
            size: 4,
            buttons: [
                { id: 'join_mobile_team', label: 'Entrar', style: ButtonStyle.Success },
                { id: 'join_mobile_full', label: 'Full UMP XM8', style: ButtonStyle.Secondary },
                { id: 'leave_queue', label: 'Sair', style: ButtonStyle.Danger }
            ]
        },
        // ... (outros tipos 3v3, 4v4)
    },
    // ... (outras modalidades Emulador, Tático, Misto)
};

/**
 * Constrói a Embed de Fila com os botões de entrada.
 * @param {string} modalidade - Mobile, Emulador, etc.
 * @param {string} tipo - 1v1, 2v2, etc.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @returns {{embed: EmbedBuilder, components: ActionRowBuilder[]}}
 */
function buildQueueEmbed(modalidade, tipo, dataHandler) {
    const matchConfig = dataHandler.getConfig('matchEmbed');
    const prices = dataHandler.getConfig('prices');
    const priceConfig = prices.find(p => p.type === tipo && p.mode === modalidade) || { price: 'Não Configurado' };

    const variables = {
        MODALIDADE: modalidade,
        TIPO: tipo,
        PREÇO: priceConfig.price
    };

    const embed = buildCustomEmbed(matchConfig, variables)
        .addFields(
            { name: 'Jogadores na Fila', value: 'Nenhum jogador no momento.', inline: false }
        );

    // TODO: Implementar a lógica de botões completa para todas as modalidades/tipos
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId(`join_${modalidade}_${tipo}`)
                .setLabel('Entrar na Fila')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('leave_queue')
                .setLabel('Sair da Fila')
                .setStyle(ButtonStyle.Danger)
        );

    return { embed, components: [row] };
}

/**
 * Cria os canais de fila e posta a embed inicial.
 * @param {Guild} guild - O servidor.
 * @param {string} categoryId - O ID da categoria.
 * @param {string} modalidade - Mobile, Emulador, etc.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 */
async function setupQueueChannels(guild, categoryId, modalidade, dataHandler) {
    const category = await guild.channels.fetch(categoryId);
    if (!category || category.type !== ChannelType.GuildCategory) {
        throw new Error('Categoria inválida ou não encontrada.');
    }

    const modalidadeConfig = MODALIDADES[modalidade];
    if (!modalidadeConfig) {
        throw new Error('Modalidade inválida.');
    }

    const createdChannels = [];

    for (const tipo in modalidadeConfig) {
        const channelNames = CANAIS_POR_TIPO[tipo];

        // 1. Canal de Texto (Fila)
        const textChannel = await guild.channels.create({
            name: channelNames.text.replace('fila', modalidade.toLowerCase()),
            type: ChannelType.GuildText,
            parent: categoryId,
            topic: `Fila para partidas ${tipo} ${modalidade}.`,
        });
        createdChannels.push(textChannel);

        // 2. Canal de Voz (Voz da Fila)
        const voiceChannel = await guild.channels.create({
            name: channelNames.voice.replace('voz', modalidade.toLowerCase()),
            type: ChannelType.GuildVoice,
            parent: categoryId,
            userLimit: modalidadeConfig[tipo].size,
        });
        createdChannels.push(voiceChannel);

        // Posta a Embed de Partida configurada
        const { embed, components } = buildQueueEmbed(modalidade, tipo, dataHandler);
        const message = await textChannel.send({ embeds: [embed], components: components });

        // Salva a informação da fila no DataHandler
        dataHandler.set(`queue_${modalidade}_${tipo}`, {
            textChannelId: textChannel.id,
            voiceChannelId: voiceChannel.id,
            messageId: message.id,
            players: [],
            modalidade: modalidade,
            tipo: tipo,
            maxPlayers: modalidadeConfig[tipo].size
        });
    }

    return createdChannels;
}

module.exports = {
    MODALIDADES,
    buildQueueEmbed,
    setupQueueChannels,
};
