// commands/black.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { isMediatorOrAnalyst } = require('../utils/Permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('black')
        .setDescription('Painel para Adicionar/Remover usuários da Blacklist.')
        .addSubcommand(subcommand =>
            subcommand
                .setName('adicionar')
                .setDescription('Adiciona um usuário à Blacklist.')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('O usuário a ser adicionado à Blacklist.')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('motivo')
                        .setDescription('O motivo da inclusão na Blacklist.')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('remover')
                .setDescription('Remove um usuário da Blacklist.')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('O usuário a ser removido da Blacklist.')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('motivo')
                        .setDescription('O motivo da remoção da Blacklist.')
                        .setRequired(true))),
    
    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: true });
        const dataHandler = client.dataHandler;
        const subcommand = interaction.options.getSubcommand();
        const targetUser = interaction.options.getUser('usuario');
        const reason = interaction.options.getString('motivo');
        const logChannelId = dataHandler.getConfig('logs').general;

        // Restrito: Analista/Mediador
        if (!isMediatorOrAnalyst(interaction.member, dataHandler)) {
            return interaction.editReply({ content: 'Você não tem permissão para usar este comando. Requer cargo de Analista ou Mediador.' });
        }

        let action = '';
        let successMessage = '';
        let isBlacklistedStatus = false;

        if (subcommand === 'adicionar') {
            action = 'Adicionado';
            isBlacklistedStatus = true;
            successMessage = `✅ Usuário ${targetUser.tag} foi **adicionado** à Blacklist.`;
        } else if (subcommand === 'remover') {
            action = 'Removido';
            isBlacklistedStatus = false;
            successMessage = `✅ Usuário ${targetUser.tag} foi **removido** da Blacklist.`;
        }

        try {
            // Atualiza o status de blacklist no banco de dados
            dataHandler.updateUser(targetUser.id, { isBlacklisted: isBlacklistedStatus });

            // Envia log para o canal de Logs Gerais
            if (logChannelId) {
                const logChannel = await interaction.guild.channels.fetch(logChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setTitle(`🚨 Ação de Blacklist: ${action}`)
                        .setColor(isBlacklistedStatus ? '#e74c3c' : '#2ecc71')
                        .addFields(
                            { name: 'Usuário Alvo', value: `${targetUser.tag} (${targetUser.id})`, inline: true },
                            { name: 'Responsável', value: `${interaction.user.tag} (${interaction.user.id})`, inline: true },
                            { name: 'Motivo', value: reason, inline: false }
                        )
                        .setTimestamp();
                    
                    await logChannel.send({ embeds: [logEmbed] });
                }
            }

            await interaction.editReply({ content: successMessage });

        } catch (error) {
            console.error(`Erro ao gerenciar Blacklist para o usuário ${targetUser.id}:`, error);
            await interaction.editReply({ 
                content: '❌ Ocorreu um erro ao tentar gerenciar a Blacklist. Verifique se o canal de logs está configurado corretamente.' 
            });
        }
    },
};
