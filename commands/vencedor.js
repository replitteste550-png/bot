// commands/vencedor.js
const { SlashCommandBuilder } = require('discord.js');
const { hasRole } = require('../utils/Permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('vencedor')
        .setDescription('Registra o resultado de uma partida (Uso: Mediador).')
        .addUserOption(option =>
            option.setName('ganhador')
                .setDescription('O usuário que venceu a partida.')
                .setRequired(true))
        .addUserOption(option =>
            option.setName('perdedor')
                .setDescription('O usuário que perdeu a partida.')
                .setRequired(true)),
    
    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: true });
        const dataHandler = client.dataHandler;
        const winner = interaction.options.getUser('ganhador');
        const loser = interaction.options.getUser('perdedor');

        // Restrito: Mediador
        if (!hasRole(interaction.member, dataHandler, 'mediator')) {
            return interaction.editReply({ content: 'Você não tem permissão para usar este comando. Requer cargo de Mediador.' });
        }

        if (winner.id === loser.id) {
            return interaction.editReply({ content: 'O ganhador e o perdedor não podem ser o mesmo usuário.' });
        }

        try {
            // Lógica: +1 Vitória/+1 Coin para o ganhador; +1 Derrota para o perdedor.
            
            // Atualiza o ganhador
            const winnerData = dataHandler.getUser(winner.id);
            dataHandler.updateUser(winner.id, {
                wins: winnerData.wins + 1,
                coins: winnerData.coins + 1 // Assumindo que o "Coin" é a moeda do bot
            });

            // Atualiza o perdedor
            const loserData = dataHandler.getUser(loser.id);
            dataHandler.updateUser(loser.id, {
                losses: loserData.losses + 1
            });

            // TODO: Adicionar lógica para deletar o canal da partida se for o caso.
            // Por enquanto, apenas registra o resultado.

            await interaction.editReply({ 
                content: `✅ Resultado registrado com sucesso!\n**Ganhador:** ${winner.tag} (+1 Vitória, +1 Coin)\n**Perdedor:** ${loser.tag} (+1 Derrota)` 
            });

            // Log da partida (Público)
            const logChannelId = dataHandler.getConfig('logs').matches;
            if (logChannelId) {
                const logChannel = await interaction.guild.channels.fetch(logChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setTitle('⚔️ Partida Finalizada')
                        .setColor('#2ecc71')
                        .addFields(
                            { name: 'Ganhador', value: `${winner.tag}`, inline: true },
                            { name: 'Perdedor', value: `${loser.tag}`, inline: true },
                            { name: 'Registrado por', value: `${interaction.user.tag}`, inline: false }
                        )
                        .setTimestamp();
                    
                    await logChannel.send({ embeds: [logEmbed] });
                }
            }

        } catch (error) {
            console.error(`Erro ao registrar vencedor:`, error);
            await interaction.editReply({ 
                content: '❌ Ocorreu um erro ao tentar registrar o resultado da partida.' 
            });
        }
    },
};
