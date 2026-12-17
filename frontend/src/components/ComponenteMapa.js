import { Component, createRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
export default class ComponenteMapa extends Component {
  div = createRef();
  componentDidMount() {
    this.mapa = L.map(this.div.current).setView([-9.6498, -35.7089], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(this.mapa);
    this.mapa.on('click', (e) => this.props.onMarcar(e.latlng.lat, e.latlng.lng));
  }
  componentDidUpdate() {
    const { ponto } = this.props;
    if (!ponto) return;
    this.marca = this.marca || L.circleMarker(ponto).addTo(this.mapa);
    this.marca.setLatLng(ponto);
  }
  componentWillUnmount() { this.mapa.remove(); }
  render() { return <><p>Toque no mapa para marcar o local (opcional).</p><div ref={this.div} style={{ height: 260 }} /></>; }
}
