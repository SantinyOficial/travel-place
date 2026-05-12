import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

const uploadsDir = path.join(process.cwd(), 'uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || guessExtension(file.mimetype);
    cb(null, `${uuidv4()}${ext}`);
  }
});

function guessExtension(mimetype: string): string {
  if (mimetype.startsWith('image/')) return '.jpg';
  if (mimetype === 'audio/webm') return '.webm';
  if (mimetype === 'audio/ogg') return '.ogg';
  if (mimetype === 'audio/wav') return '.wav';
  if (mimetype === 'audio/mpeg') return '.mp3';
  if (mimetype === 'audio/mp4') return '.m4a';
  return '';
}

const ALLOWED_MIMETYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/wav',
  'audio/mpeg',
  'audio/aac'
];

const fileFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  // Usar startsWith para tolerar tipos como "audio/webm;codecs=opus"
  const allowed = ALLOWED_MIMETYPES.some(type => file.mimetype.startsWith(type));
  if (allowed) {
    cb(null, true);
  } else {
    cb(new Error(`Tipo de archivo no permitido: ${file.mimetype}`));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 } // 50 MB por archivo
});
