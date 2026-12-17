import { Component } from 'react';
import api, { erro } from '../api';
export default class TelaAdministracao extends Component {
  state = { usuarios: [], logs: [] };
  componentDidMount() { this.carregar(); }
  carregar = async () => {
    try {
      const [p, u, a] = await Promise.all(['/parametros', '/admin/usuarios', '/admin/auditoria'].map((r) => api.get(r)));
      this.setState({ p: p.data, usuarios: u.data, logs: a.data });
    } catch (e) { this.setState({ msg: `${erro(e)} Entre como admin em Painel.` }); }
  };
  salvar = (metodo, rota) => async (e) => {
    e.preventDefault();
    try {
      await api[metodo](rota, Object.fromEntries(new FormData(e.target)));
      this.setState({ msg: 'Salvo.' }, this.carregar);
    } catch (err) { this.setState({ msg: erro(err) }); }
  };
  render() {
    const { p, usuarios, logs, msg } = this.state;
    if (!p) return <main><p role="alert">{msg}</p></main>;
    const ativo = <label>Ativo<select name="ativo"><option value="true">Sim</option><option value="false">Não</option></select></label>;
    return <main><p role="alert">{msg}</p>
      <h2>Parâmetros</h2><form onSubmit={this.salvar('put', '/admin/parametros')}>
        <label>Município<input name="municipio" defaultValue={p.municipio} required /></label>
        {['tipos', 'bairros'].map((c) => <label key={c}>{c} (um por linha)<textarea name={c} rows="6" defaultValue={p[c].join('\n')} /></label>)}
        <button>Salvar</button></form>
      <h2>Usuários</h2><ul>{usuarios.map((u) => <li key={u._id}>{u.login} · {u.perfil} {u.ativo === false && '(inativo)'}</li>)}</ul>
      <form onSubmit={this.salvar('post', '/admin/usuarios')}>
        <label>Nome<input name="nome" required /></label><label>Login<input name="login" required /></label>
        <label>Senha (vazio mantém a atual)<input type="password" name="senha" /></label>
        <label>Perfil<select name="perfil"><option>analista</option><option>gestor</option><option>admin</option></select></label>{ativo}
        <button>Salvar usuário</button></form>
      <h2>Órgãos de destino</h2><form onSubmit={this.salvar('post', '/admin/orgaos')}><label>Nome<input name="nome" required /></label>{ativo}<button>Salvar órgão</button></form>
      <h2>Auditoria</h2><ul>{logs.map((l) => <li key={l._id}>{new Date(l.dataHora).toLocaleString('pt-BR')} · {l.usuario} · {l.acao}</li>)}</ul>
    </main>;
  }
}
