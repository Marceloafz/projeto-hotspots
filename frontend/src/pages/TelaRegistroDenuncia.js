import { Component } from 'react';
import { Link } from 'react-router-dom';
import api, { erro } from '../api';
import TelaProtocolo from './TelaProtocolo';
import ComponenteMapa from '../components/ComponenteMapa';
export default class TelaRegistroDenuncia extends Component {
  state = { anonima: 'false', p: { tipos: [], bairros: [] } };
  componentDidMount() { api.get('/parametros').then(({ data }) => this.setState({ p: data })).catch((e) => this.setState({ msg: erro(e) })); }
  preencherFormulario = (e) => this.setState({ [e.target.name]: e.target.value });
  escolherModo = (e) => this.preencherFormulario(e);
  anexarArquivos = (e) => this.setState({ arquivos: e.target.files.length });
  informarLocal = () => navigator.geolocation.getCurrentPosition(
    ({ coords }) => this.setState({ latitude: coords.latitude, longitude: coords.longitude, msg: '' }),
    () => this.setState({ msg: 'Localização negada. Informe o endereço.' }));
  enviarDenuncia = async (e) => {
    e.preventDefault();
    const dados = new FormData(e.target);
    const { latitude, longitude } = this.state;
    if (latitude) { dados.append('latitude', latitude); dados.append('longitude', longitude); }
    this.setState({ enviando: true, msg: '' });
    try { this.setState({ protocolo: (await api.post('/denuncias', dados)).data.protocolo }); }
    catch (err) { this.setState({ msg: erro(err) }); }
    this.setState({ enviando: false });
  };
  render() {
    const s = this.state;
    if (s.protocolo) return <TelaProtocolo protocolo={s.protocolo} />;
    return <main><h2>Registrar denúncia</h2>
      <p>Seus dados são tratados conforme a LGPD e usados apenas para apurar a ocorrência. Na denúncia anônima, nada que identifique você é pedido.</p>
      <form onSubmit={this.enviarDenuncia}>
        <label>Modo<select name="anonima" value={s.anonima} onChange={this.escolherModo}><option value="false">Identificada</option><option value="true">Anônima</option></select></label>
        {s.anonima === 'false' && <><label>Nome<input name="nome" required /></label><label>Contato<input name="contato" required /></label></>}
        <label>Tipo de ocorrência<select name="tipoOcorrencia" required><option value="">Selecione</option>{s.p.tipos.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>O que aconteceu<textarea name="descricao" rows="4" required /></label>
        <label>Quando (aproximado)<input type="datetime-local" name="dataHoraOcorrencia" required /></label>
        <label>Endereço ou ponto de referência<input name="endereco" /></label>
        <label>Ponto de referência<input name="pontoReferencia" /></label>
        <button type="button" onClick={this.informarLocal}>{s.latitude ? 'Localização capturada ✓' : 'Usar minha localização'}</button>
        <ComponenteMapa ponto={s.latitude && [s.latitude, s.longitude]} onMarcar={(latitude, longitude) => this.setState({ latitude, longitude })} />
        <label>Bairro<select name="bairro"><option value="">Não sei</option>{s.p.bairros.map((b) => <option key={b}>{b}</option>)}</select></label>
        <label>Anexos (opcional)<input type="file" name="anexos" onChange={this.anexarArquivos} multiple accept="image/*,video/*,.pdf,.doc,.docx" /></label>
        <label><input type="checkbox" name="aceite" required /> Li e aceito a <Link to="/privacidade" target="_blank">Política de Privacidade e os Termos de Uso</Link></label>
        {s.msg && <p role="alert">{s.msg}</p>}
        <button disabled={s.enviando}>{s.enviando ? 'Enviando…' : 'Enviar denúncia'}</button>
      </form></main>;
  }
}
