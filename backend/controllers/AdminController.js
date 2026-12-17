const bcrypt = require('bcryptjs');
const { Parametro, Usuario, OrgaoDestino, Auditoria } = require('../models');
const lista = (t) => String(t || '').split('\n').map((s) => s.trim()).filter(Boolean);
exports.parametros = async (req, res) => res.json(await Parametro.findOne() || { tipos: [], bairros: [] });
exports.salvarParametros = async (req, res) => {
  const { municipio, tipos, bairros } = req.body;
  await Parametro.updateOne({}, { municipio, tipos: lista(tipos), bairros: lista(bairros) }, { upsert: true });
  res.json({ ok: true });
};
exports.usuarios = async (req, res) => res.json(await Usuario.find().select('-senhaHash'));
exports.salvarUsuario = async (req, res) => {
  const { nome, login, senha, perfil, ativo } = req.body;
  if (String(login) === req.user.login && (String(ativo) === 'false' || (perfil && perfil !== 'admin'))) return res.status(400).json({ message: 'Você não pode desativar nem rebaixar a si mesmo.' });
  if (!senha && !await Usuario.exists({ login: String(login) })) return res.status(400).json({ message: 'Informe a senha do novo usuário.' });
  await Usuario.updateOne({ login: String(login) }, { nome, perfil, ...(ativo !== undefined && { ativo: String(ativo) === 'true' }), ...(senha && { senhaHash: await bcrypt.hash(senha, 10) }) }, { upsert: true, runValidators: true });
  res.json({ ok: true });
};
exports.salvarOrgao = async (req, res) => {
  await OrgaoDestino.updateOne({ nome: String(req.body.nome) }, req.body.ativo === undefined ? {} : { ativo: String(req.body.ativo) === 'true' }, { upsert: true });
  res.json({ ok: true });
};
exports.auditoria = async (req, res) => res.json(await Auditoria.find().sort('-dataHora').limit(100));
