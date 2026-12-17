import { Component } from 'react';
export default class TelaSituacaoDenuncia extends Component {
  exibirSituacao() { return <><h3>{this.props.r.situacao}</h3><p>{this.props.r.tipoOcorrencia}</p></>; }
  exibirUltimaAtualizacao() { return <p>Atualizada em {new Date(this.props.r.atualizadaEm).toLocaleString('pt-BR')}</p>; }
  exibirJustificativa() { return this.props.r.justificativa && <p>Justificativa: {this.props.r.justificativa}</p>; }
  render() { return <section>{this.exibirSituacao()}{this.exibirUltimaAtualizacao()}{this.exibirJustificativa()}</section>; }
}
