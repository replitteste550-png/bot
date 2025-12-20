// utils/DataHandler.js
// Módulo responsável por gerenciar a persistência de dados do bot usando um arquivo JSON local.
const fs = require('fs');
const path = require('path');

/**
 * Classe para manipulação de dados persistentes.
 * Simula um banco de dados simples, garantindo que os dados sejam carregados e salvos de forma síncrona.
 */
class DataHandler {
    /**
     * Construtor do DataHandler.
     * @param {string} filePath - O caminho absoluto para o arquivo JSON de dados.
     */
    constructor(filePath) {
        this.filePath = path.resolve(filePath);
        this.data = this.loadData();
    }

    /**
     * Carrega os dados do arquivo JSON.
     * Se o arquivo não existir, cria um novo com a estrutura inicial.
     * @returns {object} - O objeto de dados carregado.
     */
    loadData() {
        try {
            const data = fs.readFileSync(this.filePath, 'utf8');
            return JSON.parse(data);
        } catch (error) {
            // Se o arquivo não for encontrado (primeira execução), cria a estrutura inicial
            if (error.code === 'ENOENT') {
                console.warn(`Arquivo de dados não encontrado em ${this.filePath}. Criando um novo.`);
                // Estrutura inicial robusta para evitar erros de referência
                const initialData = {
                    config: {
                        prices: [], // { tipo: '1v1', modalidade: 'Mobile', price: 100 } - Valores de aposta
                        roles: { analyst: null, mediator: null, support: null, blacklist: null }, // IDs de cargos
                        logs: { general: null, matches: null, mediator: null }, // IDs de canais de log
                        mediatorEmbed: {}, // Configuração da embed do painel de mediador
                        matchEmbed: {}, // Configuração da embed de partida
                        ticketEmbed: {}, // Configuração da embed de ticket
                        rankingEmbed: {} // Configuração da embed de ranking
                    },
                    users: {}, // { userId: { wins: 0, losses: 0, coins: 0, pixKey: null, isBlacklisted: false } } - Dados dos jogadores
                    queues: {}, // { messageId: { players: [], modalidade: 'Mobile', tipo: '1v1', maxPlayers: 2 } } - Filas ativas
                    matches: {} // { matchChannelId: { players: [], mediatorId: 'id', status: 'pending', channelId: 'id', pixKey: 'key' } } - Partidas em andamento
                };
                this.saveData(initialData);
                return initialData;
            }
            console.error('Erro ao carregar dados:', error);
            return {}; // Retorna objeto vazio em caso de erro de parsing
        }
    }

    /**
     * Salva os dados atuais no arquivo JSON.
     * @param {object} [data=this.data] - O objeto de dados a ser salvo.
     */
    saveData(data = this.data) {
        try {
            // Salva o JSON formatado (indentação 4) para facilitar a leitura manual
            fs.writeFileSync(this.filePath, JSON.stringify(data, null, 4), 'utf8');
            this.data = data; // Garante que a instância interna esteja atualizada
        } catch (error) {
            console.error('Erro ao salvar dados:', error);
        }
    }

    /**
     * Obtém todos os dados do bot.
     * @returns {object}
     */
    getAll() {
        return this.data;
    }

    /**
     * Obtém um valor de nível superior por chave (ex: 'users', 'config').
     * @param {string} key - A chave de nível superior.
     * @returns {*}
     */
    get(key) {
        return this.data[key];
    }

    /**
     * Define um valor de nível superior por chave e salva.
     * @param {string} key - A chave de nível superior.
     * @param {*} value - O valor a ser definido.
     */
    set(key, value) {
        this.data[key] = value;
        this.saveData();
    }

    // --- Métodos Específicos para Usuários ---

    /**
     * Obtém os dados de um usuário. Cria um perfil padrão se não existir.
     * @param {string} userId - O ID do usuário.
     * @returns {object} - Os dados do usuário.
     */
    getUser(userId) {
        if (!this.data.users[userId]) {
            // Cria um perfil padrão se não existir
            this.data.users[userId] = {
                wins: 0,
                losses: 0,
                coins: 0,
                pixKey: null,
                isBlacklisted: false
            };
            this.saveData();
        }
        return this.data.users[userId];
    }

    /**
     * Atualiza os dados de um usuário com as novas informações.
     * @param {string} userId - O ID do usuário.
     * @param {object} updates - As propriedades a serem atualizadas.
     * @returns {object} - Os dados do usuário atualizados.
     */
    updateUser(userId, updates) {
        const user = this.getUser(userId);
        this.data.users[userId] = { ...user, ...updates };
        this.saveData();
        return this.data.users[userId];
    }

    // --- Métodos Específicos para Configuração ---

    /**
     * Obtém uma configuração específica.
     * @param {string} key - A chave da configuração (ex: 'roles', 'logs').
     * @returns {*}
     */
    getConfig(key) {
        return this.data.config[key];
    }

    /**
     * Define uma configuração específica e salva.
     * @param {string} key - A chave da configuração.
     * @param {*} value - O valor a ser definido.
     */
    setConfig(key, value) {
        this.data.config[key] = value;
        this.saveData();
    }

    // --- Métodos Específicos para Partidas ---

    /**
     * Obtém os dados de uma partida em andamento.
     * @param {string} matchId - O ID da partida (geralmente o ID do canal).
     * @returns {object | undefined}
     */
    getMatch(matchId) {
        return this.data.matches[matchId];
    }

    /**
     * Define ou atualiza os dados de uma partida.
     * @param {string} matchId - O ID da partida.
     * @param {object} matchData - Os dados da partida.
     */
    setMatch(matchId, matchData) {
        this.data.matches[matchId] = matchData;
        this.saveData();
    }

    /**
     * Deleta uma partida dos dados.
     * @param {string} matchId - O ID da partida.
     */
    deleteMatch(matchId) {
        delete this.data.matches[matchId];
        this.saveData();
    }
}

module.exports = DataHandler;
