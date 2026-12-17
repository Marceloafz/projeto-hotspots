const mongoose = require('mongoose');
const { Denuncia, Localizacao, Anexo, HistoricoAcao, Parametro } = require('../models');
const { decifrar } = require('../config/cripto');
const { armazenamento } = require('../adapters');
const buscar = (id) => Denuncia.findById(id).populate(['denunciante', 'localizacao', 'anexos', 'historico', { path: 'encaminhamentos', populate: 'orgao' }]);
const expor = (d) => {
  const o = d.toObject();
  if (o.denunciante) o.denunciante = { nome: decifrar(o.denunciante.nome), contato: decifrar(o.denunciante.contato) };
  o.anexos = o.anexos.map((a) => ({ ...a, url: armazenamento.obterUrl(a.arquivo) }));
  return o;
};
exports.listarDenuncias = async (req, res) => {
  const q = req.query, filtro = {};
  for (const c of ['situacao', 'tipoOcorrencia', 'prioridade']) if (q[c]) filtro[c] = String(q[c]);
  if (q.bairro) filtro._id = { $in: await Localizacao.distinct('denuncia', { bairro: String(q.bairro) }) };
  if (q.de || q.ate) filtro.createdAt = { ...(q.de && { $gte: new Date(`${q.de}T00:00:00-03:00`) }), ...(q.ate && { $lte: new Date(`${q.ate}T23:59:59-03:00`) }) };
  res.json(await Denuncia.find(filtro).select('protocolo tipoOcorrencia situacao prioridade createdAt').populate('localizacao', 'bairro denuncia')
    .sort('-createdAt').skip((Math.max(1, parseInt(q.pagina) || 1) - 1) * 50).limit(50));
};
exports.obterDenuncia = async (req, res) => {
  const d = await buscar(req.params.id);
  d ? res.json(expor(d)) : res.sendStatus(404);
};
exports.anexo = async (req, res) => {
  if (!await Anexo.exists({ arquivo: req.params.arquivo })) return res.sendStatus(404);
  res.attachment(req.params.arquivo);
  armazenamento.abrir(req.params.arquivo).on('error', () => res.destroy()).pipe(res);
};
const registrarHistorico = (denuncia, acao, usuario, observacao, session) => HistoricoAcao.create([{ denuncia, acao, usuario, observacao }], { session });
// Transação: situação, histórico e encaminhamento são gravados juntos ou nada muda
async function alterar(req, res, de, set, acao, extra) {
  let ok;
  await mongoose.connection.transaction(async (session) => {
    ok = await Denuncia.findOneAndUpdate({ _id: req.params.id, versao: req.body.versao, situacao: { $in: de } }, { $set: set, $inc: { versao: 1 } }, { session });
    if (!ok) return;
    await registrarHistorico(ok._id, acao, req.user.login, req.body.observacao, session);
    if (extra) await extra(ok._id, session);
  });
  ok ? res.json(expor(await buscar(req.params.id))) : res.status(409).json({ message: 'Ação não permitida ou denúncia alterada por outro analista. Reabra.' });
}
exports.classificar = async (req, res) => {
  const { tipoOcorrencia, gravidade, prioridade } = req.body;
  if (!tipoOcorrencia || !gravidade || !prioridade) return res.status(400).json({ message: 'Informe tipo, gravidade e prioridade.' });
  if (!['Baixa', 'Média', 'Alta'].includes(gravidade) || !['Baixa', 'Média', 'Alta'].includes(prioridade))
    return res.status(400).json({ message: 'Gravidade ou prioridade inválida.' });
  if (!await Parametro.exists({ tipos: tipoOcorrencia })) return res.status(400).json({ message: 'Tipo de ocorrência inválido.' });
  return alterar(req, res, ['Recebida', 'Em triagem'], { tipoOcorrencia, gravidade, prioridade, situacao: 'Em triagem' }, 'Classificada');
};
exports.descartar = (req, res) => req.body.observacao?.trim()
  ? alterar(req, res, ['Recebida', 'Em triagem'], { situacao: 'Descartada', justificativaDescarte: req.body.observacao }, 'Descartada')
  : res.status(400).json({ message: 'O descarte exige justificativa.' });
exports.alterar = alterar;
