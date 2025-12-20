// commands/pix.js
const { SlashCommandBuilder } = require('discord.js');
const { hasRole } = require('../utils/Permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('pix')
        .setDescription('Registra ou atualiza sua chave PIX no sistema.')
        .addStringOption(option =>
            option.setName('chave')
                .setDescription('Sua chave PIX (e-mail, telefone, CPF/CNPJ ou chave aleatória)')
                .setRequired(true)),
    
    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: true });
        const pixKey = interaction.options.getString('chave');
        const userId = interaction.user.id;
        const dataHandler = client.dataHandler;

        // 1. Uso obrigatório para Mediadores.
        if (!hasRole(interaction.member, dataHandler, 'mediator')) {
            return interaction.editReply({ content: 'Este comando é restrito a usuários com o cargo de Mediador.' });
        }

        // 2. Registra a chave PIX do mediador no banco de dados.
        try {
            dataHandler.updateUser(userId, { pixKey: pixKey });
            
            await interaction.editReply({ 
                content: `✅ Sua chave PIX foi registrada/atualizada com sucesso para: \`${pixKey}\`` 
            });
        } catch (error) {
            console.error(`Erro ao registrar PIX para o usuário ${userId}:`, error);
            await interaction.editReply({ 
                content: '❌ Ocorreu um erro ao tentar registrar sua chave PIX. Tente novamente mais tarde.' 
            });
        }
    },
};
