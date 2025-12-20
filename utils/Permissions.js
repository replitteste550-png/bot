// utils/Permissions.js
const { PermissionFlagsBits } = require('discord.js');

/**
 * Verifica se o membro tem a permissão necessária com base nos cargos configurados.
 * @param {GuildMember} member - O membro a ser verificado.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @param {string} requiredRoleKey - A chave do cargo necessário ('analyst', 'mediator', 'support', 'blacklist').
 * @returns {boolean}
 */
function hasRole(member, dataHandler, requiredRoleKey) {
    const configRoles = dataHandler.getConfig('roles');
    const roleId = configRoles[requiredRoleKey];

    if (!roleId) {
        // Se o cargo não estiver configurado, apenas o administrador pode prosseguir
        return member.permissions.has(PermissionFlagsBits.Administrator);
    }

    return member.roles.cache.has(roleId);
}

/**
 * Verifica se o membro é um Analista (SS) ou Administrador.
 * @param {GuildMember} member - O membro a ser verificado.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @returns {boolean}
 */
function isAnalyst(member, dataHandler) {
    return member.permissions.has(PermissionFlagsBits.Administrator) || hasRole(member, dataHandler, 'analyst');
}

/**
 * Verifica se o membro é um Mediador ou Analista.
 * @param {GuildMember} member - O membro a ser verificado.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @returns {boolean}
 */
function isMediatorOrAnalyst(member, dataHandler) {
    return isAnalyst(member, dataHandler) || hasRole(member, dataHandler, 'mediator');
}

/**
 * Verifica se o membro está na Blacklist.
 * @param {GuildMember} member - O membro a ser verificado.
 * @param {DataHandler} dataHandler - O manipulador de dados.
 * @returns {boolean}
 */
function isBlacklisted(member, dataHandler) {
    const user = dataHandler.getUser(member.id);
    return user.isBlacklisted || hasRole(member, dataHandler, 'blacklist');
}

module.exports = {
    hasRole,
    isAnalyst,
    isMediatorOrAnalyst,
    isBlacklisted
};
