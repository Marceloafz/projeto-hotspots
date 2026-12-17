import axios from 'axios';
const api = axios.create({ baseURL: process.env.REACT_APP_API || 'http://localhost:5000/api' });
api.interceptors.request.use((c) => {
  const t = sessionStorage.getItem('token');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
export const erro = (e) => e.response?.data?.message || 'Sem conexão. Seus dados foram mantidos; tente novamente.';
export default api;
