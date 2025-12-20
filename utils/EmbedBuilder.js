// utils/EmbedBuilder.js
const { EmbedBuilder } = require('discord.js');

/**
 * Constrói e personaliza uma Embed do Discord.
 * @param {object} embedConfig - Objeto de configuração da embed (título, descrição, cor, etc.).
 * @param {object} variables - Variáveis de substituição (MODALIDADE, TIPO, PREÇO).
 * @returns {EmbedBuilder}
 */
function buildCustomEmbed(embedConfig, variables = {}) {
    const embed = new EmbedBuilder();

    // Função para substituir variáveis no texto
    const replaceVariables = (text) => {
        if (!text) return text;
        let newText = text;
        for (const [key, value] of Object.entries(variables)) {
            const placeholder = new RegExp(`{{${key}}}`, 'g');
            newText = newText.replace(placeholder, value);
        }
        return newText;
    };

    if (embedConfig.title) {
        embed.setTitle(replaceVariables(embedConfig.title));
    }

    if (embedConfig.description) {
        embed.setDescription(replaceVariables(embedConfig.description));
    }

    if (embedConfig.color) {
        embed.setColor(embedConfig.color);
    }

    if (embedConfig.footer) {
        embed.setFooter({ text: replaceVariables(embedConfig.footer) });
    }

    if (embedConfig.image) {
        embed.setImage(embedConfig.image);
    }

    if (embedConfig.thumbnail) {
        embed.setThumbnail(embedConfig.thumbnail);
    }

    if (embedConfig.fields && Array.isArray(embedConfig.fields)) {
        embed.addFields(embedConfig.fields.map(field => ({
            name: replaceVariables(field.name),
            value: replaceVariables(field.value),
            inline: field.inline || false
        })));
    }

    return embed;
}

module.exports = { buildCustomEmbed };
