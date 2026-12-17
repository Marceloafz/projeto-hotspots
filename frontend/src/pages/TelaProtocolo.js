import { Component } from 'react';
export default class TelaProtocolo extends Component {
  exibirProtocolo() { return <p className="protocolo">{this.props.protocolo}</p>; }
  orientarAcompanhamento() { return <p>Guarde este protocolo: só com ele você acompanha a denúncia na página Acompanhar.</p>; }
  render() { return <main><h2>Denúncia registrada</h2>{this.exibirProtocolo()}{this.orientarAcompanhamento()}</main>; }
}
