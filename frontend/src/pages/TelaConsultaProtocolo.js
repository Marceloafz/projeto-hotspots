import { Component } from 'react';
import api, { erro } from '../api';
import TelaSituacaoDenuncia from './TelaSituacaoDenuncia';
export default class TelaConsultaProtocolo extends Component {
  state = { protocolo: '' };
  informarProtocolo = (e) => this.setState({ protocolo: e.target.value });
  exibirErro(mensagem) { return mensagem && <p role="alert">{mensagem}</p>; }
  consultar = async (e) => {
    e.preventDefault();
    try { this.setState({ r: (await api.get(`/protocolos/${encodeURIComponent(this.state.protocolo.trim())}`)).data, msg: '' }); }
    catch (err) { this.setState({ r: null, msg: erro(err) }); }
  };
  render() {
    const { r, msg, protocolo } = this.state;
    return <main><h2>Acompanhar denúncia</h2>
      <form onSubmit={this.consultar}><label>Protocolo<input value={protocolo} placeholder="HS-XXXXXXXXXXXX" required onChange={this.informarProtocolo} /></label><button>Consultar</button></form>
      {this.exibirErro(msg)}
      {r && <TelaSituacaoDenuncia r={r} />}
    </main>;
  }
}
