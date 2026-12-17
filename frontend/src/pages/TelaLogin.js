import { Component } from 'react';
import api, { erro } from '../api';
export default class TelaLogin extends Component {
  state = {};
  autenticar = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth', Object.fromEntries(new FormData(e.target)));
      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('perfil', data.perfil);
      this.props.onEntrar();
    } catch (err) { this.setState({ msg: erro(err) }); }
  };
  render() {
    return <main><h2>Acesso restrito</h2><form onSubmit={this.autenticar}><label>Login<input name="login" required /></label><label>Senha<input type="password" name="senha" required /></label><button>Entrar</button></form><p role="alert">{this.state.msg}</p></main>;
  }
}
