const mongoose = require('mongoose'), crypto = require('crypto');
const TIPOS = require('../config/anexos');
const pendente = () => { throw new Error('Método não implementado'); };
class IServicoMapas { obterBairro() { pendente(); } geocodificar() { pendente(); } }
class IArmazenamentoEvidencias { salvar() { pendente(); } obterUrl() { pendente(); } }
class MapasAdapter extends IServicoMapas {
  async consultar(caminho) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/${caminho}&format=json`, { headers: { 'User-Agent': 'hotspots-academico' }, signal: AbortSignal.timeout(3000) });
      return await r.json();
    } catch { return undefined; } // o mapa fora do ar não impede o registro
  }
  async obterBairro(lat, lng) {
    const a = (await this.consultar(`reverse?lat=${+lat}&lon=${+lng}`))?.address;
    return a?.suburb || a?.neighbourhood;
  }
  async geocodificar(endereco) {
    const [p] = (await this.consultar(`search?limit=1&q=${encodeURIComponent(`${endereco}, Maceió`)}`)) || [];
    return p && { latitude: +p.lat, longitude: +p.lon };
  }
}
// GridFS: anexos ficam no MongoDB, pois o disco da hospedagem gratuita é apagado
class ArmazenamentoAdapter extends IArmazenamentoEvidencias {
  balde() { return new mongoose.mongo.GridFSBucket(mongoose.connection.db); }
  async salvar(f, nome) {
    const ext = TIPOS[f.mimetype][0], arquivo = `${crypto.randomUUID()}.${ext}`;
    await new Promise((ok, falha) => this.balde().openUploadStream(arquivo).on('finish', ok).on('error', falha).end(f.buffer));
    return { arquivo, nomeArquivo: `${nome}.${ext}`, tipo: f.mimetype, tamanho: f.size };
  }
  obterUrl(id) { return `/triagem/anexos/${id}`; }
  abrir(arquivo) { return this.balde().openDownloadStreamByName(arquivo); }
  async apagar(arquivo) { for await (const f of this.balde().find({ filename: arquivo })) await this.balde().delete(f._id); }
}
class MunicipalAdapter { async enviar() { throw new Error('Integração municipal prevista para o Release 3'); } }
module.exports = { IServicoMapas, IArmazenamentoEvidencias, MunicipalAdapter, mapas: new MapasAdapter(), armazenamento: new ArmazenamentoAdapter() };
