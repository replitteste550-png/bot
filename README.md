# Bot de Gerenciamento de Partidas Competitivas (Free Fire Wagers)

Este é um Bot de Discord robusto, desenvolvido em Node.js com `discord.js` v14, focado no gerenciamento de partidas competitivas de Free Fire com sistema de apostas (Wagers).

## Estrutura do Projeto

O projeto segue uma estrutura modular para facilitar a manutenção e escalabilidade:

\`\`\`
discord-ff-wager-bot/
├── commands/             # Comandos de barra (Slash Commands)
│   ├── black.js
│   ├── config.js
│   ├── filas.js
│   ├── id.js
│   ├── perfil.js (substitui o .p)
│   ├── ping.js
│   └── vencedor.js
├── data/                 # Arquivos de dados persistentes (JSON local)
│   └── data.json
├── events/               # Manipuladores de eventos do Discord
│   ├── interactionCreate.js
│   └── ready.js
├── utils/                # Módulos de utilidade e lógica de negócio
│   ├── DataHandler.js
│   ├── EmbedBuilder.js
│   ├── Permissions.js
│   ├── PixGenerator.js
│   └── QueueManager.js
├── .env.example          # Exemplo de arquivo de configuração de ambiente
├── index.js              # Arquivo principal do bot
└── package.json          # Metadados e dependências do projeto
\`\`\`

## Configuração e Instalação

### 1. Pré-requisitos

*   Node.js (versão 18+)
*   Conta de Bot Discord e Token
*   ID do Cliente (Application ID)
*   ID do Servidor (Guild ID)

### 2. Instalação de Dependências

Navegue até a pasta do projeto e instale as dependências:

\`\`\`bash
cd discord-ff-wager-bot
npm install
\`\`\`

### 3. Configuração do Ambiente

Crie um arquivo chamado `.env` na raiz do projeto, baseado no `.env.example`, e preencha com suas credenciais:

\`\`\`
# .env
DISCORD_TOKEN=SEU_TOKEN_AQUI
CLIENT_ID=SEU_CLIENT_ID_AQUI
GUILD_ID=SEU_GUILD_ID_AQUI
DATA_FILE_PATH=./data/data.json
\`\`\`

### 4. Registro dos Comandos de Barra

Execute o script de deploy para registrar os comandos de barra (`/`) no seu servidor:

\`\`\`bash
npm run deploy
\`\`\`

### 5. Inicialização do Bot

Inicie o bot com o comando:

\`\`\`bash
node index.js
\`\`\`

## Comandos Principais

| Comando | Descrição | Permissão |
| :--- | :--- | :--- |
| `/config` | Painel administrativo para configurar cargos, logs, embeds e valores. | Analista / Admin |
| `/pix` | Registra a chave PIX do Mediador. | Mediador |
| `/black` | Adiciona ou remove usuários da Blacklist. | Analista / Mediador |
| `/perfil` | Exibe o perfil competitivo do usuário (Vitórias, Derrotas, Coins). | Todos |
| `/filas` | Inicia o setup de canais de fila em uma categoria. | Analista / Admin |
| `/vencedor` | Registra o resultado de uma partida. | Mediador |
| `/id` | Envia o ID e Senha da sala no canal da partida. | Mediador |

## Lógica de Partidas (Fluxo Simplificado)

1.  **Setup:** Um Analista usa `/filas` para configurar os canais de fila em uma categoria.
2.  **Fila:** Jogadores usam os botões nas embeds de fila para entrar.
3.  **Matchmaking:** Quando a fila enche, um canal de texto privado é criado para a partida.
4.  **Confirmação:** Os jogadores devem clicar em "Confirmar" no canal privado.
5.  **Pagamento (PIX):** Após a confirmação de todos, o bot inicia o processo de pagamento (requer que o Mediador tenha registrado o PIX).
6.  **Partida:** O Mediador usa `/id` para enviar os dados da sala.
7.  **Resultado:** O Mediador usa `/vencedor` para registrar o resultado e atualizar os perfis.

## Robustez e Tratamento de Erros

O código inclui:
*   Tratamento de exceções e rejeições de promessas não tratadas (`unhandledRejection`, `uncaughtException`) no `index.js`.
*   Verificações de permissão e existência de dados em todos os comandos e interações.
*   Uso de um `DataHandler` robusto para garantir a persistência e integridade dos dados JSON.
*   Uso de `deferReply` e `editReply` para garantir que as interações sejam respondidas a tempo.
*   Estrutura modular para isolar falhas.

**Nota sobre o comando `.p`:** O `discord.js` v14 foca em comandos de barra (`/`). O comando `.p @usuario` foi implementado como `/perfil @usuario` para seguir as melhores práticas da API moderna do Discord.
