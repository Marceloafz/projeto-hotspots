import { Component } from 'react';
import TelaDetalheDenuncia from './TelaDetalheDenuncia';
export default class TelaTriagemDenuncia extends Component {
  form = null;
  classificar = () => this.salvar('classificar');
  descartar = () => this.salvar('descartar');
  salvar(acao) { this.props.agir(`triagem/${this.props.d._id}/${acao}`, Object.fromEntries(new FormData(this.form))); }
  exibirDetalhes() { return <TelaDetalheDenuncia d={this.props.d} onEncaminhar={this.props.onEncaminhar} />; }
  render() {
    const { d, p } = this.props, niveis = ['Baixa', 'Média', 'Alta'];
    const sel = (nome, itens) => <label>{nome}<select name={nome} defaultValue={d[nome]}><option value="">Selecione</option>{itens.map((i) => <option key={i}>{i}</option>)}</select></label>;
    return <>{this.exibirDetalhes()}
      <form ref={(f) => { this.form = f; }} onSubmit={(e) => e.preventDefault()}>
        {sel('tipoOcorrencia', p.tipos)}{sel('gravidade', niveis)}{sel('prioridade', niveis)}
        <label>Justificativa (para descartar)<textarea name="observacao" /></label>
        <button type="button" onClick={this.classificar}>Classificar</button><button type="button" onClick={this.descartar}>Descartar</button>
      </form></>;
  }
}
