const { OrgaoDestino, Encaminhamento, HistoricoAcao } = require('../models');
const { alterar } = require('./TriagemController');
exports.listarOrgaos = async (req, res) => res.json(await OrgaoDestino.find({ ativo: true }));
const enviar = (de, verbo) => async (req, res) => {
  const orgao = await OrgaoDestino.findOne({ nome: String(req.body.orgao), ativo: true });
  if (!orgao) return res.status(400).json({ message: 'Escolha um órgão cadastrado.' });
  return alterar(req, res, [de], { situacao: 'Encaminhada' }, `${verbo}: ${orgao.nome}`,
    (denuncia, session) => Encaminhamento.create([{ denuncia, orgao: orgao._id, observacao: req.body.observacao }], { session }));
};
exports.encaminhar = enviar('Em triagem', 'Encaminhada');
exports.reencaminhar = enviar('Encaminhada', 'Reencaminhada');
exports.registrarConclusao = (req, res) =>
  alterar(req, res, ['Encaminhada'], { situacao: 'Concluída', resultadoConclusao: req.body.observacao }, 'Concluída');
exports.consultarHistorico = async (req, res) => res.json(await HistoricoAcao.find({ denuncia: req.params.id }).sort('dataHora'));
