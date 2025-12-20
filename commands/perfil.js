// commands/perfil.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    // Este comando será um comando de prefixo, mas o Discord.js v14 foca em comandos de barra.
    // Para simular um comando de prefixo (.p), usaremos um comando de barra com um alias.
    // No entanto, a solicitação original é para um comando de prefixo.
    // Vamos criar um comando de barra para /perfil e instruir o usuário a usar o prefixo no index.js (que não é o padrão do v14).
    // Para manter a modularidade, criaremos um comando de barra /perfil e adicionaremos a lógica de prefixo no index.js na fase de revisão.
    // Por enquanto, vamos criar o comando de barra /perfil.

    data: new SlashCommandBuilder()
        .setName('perfil')
        .setDescription('Exibe o perfil de um usuário (Vitórias, Derrotas, Coins).')
        .addUserOption(option =>
            option.setName('usuario')
                .setDescription('O usuário cujo perfil você deseja ver.')
                .setRequired(true)),
    
    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: false });
        const dataHandler = client.dataHandler;
        const targetUser = interaction.options.getUser('usuario');

        try {
            const userData = dataHandler.getUser(targetUser.id);

            const embed = new EmbedBuilder()
                .setTitle(`🏆 Perfil Competitivo de ${targetUser.username}`)
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .setColor('#f1c40f')
                .addFields(
                    { name: 'Vitórias', value: `${userData.wins}`, inline: true },
                    { name: 'Derrotas', value: `${userData.losses}`, inline: true },
                    { name: 'Saldo de Coins', value: `${userData.coins}`, inline: true },
                    { name: 'Status Blacklist', value: userData.isBlacklisted ? '🚫 Sim' : '✅ Não', inline: true }
                )
                .setFooter({ text: `ID: ${targetUser.id}` })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error(`Erro ao exibir perfil para o usuário ${targetUser.id}:`, error);
            await interaction.editReply({ 
                content: '❌ Ocorreu um erro ao tentar buscar o perfil do usuário.' 
            });
        }
    },
};
