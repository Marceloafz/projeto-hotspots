import { Component } from 'react';
import api from '../api';
export default class TelaDetalheDenuncia extends Component {
  baixar = async (a) => {
    const { data } = await api.get(a.url, { responseType: 'blob' });
    Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: a.nomeArquivo }).click();
  };
  exibirDetalhes() {
    const { d } = this.props, l = d.localizacao || {};
    return <><h3>{d.protocolo}: {d.situacao}</h3><p>{d.tipoOcorrencia}: {d.descricao}</p><p>{[l.endereco, l.pontoReferencia, l.bairro].filter(Boolean).join(' · ')}</p>
      <p>{d.anonima ? 'Anônima' : `${d.denunciante?.nome} (${d.denunciante?.contato})`}</p>
      {d.anexos.map((a) => <button type="button" key={a.arquivo} onClick={() => this.baixar(a)}>Baixar {a.nomeArquivo}</button>)}</>;
  }
  exibirHistorico() { return <ul>{this.props.d.historico.map((h) => <li key={h._id}>{new Date(h.dataHora).toLocaleString('pt-BR')}: {h.acao} ({h.usuario}) {h.observacao}</li>)}</ul>; }
  escolherEncaminhar() {
    const { d, onEncaminhar } = this.props;
    return onEncaminhar && ['Em triagem', 'Encaminhada'].includes(d.situacao) && <button onClick={onEncaminhar}>Encaminhar ou concluir</button>;
  }
  render() { return <section>{this.exibirDetalhes()}{this.escolherEncaminhar()}{this.exibirHistorico()}</section>; }
}
