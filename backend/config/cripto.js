const crypto = require('crypto');
const chave = () => {
  if (!process.env.DATA_KEY) throw new Error('Defina DATA_KEY no .env');
  return crypto.createHash('sha256').update(process.env.DATA_KEY).digest();
};
exports.cifrar = (texto) => {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', chave(), iv);
  const dado = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), dado]).toString('base64');
};
exports.decifrar = (valor) => {
  const b = Buffer.from(valor, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', chave(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
};
