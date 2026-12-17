// Tipos aceitos: extensão definida pelo servidor e assinatura do conteúdo [hex, posição]
module.exports = {
  'image/jpeg': ['jpg', 'ffd8ff'], 'image/png': ['png', '89504e47'], 'image/gif': ['gif', '47494638'], 'image/webp': ['webp', '57454250', 8],
  'image/heic': ['heic', '66747970', 4], 'video/mp4': ['mp4', '66747970', 4], 'video/quicktime': ['mov', '66747970', 4], 'video/webm': ['webm', '1a45dfa3'],
  'application/pdf': ['pdf', '25504446'], 'application/msword': ['doc', 'd0cf11e0'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx', '504b0304'],
};
