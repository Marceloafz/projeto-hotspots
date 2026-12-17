import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Registro from './pages/TelaRegistroDenuncia';
import Consulta from './pages/TelaConsultaProtocolo';
import Painel from './pages/TelaPainelDenuncias';
import Admin from './pages/TelaAdministracao';
import Privacidade from './pages/TelaPrivacidade';
export default function App() {
  return <BrowserRouter>
    <nav><strong>Hotspots</strong><Link to="/">Denunciar</Link><Link to="/acompanhar">Acompanhar</Link><Link to="/painel">Painel</Link><Link to="/admin">Admin</Link><Link to="/privacidade">Ajuda</Link></nav>
    <Routes><Route path="/" element={<Registro />} /><Route path="/acompanhar" element={<Consulta />} /><Route path="/painel" element={<Painel />} /><Route path="/admin" element={<Admin />} /><Route path="/privacidade" element={<Privacidade />} /></Routes>
  </BrowserRouter>;
}
