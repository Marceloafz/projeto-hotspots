const { Schema, model } = require('mongoose');
const SITUACOES = ['Recebida', 'Em triagem', 'Encaminhada', 'Concluída', 'Descartada'];
const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m, required: true, index: true });
const filha = (campos) => new Schema({ denuncia: ref('Denuncia'), ...campos });
const Denuncia = new Schema({
  protocolo: { type: String, unique: true, required: true },
  anonima: Boolean, tipoOcorrencia: String, descricao: String, dataHoraOcorrencia: Date,
  situacao: { type: String, enum: SITUACOES, default: 'Recebida' },
  gravidade: String, prioridade: String, justificativaDescarte: String, resultadoConclusao: String,
}, { timestamps: true, versionKey: 'versao', toJSON: { virtuals: true }, toObject: { virtuals: true } });
for (const [campo, m, justOne = false] of [['denunciante', 'Denunciante', true], ['localizacao', 'Localizacao', true], ['anexos', 'Anexo'], ['historico', 'HistoricoAcao'], ['encaminhamentos', 'Encaminhamento']])
  Denuncia.virtual(campo, { ref: m, localField: '_id', foreignField: 'denuncia', justOne });
module.exports = {
  Denunciante: model('Denunciante', filha({ nome: String, contato: String })),
  Localizacao: model('Localizacao', filha({ endereco: String, pontoReferencia: String, latitude: Number, longitude: Number, bairro: String })),
  Anexo: model('Anexo', filha({ arquivo: String, nomeArquivo: String, tipo: String, tamanho: Number })),
  HistoricoAcao: model('HistoricoAcao', filha({ acao: String, usuario: String, observacao: String, dataHora: { type: Date, default: Date.now } })),
  Encaminhamento: model('Encaminhamento', filha({ orgao: ref('OrgaoDestino'), observacao: String, dataEncaminhamento: { type: Date, default: Date.now } })),
  Parametro: model('Parametro', new Schema({ municipio: String, tipos: [String], bairros: [String] })),
  Auditoria: model('Auditoria', new Schema({ usuario: String, acao: String, dataHora: { type: Date, default: Date.now } })),
  Denuncia: model('Denuncia', Denuncia),
  Usuario: model('Usuario', new Schema({ nome: String, login: { type: String, unique: true }, senhaHash: String, versaoSessao: { type: Number, default: 0 }, perfil: { type: String, enum: ['analista', 'gestor', 'admin'] }, ativo: { type: Boolean, default: true } })),
  OrgaoDestino: model('OrgaoDestino', new Schema({ nome: String, ativo: { type: Boolean, default: true } })),
  TentativaConsulta: model('TentativaConsulta', new Schema({ origem: String, quantidade: Number, bloqueadoAte: Date, criadoEm: { type: Date, default: Date.now, expires: 900 } })),
};
