import { Component } from 'react';
import api, { erro } from '../api';
import TelaLogin from './TelaLogin';
import TelaTriagemDenuncia from './TelaTriagemDenuncia';
import TelaDetalheDenuncia from './TelaDetalheDenuncia';
import TelaEncaminhamento from './TelaEncaminhamento';
// Painel, login, triagem e encaminhamento (UC03 e UC04)
export default class TelaPainelDenuncias extends Component {
  state = { logado: !!sessionStorage.getItem('token'), lista: [], filtros: { situacao: 'Recebida' }, p: { tipos: [], bairros: [] } };
  componentDidMount() { if (this.state.logado) this.carregar(); }
  falha = (e) => {
    if (e.response?.status === 401) { sessionStorage.removeItem('token'); this.setState({ logado: false }); }
    this.setState({ msg: erro(e) });
  };
  carregar = async () => {
    try {
      const [l, p] = await Promise.all([api.get('/triagem', { params: this.state.filtros }), api.get('/parametros')]);
      this.setState({ lista: l.data, p: p.data });
    } catch (e) { this.falha(e); }
  };
  selecionarDenuncia = async (id) => { try { this.setState({ d: (await api.get(`/triagem/${id}`)).data, encaminhando: false, msg: '' }); } catch (e) { this.falha(e); } };
  agir = async (rota, dados) => {
    try {
      const { data } = await api.patch(`/${rota}`, { ...dados, versao: this.state.d.versao });
      this.setState({ d: data, encaminhando: false, msg: 'Salvo.' }, this.carregar);
    } catch (e) { this.falha(e); }
  };
  filtrar = (e) => this.setState({ filtros: { ...this.state.filtros, [e.target.name]: e.target.value, pagina: 1 } }, this.carregar);
  ir = (pagina) => this.setState({ filtros: { ...this.state.filtros, pagina } }, this.carregar);
  sair = async () => {
    await api.delete('/auth').catch(() => {});
    sessionStorage.clear();
    this.setState({ logado: false, d: null, lista: [], msg: '' });
  };
  listarPendentes() {
    const gestor = sessionStorage.getItem('perfil') === 'gestor';
    return this.state.lista.map((i) => <button key={i._id} disabled={gestor} onClick={() => this.selecionarDenuncia(i._id)}>{i.protocolo} · {i.tipoOcorrencia} · {i.localizacao?.bairro || 'sem bairro'} · {i.situacao} · {new Date(i.createdAt).toLocaleDateString('pt-BR')}</button>);
  }
  render() {
    const { logado, lista, filtros, p, d, msg, encaminhando } = this.state;
    if (!logado) return <TelaLogin onEntrar={() => this.setState({ logado: true, msg: '' }, this.carregar)} />;
    const niveis = ['Baixa', 'Média', 'Alta'], pagina = filtros.pagina || 1;
    const filtro = (nome, rotulo, itens) => <label>{rotulo}<select name={nome} value={filtros[nome] || ''} onChange={this.filtrar}><option value="">Todos</option>{itens.map((i) => <option key={i}>{i}</option>)}</select></label>;
    const triagem = d && ['Recebida', 'Em triagem'].includes(d.situacao), encaminhar = () => this.setState({ encaminhando: true });
    return <main><h2>Painel de denúncias</h2><button onClick={this.sair}>Sair</button><p role="alert">{msg}</p>
      {filtro('situacao', 'Situação', ['Recebida', 'Em triagem', 'Encaminhada', 'Concluída', 'Descartada'])}{filtro('tipoOcorrencia', 'Tipo', p.tipos)}{filtro('bairro', 'Bairro', p.bairros)}{filtro('prioridade', 'Prioridade', niveis)}
      <label>De<input type="date" name="de" onChange={this.filtrar} /></label><label>Até<input type="date" name="ate" onChange={this.filtrar} /></label>
      {this.listarPendentes()}
      <button disabled={pagina === 1} onClick={() => this.ir(pagina - 1)}>Anterior</button><button disabled={lista.length < 50} onClick={() => this.ir(pagina + 1)}>Próxima</button>
      {d && (encaminhando ? <TelaEncaminhamento key={d._id} d={d} agir={this.agir} onVoltar={() => this.setState({ encaminhando: false })} />
        : triagem ? <TelaTriagemDenuncia key={d._id} d={d} p={p} agir={this.agir} onEncaminhar={encaminhar} />
          : <TelaDetalheDenuncia key={d._id} d={d} onEncaminhar={encaminhar} />)}
    </main>;
  }
}
