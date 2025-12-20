// utils/DataHandler.js
const fs = require('fs');
const path = require('path');

class DataHandler {
    constructor(filePath) {
        this.filePath = path.resolve(filePath);
        this.data = this.loadData();
    }

    // Carrega os dados do arquivo JSON
    loadData() {
        try {
            const data = fs.readFileSync(this.filePath, 'utf8');
            return JSON.parse(data);
        } catch (error) {
            if (error.code === 'ENOENT') {
                console.warn(`Arquivo de dados não encontrado em ${this.filePath}. Criando um novo.`);
                // Estrutura inicial robusta
                const initialData = {
                    config: {
                        prices: [], // { type: '1v1', price: 100 }
                        roles: {}, // { analyst: 'id', mediator: 'id', ... }
                        logs: {}, // { general: 'id', matches: 'id', ... }
                        mediatorEmbed: {},
                        matchEmbed: {},
                        ticketEmbed: {},
                        rankingEmbed: {}
                    },
                    users: {}, // { userId: { wins: 0, losses: 0, coins: 0, pixKey: null, isBlacklisted: false } }
                    queues: {}, // { queueId: { type: '1v1', mode: 'Mobile', players: ['userId1', 'userId2'] } }
                    matches: {} // { matchId: { players: [], mediatorId: 'id', status: 'pending', channelId: 'id', pixKey: 'key' } }
                };
                this.saveData(initialData);
                return initialData;
            }
            console.error('Erro ao carregar dados:', error);
            return {}; // Retorna objeto vazio em caso de erro de parsing
        }
    }

    // Salva os dados no arquivo JSON
    saveData(data = this.data) {
        try {
            fs.writeFileSync(this.filePath, JSON.stringify(data, null, 4), 'utf8');
            this.data = data; // Atualiza a instância com os dados salvos
        } catch (error) {
            console.error('Erro ao salvar dados:', error);
        }
    }

    // Obtém todos os dados
    getAll() {
        return this.data;
    }

    // Obtém um valor por chave
    get(key) {
        return this.data[key];
    }

    // Define um valor por chave
    set(key, value) {
        this.data[key] = value;
        this.saveData();
    }

    // --- Métodos Específicos para Usuários ---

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

    updateUser(userId, updates) {
        const user = this.getUser(userId);
        this.data.users[userId] = { ...user, ...updates };
        this.saveData();
        return this.data.users[userId];
    }

    // --- Métodos Específicos para Configuração ---

    getConfig(key) {
        return this.data.config[key];
    }

    setConfig(key, value) {
        this.data.config[key] = value;
        this.saveData();
    }

    // --- Métodos Específicos para Partidas ---

    getMatch(matchId) {
        return this.data.matches[matchId];
    }

    setMatch(matchId, matchData) {
        this.data.matches[matchId] = matchData;
        this.saveData();
    }

    deleteMatch(matchId) {
        delete this.data.matches[matchId];
        this.saveData();
    }
}

module.exports = DataHandler;
