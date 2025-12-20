// events/interactionCreate.js
// Manipulador de interações (botões, select menus, modais) para a lógica do bot.
const { Events, ChannelType, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const { isAnalyst, isBlacklisted } = require('../utils/Permissions');
const { setupQueueChannels, MODALIDADES } = require('../utils/QueueManager');
const { generatePixQrCode } = require('../utils/PixGenerator');
// Importa as funções de construção de Modal do comando /config
const { buildRolesModal, buildLogsModal, buildPricesModal, buildEmbedModal } = require('../commands/config'); 

module.exports = {
    name: Events.InteractionCreate,
    once: false,
    /**
     * Executa a lógica para qualquer interação criada (botões, menus, modais).
     * @param {Interaction} interaction - A interação recebida.
     * @param {Client} client - O cliente Discord.
     */
    async execute(interaction, client) {
        // --- Tratamento de Comandos de Barra (Já feito no index.js) ---
        if (interaction.isChatInputCommand()) return;

        const dataHandler = client.dataHandler;

        // --- Tratamento de Select Menu ---
        if (interaction.isStringSelectMenu()) {
            // Lógica para o Select Menu de configuração de filas
            if (interaction.customId === 'select_modalidade_fila') {
                await interaction.deferReply({ ephemeral: true });
                const modalidade = interaction.values[0];
                const categoryId = client.tempCategory; // Pega a categoria salva temporariamente

                if (!categoryId) {
                    return interaction.editReply({ content: '❌ Erro: A categoria não foi definida. Use o comando `/filas` novamente.' });
                }

                try {
                    // Cria os canais de texto e voz para a modalidade selecionada
                    const createdChannels = await setupQueueChannels(interaction.guild, categoryId, modalidade, dataHandler);
                    const channelList = createdChannels.map(c => `<#${c.id}>`).join(', ');
                    
                    await interaction.editReply({ 
                        content: `✅ Canais de fila para a modalidade **${modalidade}** criados com sucesso na categoria <#${categoryId}>:\n${channelList}`,
                        components: []
                    });
                    delete client.tempCategory; // Limpa o cache após o uso
                } catch (error) {
                    console.error('Erro ao configurar canais de fila:', error);
                    await interaction.editReply({ content: `❌ Ocorreu um erro ao configurar os canais: ${error.message}` });
                }
            }
        }

        // --- Tratamento de Botões ---
        if (interaction.isButton()) {
            // 1. Botões do Painel /config (Abre os Modals)
            if (interaction.customId.startsWith('config_')) {
                // Verifica a permissão de Analista/Admin
                if (!isAnalyst(interaction.member, dataHandler)) {
                    return interaction.reply({ content: 'Você não tem permissão para interagir com este painel.', ephemeral: true });
                }
                
                const config = dataHandler.getAll().config;
                let modal;

                // Usa as funções importadas do commands/config.js para construir o Modal
                switch (interaction.customId) {
                    case 'config_cargos':
                        modal = buildRolesModal(config.roles);
                        break;
                    case 'config_logs':
                        modal = buildLogsModal(config.logs);
                        break;
                    case 'config_valores':
                        modal = buildPricesModal();
                        break;
                    case 'config_mediador_embed':
                        modal = buildEmbedModal('modal_config_mediador_embed', '🎨 Embed do Painel de Mediador', config.mediatorEmbed);
                        break;
                    case 'config_match_embed':
                        modal = buildEmbedModal('modal_config_match_embed', '🎨 Embed de Partida', config.matchEmbed);
                        break;
                    case 'config_ticket_embed':
                        modal = buildEmbedModal('modal_config_ticket_embed', '🎫 Embed de Ticket', config.ticketEmbed);
                        break;
                    case 'config_ranking_embed':
                        modal = buildEmbedModal('modal_config_ranking_embed', '🏆 Embed de Ranking', config.rankingEmbed);
                        break;
                    default:
                        return interaction.reply({ content: 'Opção de configuração inválida.', ephemeral: true });
                }

                await interaction.showModal(modal);
                return;
            }

            // 2. Botões de Fila (Entrar/Sair)
            if (interaction.customId.startsWith('join_') || interaction.customId === 'leave_queue') {
                await interaction.deferReply({ ephemeral: true });
                const queueId = interaction.message.id; // ID da mensagem da embed de fila
                const userId = interaction.user.id;
                const queues = dataHandler.get('queues');
                const queueData = queues[queueId];

                if (!queueData) {
                    return interaction.editReply({ content: '❌ Esta fila não está mais ativa.' });
                }

                // Verifica se o usuário está na Blacklist
                if (isBlacklisted(interaction.member, dataHandler)) {
                    return interaction.editReply({ content: '🚫 Você está na Blacklist e não pode entrar em filas.' });
                }

                // Lógica de Entrada na Fila
                if (interaction.customId.startsWith('join_')) {
                    if (queueData.players.includes(userId)) {
                        return interaction.editReply({ content: 'Você já está nesta fila.' });
                    }

                    queueData.players.push(userId);
                    dataHandler.set('queues', { ...queues, [queueId]: queueData });
                    
                    // TODO: Refinar a atualização da embed para mostrar o @ do usuário
                    await interaction.editReply({ content: `✅ Você entrou na fila **${queueData.modalidade} ${queueData.tipo}**.` });

                    // Verifica se a fila encheu (Matchmaking)
                    if (queueData.players.length === queueData.maxPlayers) {
                        // Cria um Canal Privado (texto) para a partida
                        const matchChannel = await interaction.guild.channels.create({
                            name: `partida-${queueData.tipo}-${Date.now().toString().slice(-4)}`,
                            type: ChannelType.GuildText,
                            parent: interaction.channel.parentId,
                            permissionOverwrites: [
                                { id: interaction.guild.id, deny: ['ViewChannel'] }, // Ninguém vê por padrão
                                ...queueData.players.map(id => ({ id, allow: ['ViewChannel', 'SendMessages'] })) // Apenas jogadores veem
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

                        // Remove a fila dos dados
                        delete queues[queueId];
                        dataHandler.set('queues', queues);
                        
                        // Atualiza a mensagem da fila original
                        await interaction.message.edit({ content: 'Fila cheia! Partida iniciada em ' + matchChannel.toString(), embeds: interaction.message.embeds, components: [] });
                    }

                } 
                // Lógica de Saída da Fila
                else if (interaction.customId === 'leave_queue') {
                    const index = queueData.players.indexOf(userId);
                    if (index > -1) {
                        queueData.players.splice(index, 1);
                        dataHandler.set('queues', { ...queues, [queueId]: queueData });
                        await interaction.editReply({ content: `✅ Você saiu da fila **${queueData.modalidade} ${queueData.tipo}**.` });
                        // TODO: Refinar a atualização da embed para remover o @ do usuário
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

                // Lógica de Confirmação
                if (interaction.customId.startsWith('confirm_match_')) {
                    if (matchData.confirmed.includes(interaction.user.id)) {
                        return interaction.editReply({ content: 'Você já confirmou sua presença.' });
                    }

                    matchData.confirmed.push(interaction.user.id);
                    dataHandler.setMatch(matchId, matchData);

                    await interaction.editReply({ content: `✅ Você confirmou sua presença. (${matchData.confirmed.length}/${matchData.players.length})` });

                    // Verifica se todos confirmaram
                    if (matchData.confirmed.length === matchData.players.length) {
                        // Lógica de Pagamento (Pix) - Atribuição de Mediador e Geração de QR Code
                        // TODO: Implementar a lógica de atribuição de mediador e PIX
                        await interaction.followUp({ content: '🎉 Todos confirmaram! Iniciando processo de pagamento PIX (Lógica a ser implementada).', ephemeral: false });
                    }
                } 
                // Lógica de Cancelamento
                else if (interaction.customId.startsWith('cancel_match_')) {
                    // Encerrar: Deleta o canal.
                    await interaction.channel.delete('Partida cancelada pelo jogador.');
                    dataHandler.deleteMatch(matchId);
                    await interaction.editReply({ content: '❌ Partida encerrada e canal deletado.' });
                }
            }
        }

        // --- Tratamento de Modal ---
        if (interaction.isModalSubmit()) {
            await interaction.deferReply({ ephemeral: true });
            const dataHandler = client.dataHandler;
            const customId = interaction.customId;

            if (customId.startsWith('modal_config_')) {
                // Lógica de Configuração de Cargos
                if (customId === 'modal_config_cargos') {
                    const roles = {
                        analyst: interaction.fields.getTextInputValue('analyst_role_id') || null,
                        mediator: interaction.fields.getTextInputValue('mediator_role_id') || null,
                        support: interaction.fields.getTextInputValue('support_role_id') || null,
                        blacklist: interaction.fields.getTextInputValue('blacklist_role_id') || null,
                    };
                    dataHandler.setConfig('roles', roles);
                    await interaction.editReply({ content: '✅ Cargos configurados com sucesso!' });
                } 
                // Lógica de Configuração de Logs
                else if (customId === 'modal_config_logs') {
                    const logs = {
                        general: interaction.fields.getTextInputValue('general_log_id') || null,
                        matches: interaction.fields.getTextInputValue('matches_log_id') || null,
                        mediator: interaction.fields.getTextInputValue('mediator_log_id') || null,
                    };
                    dataHandler.setConfig('logs', logs);
                    await interaction.editReply({ content: '✅ Canais de Log configurados com sucesso!' });
                }
                // Lógica de Configuração de Valores
                else if (customId === 'modal_config_valores') {
                    const addPriceInput = interaction.fields.getTextInputValue('add_price');
                    const removePriceInput = interaction.fields.getTextInputValue('remove_price');
                    const clearPricesInput = interaction.fields.getTextInputValue('clear_prices');
                    let message = '';

                    // Limpar todos os valores
                    if (clearPricesInput.toUpperCase() === 'SIM') {
                        dataHandler.setConfig('prices', []);
                        message += '✅ Todos os valores de aposta foram limpos.\n';
                    }

                    // Adicionar novo valor
                    if (addPriceInput) {
                        const parts = addPriceInput.split(' ');
                        // Espera-se: [tipo] [modalidade] [preço]
                        if (parts.length === 3 && !isNaN(parseInt(parts[2]))) {
                            const [tipo, modalidade, price] = parts;
                            const newPrice = { tipo, modalidade, price: parseInt(price) };
                            const prices = dataHandler.getConfig('prices');
                            prices.push(newPrice);
                            dataHandler.setConfig('prices', prices);
                            message += `✅ Valor ${tipo} ${modalidade} (${price} Coins) adicionado.\n`;
                        } else {
                            message += '❌ Formato de adição de valor inválido. Use: 1v1 Mobile 100\n';
                        }
                    }

                    // Remover valor
                    if (removePriceInput) {
                        const parts = removePriceInput.split(' ');
                        // Espera-se: [tipo] [modalidade]
                        if (parts.length === 2) {
                            const [tipo, modalidade] = parts;
                            let prices = dataHandler.getConfig('prices');
                            const initialLength = prices.length;
                            // Filtra removendo o valor correspondente
                            prices = prices.filter(p => !(p.tipo === tipo && p.modalidade === modalidade));
                            dataHandler.setConfig('prices', prices);
                            if (prices.length < initialLength) {
                                message += `✅ Valor ${tipo} ${modalidade} removido.\n`;
                            } else {
                                message += `⚠️ Valor ${tipo} ${modalidade} não encontrado para remoção.\n`;
                            }
                        } else {
                            message += '❌ Formato de remoção de valor inválido. Use: 1v1 Mobile\n';
                        }
                    }

                    await interaction.editReply({ content: message || '⚠️ Nenhuma alteração de valor foi feita.' });
                }
                // Lógica de Configuração de Embeds
                else if (customId.endsWith('_embed')) {
                    const embedKey = customId.replace('modal_config_', '');
                    const currentEmbed = dataHandler.getConfig(embedKey);
                    
                    const newEmbed = {
                        ...currentEmbed,
                        title: interaction.fields.getTextInputValue('embed_title') || currentEmbed.title,
                        description: interaction.fields.getTextInputValue('embed_description') || currentEmbed.description,
                        color: interaction.fields.getTextInputValue('embed_color') || currentEmbed.color,
                        // Expansão futura: footer, imagem, etc.
                    };

                    dataHandler.setConfig(embedKey, newEmbed);
                    await interaction.editReply({ content: `✅ Embed **${embedKey}** configurada com sucesso!` });
                }
            }
            // TODO: Adicionar lógica para modal de análise
        }
    },
};
