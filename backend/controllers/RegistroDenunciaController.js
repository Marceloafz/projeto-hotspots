const crypto = require('crypto'), path = require('path'), mongoose = require('mongoose');
const TIPOS = require('../config/anexos');
const { cifrar } = require('../config/cripto');
const { Denuncia, Denunciante, Localizacao, Anexo, HistoricoAcao, Parametro } = require('../models');
const { armazenamento, mapas } = require('../adapters');
const quandoFoi = (v) => new Date(/(Z|[+-]\d\d:\d\d)$/.test(v) ? v : `${v}-03:00`); // fuso de Maceió
const gerarProtocolo = () => 'HS-' + crypto.randomBytes(6).toString('hex').toUpperCase();
const obterBairro = (lat, lng) => mapas.obterBairro(lat, lng);
const validarAnexo = ({ buffer, mimetype }) => { const [, hex, pos = 0] = TIPOS[mimetype]; return buffer.subarray(pos, pos + hex.length / 2).toString('hex') === hex; };
async function validarCampos(d, anonima) {
  const faltam = ['tipoOcorrencia', 'descricao', 'dataHoraOcorrencia', ...(anonima ? [] : ['nome', 'contato'])].filter((c) => !d[c]?.trim());
  if (!d.endereco && !d.pontoReferencia && !d.latitude) faltam.push('local');
  if (faltam.length) return `Preencha: ${faltam.join(', ')}`;
  if (d.aceite !== 'on') return 'Aceite a Política de Privacidade e os Termos de Uso.';
  if (!await Parametro.exists({ tipos: d.tipoOcorrencia })) return 'Tipo de ocorrência inválido.';
  if (!(quandoFoi(d.dataHoraOcorrencia) <= Date.now() + 3e5)) return 'Data da ocorrência inválida ou no futuro.';
}
exports.registrarDenuncia = async (req, res) => {
  const d = req.body, anonima = d.anonima === 'true', arquivos = req.files || [];
  const erro = await validarCampos(d, anonima) || (!arquivos.every(validarAnexo) && 'Tipo de arquivo não aceito: o conteúdo não corresponde.');
  if (erro) return res.status(400).json({ message: erro });
  const ponto = d.latitude ? { latitude: d.latitude, longitude: d.longitude } : d.endereco && await mapas.geocodificar(d.endereco);
  const bairro = d.bairro || (ponto ? await obterBairro(ponto.latitude, ponto.longitude) : undefined);
  const protocolo = gerarProtocolo(), anexos = [];
  try {
    // na anônima, o nome original do arquivo é descartado
    for (const [i, f] of arquivos.entries()) anexos.push(await armazenamento.salvar(f, anonima ? `anexo-${i + 1}` : path.parse(f.originalname).name));
    await mongoose.connection.transaction(async (session) => {
      const criar = (Modelo, docs) => Modelo.create(docs, { session, ordered: true });
      const [{ _id: denuncia }] = await criar(Denuncia, [{ protocolo, anonima, tipoOcorrencia: d.tipoOcorrencia, descricao: d.descricao, dataHoraOcorrencia: quandoFoi(d.dataHoraOcorrencia) }]);
      if (!anonima) await criar(Denunciante, [{ denuncia, nome: cifrar(d.nome), contato: cifrar(d.contato) }]);
      await criar(Localizacao, [{ denuncia, endereco: d.endereco, pontoReferencia: d.pontoReferencia, ...ponto, bairro }]);
      if (anexos.length) await criar(Anexo, anexos.map((a) => ({ ...a, denuncia })));
      await criar(HistoricoAcao, [{ denuncia, acao: 'Recebida', usuario: 'sistema' }]);
    });
  } catch (e) {
    await Promise.allSettled(anexos.map((a) => armazenamento.apagar(a.arquivo)));
    throw e;
  }
  res.status(201).json({ protocolo });
};
