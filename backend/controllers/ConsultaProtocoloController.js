const crypto = require('crypto');
const { Denuncia, TentativaConsulta } = require('../models');
const validarFormato = (p) => /^HS-[0-9A-F]{12}$/.test(p);
const montarResposta = (d) => ({ situacao: d.situacao, tipoOcorrencia: d.tipoOcorrencia, atualizadaEm: d.updatedAt, justificativa: d.justificativaDescarte });
// Conta só as falhas; na quinta, bloqueia a origem (IP em hash) por 15 minutos
async function limitarTentativas(origem) {
  const t = await TentativaConsulta.findOneAndUpdate({ origem }, { $inc: { quantidade: 1 } }, { upsert: true, new: true });
  if (t.quantidade >= 5) await t.updateOne({ bloqueadoAte: new Date(Date.now() + 9e5), criadoEm: new Date() });
}
exports.consultarPorProtocolo = async (req, res) => {
  const origem = crypto.createHmac('sha256', process.env.JWT_SECRET).update(req.ip).digest('hex');
  if ((await TentativaConsulta.findOne({ origem }))?.bloqueadoAte > Date.now()) return res.status(429).json({ message: 'Muitas tentativas. Aguarde alguns minutos.' });
  const p = req.params.protocolo.trim().toUpperCase();
  const d = validarFormato(p) && await Denuncia.findOne({ protocolo: p });
  if (d) return res.json(montarResposta(d));
  await limitarTentativas(origem);
  res.status(validarFormato(p) ? 404 : 400).json({ message: validarFormato(p) ? 'Não há denúncia com esse protocolo.' : 'Protocolo inválido.' });
};
