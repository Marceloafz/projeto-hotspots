require('dotenv').config();
const mongoose = require('mongoose'), bcrypt = require('bcryptjs');
const { Usuario, OrgaoDestino, Parametro } = require('./models');
(async () => {
  const senha = process.argv[2];
  if (!senha) throw new Error('Uso: npm run seed -- <senha-do-analista>');
  await mongoose.connect(process.env.MONGO_URI);
  await Usuario.updateOne({ login: 'analista' }, { $setOnInsert: { nome: 'Analista', perfil: 'analista', senhaHash: await bcrypt.hash(senha, 10) } }, { upsert: true });
  await Usuario.updateOne({ login: 'admin' }, { $setOnInsert: { nome: 'Administrador', perfil: 'admin', senhaHash: await bcrypt.hash(senha, 10) } }, { upsert: true });
  await Parametro.updateOne({}, { $setOnInsert: { municipio: 'Maceió', tipos: ['Agressão', 'Ameaça', 'Roubo ou furto', 'Violência doméstica', 'Outro'],
    bairros: ['Benedito Bentes', 'Centro', 'Cidade Universitária', 'Clima Bom', 'Farol', 'Jacintinho', 'Jatiúca', 'Ponta Verde', 'Tabuleiro do Martins', 'Trapiche da Barra'] } }, { upsert: true });
  for (const nome of ['Polícia Civil', 'Polícia Militar', 'Guarda Municipal']) await OrgaoDestino.updateOne({ nome }, { nome }, { upsert: true });
  await mongoose.disconnect();
})();
