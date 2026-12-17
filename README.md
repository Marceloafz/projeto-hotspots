# Hotspots

Plataforma de denúncias de violência em Maceió (AV2). Equipe: Marcelo Feitoza e Arthur Jonatha.
Baseada no SafeCity, de zhoda-lii, AronLimos e kianaaxd.

## Como rodar
1. MongoDB em modo *replica set* (Atlas e Docker Compose já são) e `backend/.env` com `MONGO_URI` (ex.: banco `hotspots`), `JWT_SECRET` e `DATA_KEY`. Copie `backend/.env.example` para `backend/.env` e substitua os valores de exemplo por segredos aleatórios. Guarde a `DATA_KEY`: sem ela não há como ler os dados pessoais cifrados.
2. `cd backend && npm ci && npm run seed -- SUA_SENHA && npm start`
3. Em outro terminal: `cd frontend && npm ci && npm start`

Para subir a versão completa com Docker Compose, copie `.env.example` para `.env`, troque os três valores e execute `docker compose up --build`. A API só começa a aceitar requisições depois de conectar ao MongoDB.

Logins: `analista` e `admin`, ambos com a senha definida no passo 2. Para a demonstração acadêmica local, o `.env.example` usa `hotspots123`; utilize apenas dados fictícios.

## Operação
- Produção: servir somente por HTTPS.
- Backup diário: `mongodump` do banco (inclui os anexos).

## Testes
Com um MongoDB em `127.0.0.1:27017` (ou outro em `TEST_MONGO_URI`), rode `cd backend && npm test`. O banco indicado é **apagado**: use um só para testes.
