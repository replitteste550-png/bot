// commands/filas.js
const { SlashCommandBuilder, ChannelType, ActionRowBuilder, StringSelectMenuBuilder, EmbedBuilder } = require('discord.js');
const { isAnalyst } = require('../utils/Permissions');
const { buildCustomEmbed } = require('../utils/EmbedBuilder');

const MODALIDADES = [
    { label: 'Mobile', value: 'Mobile', types: ['1v1', '2v2', '3v3', '4v4'] },
    { label: 'Emulador', value: 'Emulador', types: ['1v1', '2v2', '3v3', '4v4'] },
    { label: 'Tático', value: 'Tático', types: ['2v2', '3v3', '4v4'] },
    { label: 'Misto', value: 'Misto', types: ['2v2', '3v3', '4v4'] },
];

const CANAIS_POR_TIPO = {
    '1v1': { text: '1v1-fila', voice: '1v1-voz' },
    '2v2': { text: '2v2-fila', voice: '2v2-voz' },
    '3v3': { text: '3v3-fila', voice: '3v3-voz' },
    '4v4': { text: '4v4-fila', voice: '4v4-voz' },
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('filas')
        .setDescription('Configura as categorias de filas de partidas no servidor.')
        .addChannelOption(option =>
            option.setName('categoria')
                .setDescription('A categoria onde os canais de fila serão criados.')
                .addChannelTypes(ChannelType.GuildCategory)
                .setRequired(true)),
    
    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: true });
        const dataHandler = client.dataHandler;
        const categoryChannel = interaction.options.getChannel('categoria');

        // Restrito: Analista/Administrador
        if (!isAnalyst(interaction.member, dataHandler)) {
            return interaction.editReply({ content: 'Você não tem permissão para usar este comando. Requer cargo de Analista ou Administrador.' });
        }

        // 1. Menu de Seleção: Escolha a Modalidade
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('select_modalidade_fila')
            .setPlaceholder('Selecione a Modalidade para configurar...')
            .addOptions(MODALIDADES.map(m => ({ label: m.label, value: m.value })));

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await interaction.editReply({
            content: `Selecione a modalidade para configurar os canais na categoria **${categoryChannel.name}** (ID: ${categoryChannel.id}).`,
            components: [row]
        });

        // Salva a categoria no cache temporário do cliente para uso no Select Menu
        client.tempCategory = categoryChannel.id;

        // O restante da lógica será tratada na interação do Select Menu (Fase 5)
        // O Select Menu será tratado no manipulador de interações.
    },
};
