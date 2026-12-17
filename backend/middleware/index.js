const multer = require('multer');
const { Auditoria } = require('../models');
const { verificarPerfil } = require('../controllers/AutenticacaoController');
const autenticarToken = async (req, res, next) => {
  const u = await verificarPerfil((req.headers.authorization || '').slice(7));
  if (!u) return res.status(401).json({ message: 'Sessão inválida ou expirada.' });
  req.user = { login: u.login, perfil: u.perfil };
  res.on('finish', () => Auditoria.create({ usuario: u.login, acao: `${req.method} ${req.baseUrl}${req.path} ${res.statusCode}` }).catch(console.error));
  next();
};
const autorizarPerfil = (...perfis) => (req, res, next) => perfis.includes(req.user.perfil) ? next() : res.status(403).json({ message: 'Perfil sem permissão.' });
Object.assign(exports, { autenticarToken, autorizarPerfil });
exports.autorizar = (...perfis) => [autenticarToken, autorizarPerfil(...perfis)];
exports.uploadAnexos = multer({
  storage: multer.memoryStorage(), defParamCharset: 'utf8', limits: { fileSize: 10 * 1024 * 1024, files: 5 },
  fileFilter: (req, f, cb) => Object.hasOwn(require('../config/anexos'), f.mimetype)
    ? cb(null, true) : cb(Object.assign(new Error('Tipo de arquivo não aceito.'), { status: 400 })),
}).array('anexos');
