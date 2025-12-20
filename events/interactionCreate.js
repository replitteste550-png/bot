// events/interactionCreate.js
const { Events, ChannelType, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { isAnalyst, isBlacklisted } = require('../utils/Permissions');
const { setupQueueChannels, MODALIDADES } = require('../utils/QueueManager');
const { generatePixQrCode } = require('../utils/PixGenerator');

module.exports = {
    name: Events.InteractionCreate,
    once: false,
    async execute(interaction, client) {
        // --- Tratamento de Comandos de Barra (Já feito no index.js) ---
        if (interaction.isChatInputCommand()) return;

        const dataHandler = client.dataHandler;

        // --- Tratamento de Select Menu ---
        if (interaction.isStringSelectMenu()) {
            if (interaction.customId === 'select_modalidade_fila') {
                await interaction.deferReply({ ephemeral: true });
                const modalidade = interaction.values[0];
                const categoryId = client.tempCategory; // Pega a categoria salva

                if (!categoryId) {
                    return interaction.editReply({ content: '❌ Erro: A categoria não foi definida. Use o comando `/filas` novamente.' });
                }

                try {
                    const createdChannels = await setupQueueChannels(interaction.guild, categoryId, modalidade, dataHandler);
                    const channelList = createdChannels.map(c => `<#${c.id}>`).join(', ');
                    
                    await interaction.editReply({ 
                        content: `✅ Canais de fila para a modalidade **${modalidade}** criados com sucesso na categoria <#${categoryId}>:\n${channelList}`,
                        components: []
                    });
                    delete client.tempCategory; // Limpa o cache
                } catch (error) {
                    console.error('Erro ao configurar canais de fila:', error);
                    await interaction.editReply({ content: `❌ Ocorreu um erro ao configurar os canais: ${error.message}` });
                }
            }
        }

        // --- Tratamento de Botões ---
        if (interaction.isButton()) {
            // 1. Botões do Painel /config
            if (interaction.customId.startsWith('config_')) {
                if (!isAnalyst(interaction.member, dataHandler)) {
                    return interaction.reply({ content: 'Você não tem permissão para interagir com este painel.', ephemeral: true });
                }
                
                // TODO: Implementar a lógica de modais e sub-painéis para cada botão de configuração
                await interaction.reply({ content: `Ação de configuração para **${interaction.customId.replace('config_', '')}** em desenvolvimento.`, ephemeral: true });
            }

            // 2. Botões de Fila (Entrar/Sair)
            if (interaction.customId.startsWith('join_') || interaction.customId === 'leave_queue') {
                await interaction.deferReply({ ephemeral: true });
                const queueId = interaction.message.id; // ID da mensagem da embed de fila
                const userId = interaction.user.id;
                const queueData = dataHandler.get('queues')[queueId];

                if (!queueData) {
                    return interaction.editReply({ content: '❌ Esta fila não está mais ativa.' });
                }

                if (isBlacklisted(interaction.member, dataHandler)) {
                    return interaction.editReply({ content: '🚫 Você está na Blacklist e não pode entrar em filas.' });
                }

                // Lógica de Entrada
                if (interaction.customId.startsWith('join_')) {
                    if (queueData.players.includes(userId)) {
                        return interaction.editReply({ content: 'Você já está nesta fila.' });
                    }

                    queueData.players.push(userId);
                    dataHandler.set('queues', { ...dataHandler.get('queues'), [queueId]: queueData });
                    
                    // Atualiza a embed (TODO: Refinar a atualização da embed)
                    await interaction.editReply({ content: `✅ Você entrou na fila **${queueData.modalidade} ${queueData.tipo}**.` });

                    // Verifica se a fila encheu
                    if (queueData.players.length === queueData.maxPlayers) {
                        // Matchmaking: Cria um Canal Privado (texto)
                        const matchChannel = await interaction.guild.channels.create({
                            name: `partida-${queueData.tipo}-${Date.now().toString().slice(-4)}`,
                            type: ChannelType.GuildText,
                            parent: interaction.channel.parentId,
                            permissionOverwrites: [
                                { id: interaction.guild.id, deny: ['ViewChannel'] },
                                ...queueData.players.map(id => ({ id, allow: ['ViewChannel', 'SendMessages'] }))
                            ]
                        });

                        // Painel de Confirmação
                        const matchId = matchChannel.id;
                        const matchData = {
                            players: queueData.players,
                            mediatorId: null, // Será atribuído quando um mediador entrar no painel
                            status: 'pending_confirmation',
                            channelId: matchChannel.id,
                            confirmed: [],
                            pixKey: null,
                            modalidade: queueData.modalidade,
                            tipo: queueData.tipo
                        };
                        dataHandler.setMatch(matchId, matchData);

                        const confirmEmbed = new EmbedBuilder()
                            .setTitle('⚔️ Partida Encontrada! Confirme sua Presença')
                            .setDescription(`Jogadores: ${queueData.players.map(id => `<@${id}>`).join(', ')}\n**Todos devem clicar em "Confirmar" para prosseguir.**`)
                            .setColor('#f39c12');

                        const confirmRow = new ActionRowBuilder()
                            .addComponents(
                                new ButtonBuilder()
                                    .setCustomId(`confirm_match_${matchId}`)
                                    .setLabel('Confirmar')
                                    .setStyle(ButtonStyle.Success),
                                new ButtonBuilder()
                                    .setCustomId(`cancel_match_${matchId}`)
                                    .setLabel('Encerrar')
                                    .setStyle(ButtonStyle.Danger)
                            );
                        
                        await matchChannel.send({ content: '@here', embeds: [confirmEmbed], components: [confirmRow] });

                        // Remove a fila
                        delete dataHandler.get('queues')[queueId];
                        dataHandler.saveData();
                        
                        // Atualiza a mensagem da fila original (opcional: deletar ou desabilitar botões)
                        await interaction.message.edit({ content: 'Fila cheia! Partida iniciada em ' + matchChannel.toString(), embeds: [], components: [] });
                    }

                } 
                // Lógica de Saída
                else if (interaction.customId === 'leave_queue') {
                    const index = queueData.players.indexOf(userId);
                    if (index > -1) {
                        queueData.players.splice(index, 1);
                        dataHandler.set('queues', { ...dataHandler.get('queues'), [queueId]: queueData });
                        await interaction.editReply({ content: `✅ Você saiu da fila **${queueData.modalidade} ${queueData.tipo}**.` });
                        // Atualiza a embed (TODO: Refinar a atualização da embed)
                    } else {
                        await interaction.editReply({ content: 'Você não está nesta fila.' });
                    }
                }
            }

            // 3. Botões de Confirmação de Partida
            if (interaction.customId.startsWith('confirm_match_') || interaction.customId.startsWith('cancel_match_')) {
                await interaction.deferReply({ ephemeral: true });
                const matchId = interaction.customId.split('_')[2];
                const matchData = dataHandler.getMatch(matchId);

                if (!matchData || matchData.channelId !== interaction.channelId) {
                    return interaction.editReply({ content: '❌ Esta partida não está mais ativa ou você está no canal errado.' });
                }

                if (interaction.customId.startsWith('confirm_match_')) {
                    if (matchData.confirmed.includes(interaction.user.id)) {
                        return interaction.editReply({ content: 'Você já confirmou sua presença.' });
                    }

                    matchData.confirmed.push(interaction.user.id);
                    dataHandler.setMatch(matchId, matchData);

                    await interaction.editReply({ content: `✅ Você confirmou sua presença. (${matchData.confirmed.length}/${matchData.players.length})` });

                    // Verifica se todos confirmaram
                    if (matchData.confirmed.length === matchData.players.length) {
                        // Lógica de Pagamento (Pix)
                        // TODO: Implementar a lógica de atribuição de mediador e PIX
                        await interaction.followUp({ content: '🎉 Todos confirmaram! Iniciando processo de pagamento PIX (Lógica a ser implementada).', ephemeral: false });
                    }
                } else if (interaction.customId.startsWith('cancel_match_')) {
                    // Encerrar: Deleta o canal.
                    await interaction.channel.delete('Partida cancelada pelo jogador.');
                    dataHandler.deleteMatch(matchId);
                    await interaction.editReply({ content: '❌ Partida encerrada e canal deletado.' });
                }
            }
        }

        // --- Tratamento de Modal ---
        if (interaction.isModalSubmit()) {
            // TODO: Implementar a lógica de modais (ex: modal de análise)
        }
    },
};
