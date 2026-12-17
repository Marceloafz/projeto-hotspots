require('dotenv').config();
const express = require('express'), cors = require('cors');
require('express-async-errors');
const app = express();
app.use(cors(), express.json());
// só confia em X-Forwarded-For quando há proxy declarado
app.set('trust proxy', Number(process.env.TRUST_PROXY || 0));
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); next(); });
app.use('/api', require('./routes'));
// Em produção o mesmo container entrega o React
const site = require('path').join(__dirname, 'public');
app.use(express.static(site));
app.get(/^(?!\/api).*/, (req, res) => res.sendFile(require('path').join(site, 'index.html')));
app.use((err, req, res, next) => {
  const status = err.status || (err.name === 'MulterError' || err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500);
  if (status === 500) console.error(err.message);
  res.status(status).json({ message: status === 500 ? 'Falha no servidor. Tente novamente.' : err.status ? err.message : err.name === 'MulterError' ? 'Anexo acima do limite (5 arquivos de 10 MB).' : 'Dados inválidos.' });
});
require('./config/db')().then(() => {
  app.listen(process.env.PORT || 5000, () => console.log('Hotspots API no ar'));
});
