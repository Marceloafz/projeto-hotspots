import { Component } from 'react';
import api, { erro } from '../api';
export default class TelaEncaminhamento extends Component {
  state = { orgaos: [], orgao: '', observacao: '' };
  componentDidMount() { this.listarOrgaos(); }
  async listarOrgaos() {
    try { this.setState({ orgaos: (await api.get('/encaminhamentos/orgaos')).data }); }
    catch (e) { this.setState({ msg: erro(e) }); }
  }
  informarObservacao = (e) => this.setState({ observacao: e.target.value });
  confirmar = () => this.enviar(this.props.d.situacao === 'Encaminhada' ? 'reencaminhar' : 'encaminhar');
  registrarConclusao = () => this.enviar('concluir');
  enviar(acao) { this.props.agir(`encaminhamentos/${this.props.d._id}/${acao}`, { orgao: this.state.orgao, observacao: this.state.observacao }); }
  render() {
    const { d, onVoltar } = this.props, { orgaos, orgao, msg } = this.state;
    return <section><h3>Encaminhamento de {d.protocolo}: {d.situacao}</h3><p role="alert">{msg || (!orgaos.length && 'Nenhum órgão cadastrado. Peça o cadastro ao administrador.')}</p>
      <label>Órgão<select value={orgao} onChange={(e) => this.setState({ orgao: e.target.value })}><option value="">Selecione</option>{orgaos.map((o) => <option key={o._id}>{o.nome}</option>)}</select></label>
      <label>Observação<textarea onChange={this.informarObservacao} /></label>
      <button onClick={this.confirmar}>Confirmar encaminhamento</button>
      {d.situacao === 'Encaminhada' && <button onClick={this.registrarConclusao}>Registrar conclusão</button>}
      <button onClick={onVoltar}>Voltar</button></section>;
  }
}
