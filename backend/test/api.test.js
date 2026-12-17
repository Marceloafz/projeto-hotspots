// Testes da API contra um MongoDB real. O banco de teste é apagado no início.
const { test, before, after } = require('node:test'), assert = require('node:assert');
const { spawn, execFileSync } = require('child_process');
const mongoose = require('mongoose'), path = require('path');
const URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/hotspots_teste?directConnection=true';
const env = { ...process.env, MONGO_URI: URI, JWT_SECRET: 'teste', DATA_KEY: 'teste', PORT: '5055', TRUST_PROXY: '1' };
const cwd = path.join(__dirname, '..'), tokens = {}, ctx = {};
let servidor, db;
async function subir() {
  servidor = spawn('node', ['server.js'], { cwd, env, stdio: 'ignore' });
  for (let i = 0; i < 100; i++) {
    try { await fetch('http://127.0.0.1:5055/api/parametros'); return; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
  throw new Error('servidor não subiu');
}
async function api(rota, { metodo = 'GET', quem, json, form, ip } = {}) {
  const headers = {};
  if (quem) headers.Authorization = `Bearer ${tokens[quem]}`;
  if (json) headers['Content-Type'] = 'application/json';
  if (ip) headers['X-Forwarded-For'] = ip;
  const r = await fetch(`http://127.0.0.1:5055/api${rota}`, { method: metodo, headers, body: json ? JSON.stringify(json) : form });
  const bytes = Buffer.from(await r.arrayBuffer());
  let body; try { body = JSON.parse(bytes); } catch { body = bytes; }
  return { s: r.status, body };
}
function denuncia(extra = {}, arquivo) {
  const f = new FormData();
  const dados = { anonima: 'true', tipoOcorrencia: 'Ameaça', descricao: 'fato fictício', dataHoraOcorrencia: new Date(Date.now() - 864e5).toISOString().slice(0, 16), endereco: 'Praça X', bairro: 'Centro', aceite: 'on', ...extra };
  for (const [k, v] of Object.entries(dados)) f.append(k, v);
  if (arquivo) f.append('anexos', new Blob([arquivo.conteudo], { type: arquivo.tipo }), arquivo.nome);
  return api('/denuncias', { metodo: 'POST', form: f });
}
const entrar = async (login, senha = 'senha-teste') => {
  const r = await api('/auth', { metodo: 'POST', json: { login, senha } });
  tokens[login] = r.body.token;
  return r.s;
};
const patch = (rota, json, quem = 'analista') => api(rota, { metodo: 'PATCH', quem, json });
const bruto = async (protocolo) => {
  const d = await db.collection('denuncias').findOne({ protocolo }), de = (c) => db.collection(c).find({ denuncia: d._id }).toArray();
  return { ...d, denunciante: (await de('denunciantes'))[0], anexos: await de('anexos'), historico: await de('historicoacaos') };
};

before(async () => {
  db = (await mongoose.connect(URI)).connection.db;
  await db.dropDatabase();
  execFileSync('node', ['seed.js', 'senha-teste'], { cwd, env });
  await subir();
});
after(async () => { servidor.kill(); await mongoose.disconnect(); });

test('UC01: anônima não grava identificação, mesmo se enviada', async () => {
  const r = await denuncia({ nome: 'Fulano', contato: '9999' });
  assert.equal(r.s, 201);
  ctx.anonima = r.body.protocolo;
  const d = await bruto(ctx.anonima);
  assert.ok(!d.denunciante);
  assert.equal(d.situacao, 'Recebida');
  assert.equal(d.historico.length, 1);
});
test('UC01: identificada é cifrada e anexo vai para o GridFS', async () => {
  const r = await denuncia({ anonima: 'false', nome: 'Maria Teste', contato: 'maria@teste' }, { conteudo: '%PDF-teste', tipo: 'application/pdf', nome: 'relatório.pdf' });
  assert.equal(r.s, 201);
  ctx.protocolo = r.body.protocolo;
  const d = await bruto(ctx.protocolo);
  assert.ok(!JSON.stringify(d).includes('Maria'));
  assert.equal(await db.collection('fs.files').countDocuments(), 1);
  assert.equal(d.anexos[0].nomeArquivo, 'relatório.pdf');
});
test('UC01: recusa dados inválidos sem gravar', async () => {
  for (const extra of [{ descricao: '' }, { aceite: '' }, { tipoOcorrencia: 'Inventado' }, { anonima: 'false' }, { dataHoraOcorrencia: 'ontem' }]) assert.equal((await denuncia(extra)).s, 400, JSON.stringify(extra));
  const exe = await denuncia({}, { conteudo: 'x', tipo: 'application/x-msdownload', nome: 'a.exe' });
  assert.equal(exe.s, 400);
  assert.match(exe.body.message, /não aceito/);
  assert.equal((await denuncia({}, { conteudo: Buffer.alloc(11 * 1024 * 1024), tipo: 'image/png', nome: 'g.png' })).s, 400);
  assert.equal(await db.collection('denuncias').countDocuments(), 2);
});
test('UC02: consulta sem dados pessoais e bloqueio após 5 falhas por IP', async () => {
  const r = await api(`/protocolos/${ctx.protocolo}`);
  assert.equal(r.body.situacao, 'Recebida');
  assert.deepEqual(Object.keys(r.body).sort(), ['atualizadaEm', 'situacao', 'tipoOcorrencia']);
  assert.equal((await api('/protocolos/abc', { ip: '10.0.0.1' })).s, 400);
  for (let i = 0; i < 4; i++) assert.equal((await api('/protocolos/HS-000000000000', { ip: '10.0.0.1' })).s, 404);
  assert.equal((await api(`/protocolos/${ctx.protocolo}`, { ip: '10.0.0.1' })).s, 429);
  assert.equal((await api(`/protocolos/${ctx.protocolo}`, { ip: '10.0.0.2' })).s, 200);
});
test('F05 e F12: acesso, usuários e parâmetros', async () => {
  assert.equal((await api('/triagem')).s, 401);
  assert.equal(await entrar('analista', 'errada'), 401);
  assert.equal(await entrar('analista'), 200);
  assert.equal(await entrar('admin'), 200);
  const novo = { nome: 'G', login: 'gestor', perfil: 'gestor', ativo: 'true' };
  const salvar = (json) => api('/admin/usuarios', { metodo: 'POST', quem: 'admin', json });
  assert.equal((await salvar(novo)).s, 400, 'usuário novo exige senha');
  assert.equal((await salvar({ ...novo, senha: 'senha-teste' })).s, 200);
  assert.equal(await entrar('gestor'), 200);
  assert.equal((await api('/triagem', { quem: 'gestor' })).s, 200);
  ctx.id = String((await bruto(ctx.protocolo))._id);
  assert.equal((await api(`/triagem/${ctx.id}`, { quem: 'gestor' })).s, 403);
  assert.equal((await api('/admin/usuarios', { quem: 'analista' })).s, 403);
  await salvar({ ...novo, ativo: 'false' });
  assert.equal((await api('/triagem', { quem: 'gestor' })).s, 401);
  const p = { municipio: 'Maceió', tipos: 'Ameaça\nNovo tipo', bairros: 'Centro' };
  assert.equal((await api('/admin/parametros', { metodo: 'PUT', quem: 'admin', json: p })).s, 200);
  assert.deepEqual((await api('/parametros')).body.tipos, ['Ameaça', 'Novo tipo']);
});
test('UC03 e F08: detalhe, anexo, filtros, classificação e conflito', async () => {
  const d = (await api(`/triagem/${ctx.id}`, { quem: 'analista' })).body;
  assert.equal(d.denunciante.nome, 'Maria Teste');
  const anexo = await api(d.anexos[0].url, { quem: 'analista' });
  assert.equal(String(anexo.body), '%PDF-teste');
  const dados = { tipoOcorrencia: 'Ameaça', gravidade: 'Alta', prioridade: 'Alta', versao: d.versao };
  assert.equal((await patch(`/encaminhamentos/${ctx.id}/encaminhar`, { orgao: 'Polícia Civil', versao: d.versao })).s, 409, 'sem classificar');
  assert.equal((await patch(`/triagem/${ctx.id}/classificar`, { ...dados, gravidade: 'Crítica' })).s, 400, 'gravidade fora dos níveis permitidos');
  assert.equal((await patch(`/triagem/${ctx.id}/classificar`, { ...dados, tipoOcorrencia: 'Inventado' })).s, 400, 'tipo fora dos parâmetros');
  const r = await patch(`/triagem/${ctx.id}/classificar`, dados);
  assert.equal(r.body.situacao, 'Em triagem');
  assert.equal(r.body.denunciante.nome, 'Maria Teste');
  ctx.versao = r.body.versao;
  assert.equal((await patch(`/triagem/${ctx.id}/classificar`, dados)).s, 409, 'versão antiga');
  const total = async (q) => (await api(`/triagem?${q}`, { quem: 'analista' })).body.length;
  assert.equal(await total('prioridade=Alta&bairro=Centro&situacao=Em%20triagem'), 1);
  assert.equal(await total('de=2000-01-01&ate=2000-01-02'), 0);
});
test('UC04: encaminhar, reencaminhar, concluir e descartar', async () => {
  const rota = `/encaminhamentos/${ctx.id}`;
  let r = await patch(`${rota}/encaminhar`, { orgao: 'Polícia Civil', versao: ctx.versao });
  r = await patch(`${rota}/reencaminhar`, { orgao: 'Polícia Militar', versao: r.body.versao });
  assert.equal(r.body.encaminhamentos.length, 2);
  r = await patch(`${rota}/concluir`, { observacao: 'ok', versao: r.body.versao });
  assert.equal(r.body.situacao, 'Concluída');
  assert.equal(r.body.historico.length, 5);
  const a = await bruto(ctx.anonima), descartar = `/triagem/${a._id}/descartar`;
  assert.equal((await patch(descartar, { versao: a.versao })).s, 400);
  assert.equal((await patch(descartar, { versao: a.versao, observacao: 'duplicada' })).s, 200);
  assert.equal((await api(`/protocolos/${ctx.anonima}`)).body.justificativa, 'duplicada');
});
test('auditoria e persistência após reiniciar o servidor', async () => {
  const logs = (await api('/admin/auditoria', { quem: 'admin' })).body;
  assert.ok(logs.some((l) => l.acao.startsWith('PATCH')) && logs.some((l) => l.acao.endsWith('403')));
  servidor.kill();
  await new Promise((r) => servidor.once('exit', r));
  execFileSync('node', ['seed.js', 'senha-teste'], { cwd, env });
  await subir();
  assert.equal((await api(`/protocolos/${ctx.protocolo}`)).body.situacao, 'Concluída');
  assert.equal(await db.collection('parametros').countDocuments(), 1);
  assert.equal(await db.collection('orgaodestinos').countDocuments(), 3);
});

test('regressões: anexos, data futura, seed, perfis e login', async () => {
  const png = Buffer.from('89504e470d0a1a0a', 'hex');
  const r = await denuncia({ tipoOcorrencia: 'Ameaça' }, { conteudo: png, tipo: 'image/png', nome: 'foto_da_maria.html' });
  assert.equal(r.s, 201);
  assert.equal((await bruto(r.body.protocolo)).anexos[0].nomeArquivo, 'anexo-1.png');
  assert.equal((await denuncia({}, { conteudo: '<script></script>', tipo: 'image/png', nome: 'a.html' })).s, 400);
  assert.equal((await denuncia({}, { conteudo: '<svg/>', tipo: 'image/svg+xml', nome: 'a.svg' })).s, 400);
  assert.equal((await denuncia({ dataHoraOcorrencia: '2030-01-01T10:00' })).s, 400);

  const salvar = (json) => api('/admin/usuarios', { metodo: 'POST', quem: 'admin', json });
  assert.equal((await salvar({ login: 'admin', nome: 'A', perfil: 'admin', ativo: false })).s, 400);
  assert.equal((await salvar({ login: 'admin', nome: 'A', perfil: 'admin', senha: 'nova-senha' })).s, 200);
  execFileSync('node', ['seed.js', 'senha-teste'], { cwd, env });
  assert.equal(await entrar('admin', 'nova-senha'), 200);
  assert.equal((await salvar({ login: 'analista', nome: 'A', perfil: 'gestor', ativo: true })).s, 200);
  assert.equal((await api(`/triagem/${ctx.id}`, { quem: 'analista' })).s, 403);

  const errar = () => api('/auth', { metodo: 'POST', ip: '10.9.9.9', json: { login: 'admin', senha: 'x' } });
  for (let i = 0; i < 5; i++) assert.equal((await errar()).s, 401);
  assert.equal((await errar()).s, 429);
  assert.equal((await api('/auth', { metodo: 'DELETE', quem: 'admin' })).s, 204);
  assert.equal((await api('/admin/usuarios', { quem: 'admin' })).s, 401, 'token encerrado');
});
