const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Usuario, Auditoria, TentativaConsulta } = require('../models');
exports.autenticar = async (req, res) => {
  const origem = 'login:' + crypto.createHmac('sha256', process.env.JWT_SECRET).update(req.ip).digest('hex');
  if ((await TentativaConsulta.findOne({ origem }))?.quantidade >= 5) return res.status(429).json({ message: 'Muitas tentativas. Aguarde alguns minutos.' });
  const u = await Usuario.findOne({ login: String(req.body.login) });
  if (!u || u.ativo === false || !await bcrypt.compare(String(req.body.senha), u.senhaHash)) {
    await TentativaConsulta.updateOne({ origem }, { $inc: { quantidade: 1 } }, { upsert: true });
    return res.status(401).json({ message: 'Login ou senha inválidos.' });
  }
  await Auditoria.create({ usuario: u.login, acao: 'login' });
  res.json({ perfil: u.perfil, token: jwt.sign({ login: u.login, v: u.versaoSessao || 0 }, process.env.JWT_SECRET, { expiresIn: '1h' }) });
};
exports.verificarPerfil = async (token) => {
  try {
    const { login, v } = jwt.verify(token, process.env.JWT_SECRET);
    const u = await Usuario.findOne({ login, ativo: { $ne: false } });
    return u && (u.versaoSessao || 0) === v ? u : null;
  } catch (e) { if (e.name.includes('Token') || e.name === 'NotBeforeError') return null; throw e; }
};
exports.encerrarSessao = async (req, res) => {
  await Usuario.updateOne({ login: req.user.login }, { $inc: { versaoSessao: 1 } });
  res.sendStatus(204);
};
