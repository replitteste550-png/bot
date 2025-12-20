// utils/Permissions.js
// Módulo responsável por gerenciar e verificar as permissões baseadas nos cargos configurados no bot.
const { PermissionFlagsBits } = require('discord.js');

/**
 * Verifica se o membro tem a permissão necessária com base nos cargos configurados.
 * @param {GuildMember} member - O membro a ser verificado.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @param {string} requiredRoleKey - A chave do cargo necessário ('analyst', 'mediator', 'support', 'blacklist').
 * @returns {boolean} - Retorna true se o membro tiver o cargo ou for Administrador (se o cargo não estiver configurado).
 */
function hasRole(member, dataHandler, requiredRoleKey) {
    const configRoles = dataHandler.getConfig('roles');
    const roleId = configRoles[requiredRoleKey];

    if (!roleId) {
        // Se o cargo não estiver configurado, apenas o administrador pode prosseguir
        return member.permissions.has(PermissionFlagsBits.Administrator);
    }

    // Verifica se o membro possui o cargo configurado
    return member.roles.cache.has(roleId);
}

/**
 * Verifica se o membro é um Analista (SS) ou Administrador.
 * Analista é o nível mais alto de permissão do bot.
 * @param {GuildMember} member - O membro a ser verificado.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @returns {boolean}
 */
function isAnalyst(member, dataHandler) {
    return member.permissions.has(PermissionFlagsBits.Administrator) || hasRole(member, dataHandler, 'analyst');
}

/**
 * Verifica se o membro é um Mediador ou Analista.
 * Usado para comandos que exigem um nível de moderação (ex: /black).
 * @param {GuildMember} member - O membro a ser verificado.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @returns {boolean}
 */
function isMediatorOrAnalyst(member, dataHandler) {
    return isAnalyst(member, dataHandler) || hasRole(member, dataHandler, 'mediator');
}

/**
 * Verifica se o membro está na Blacklist (seja pelo cargo ou pelo registro no banco de dados).
 * @param {GuildMember} member - O membro a ser verificado.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @returns {boolean}
 */
function isBlacklisted(member, dataHandler) {
    // Verifica o status no banco de dados
    const user = dataHandler.getUser(member.id);
    // Verifica se tem o cargo de Blacklist configurado
    return user.isBlacklisted || hasRole(member, dataHandler, 'blacklist');
}

module.exports = {
    hasRole,
    isAnalyst,
    isMediatorOrAnalyst,
    isBlacklisted
};
