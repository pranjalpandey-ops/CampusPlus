const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

let S3Client;
let PutObjectCommand;
let GetObjectCommand;
let DeleteObjectCommand;
let HeadBucketCommand;
let getSignedUrl;

try {
  ({
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
    HeadBucketCommand,
  } = require('@aws-sdk/client-s3'));
  ({ getSignedUrl } = require('@aws-sdk/s3-request-presigner'));
} catch {
  // Optional AWS SDK fallback cleanly handled when dependencies aren't loaded
}

const LOCAL_UPLOAD_ROOT = path.resolve(__dirname, '../uploads');
fs.mkdirSync(LOCAL_UPLOAD_ROOT, { recursive: true });

const MAX_IMAGE_BYTES = Number(process.env.MAX_IMAGE_UPLOAD_BYTES || 5 * 1024 * 1024); // 5 MB
const MAX_DOC_BYTES = Number(process.env.MAX_DOC_UPLOAD_BYTES || 20 * 1024 * 1024); // 20 MB
const MAX_MODEL_BYTES = Number(process.env.MAX_3D_UPLOAD_BYTES || 15 * 1024 * 1024); // 15 MB

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

const ALLOWED_MODEL_MIME = new Set([
  'model/gltf-binary',
  'model/gltf+json',
  'application/octet-stream',
]);

const ALLOWED_DOC_MIME = new Set([
  ...ALLOWED_IMAGE_MIME,
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
]);

const PUBLIC_ASSET_FOLDERS = new Set([
  'avatars',
  'food-images',
  'event-banners',
  'club-logos',
  'updates',
  'book-covers',
  'assets-3d',
]);

const PRIVATE_DOC_FOLDERS = new Set([
  'notes',
  'library-docs',
  'proposals',
  'receipts',
  'private',
]);

const ALL_FOLDERS = new Set([...PUBLIC_ASSET_FOLDERS, ...PRIVATE_DOC_FOLDERS]);

const isS3Configured = () =>
  String(process.env.STORAGE_PROVIDER || '').toLowerCase() === 's3' &&
  Boolean(process.env.AWS_S3_BUCKET) &&
  Boolean(S3Client);

let s3ClientInstance = null;

const getS3Client = () => {
  if (!isS3Configured()) return null;
  if (!s3ClientInstance) {
    const config = {
      region: process.env.AWS_REGION || 'ap-south-1',
    };
    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      config.credentials = {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      };
    }
    if (process.env.AWS_S3_ENDPOINT) {
      config.endpoint = process.env.AWS_S3_ENDPOINT;
      config.forcePathStyle = true;
    }
    s3ClientInstance = new S3Client(config);
  }
  return s3ClientInstance;
};

const getSigningSecret = () =>
  process.env.STORAGE_SIGNING_SECRET || process.env.JWT_SECRET || 'campusplus_local_storage_secret';

const normalizeFolder = (folder = 'notes') => {
  const cleaned = String(folder)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  return ALL_FOLDERS.has(cleaned) ? cleaned : 'notes';
};

const isFolderPrivate = (folder, explicitPrivate) => {
  if (typeof explicitPrivate === 'boolean') return explicitPrivate;
  return PRIVATE_DOC_FOLDERS.has(normalizeFolder(folder));
};

const validateUploadDescriptor = ({ folder = 'notes', mimeType = '', size = 0, originalName = '' }) => {
  const normalizedFolder = normalizeFolder(folder);
  const ext = path.extname(String(originalName || '')).toLowerCase();
  const normalizedMime = String(mimeType || '').toLowerCase();

  if (size <= 0) {
    return { valid: false, message: 'Uploaded file is empty.' };
  }

  if (['.exe', '.bat', '.cmd', '.sh', '.msi', '.dll', '.ps1'].includes(ext)) {
    return { valid: false, message: 'Executable files are not permitted.' };
  }

  if (normalizedFolder === 'assets-3d') {
    const validModelExt = ext === '.glb' || ext === '.gltf';
    if (!validModelExt && !ALLOWED_MODEL_MIME.has(normalizedMime)) {
      return { valid: false, message: 'Only .glb or .gltf 3D assets are permitted in assets-3d.' };
    }
    if (size > MAX_MODEL_BYTES) {
      return {
        valid: false,
        message: `3D asset exceeds maximum limit of ${Math.round(MAX_MODEL_BYTES / (1024 * 1024))}MB.`,
      };
    }
    return { valid: true, folder: normalizedFolder };
  }

  if (PUBLIC_ASSET_FOLDERS.has(normalizedFolder)) {
    if (!ALLOWED_IMAGE_MIME.has(normalizedMime)) {
      return {
        valid: false,
        message: `Unsupported image type '${normalizedMime}'. Allowed: JPEG, PNG, WebP, GIF, SVG.`,
      };
    }
    if (size > MAX_IMAGE_BYTES) {
      return {
        valid: false,
        message: `Image file exceeds maximum limit of ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))}MB.`,
      };
    }
    return { valid: true, folder: normalizedFolder };
  }

  // Private document folders (notes, library-docs, etc.)
  if (!ALLOWED_DOC_MIME.has(normalizedMime)) {
    return {
      valid: false,
      message: `Unsupported document type '${normalizedMime}'. Allowed: PDF, Office Docs, TXT, CSV, ZIP, Images.`,
    };
  }
  if (size > MAX_DOC_BYTES) {
    return {
      valid: false,
      message: `Document exceeds maximum limit of ${Math.round(MAX_DOC_BYTES / (1024 * 1024))}MB.`,
    };
  }
  return { valid: true, folder: normalizedFolder };
};

const buildObjectKey = ({ folder = 'notes', originalName = 'file.bin', isPrivate }) => {
  const normalizedFolder = normalizeFolder(folder);
  const visibilityPrefix = isFolderPrivate(normalizedFolder, isPrivate) ? 'private' : 'public';
  const safeName = path
    .basename(String(originalName || 'file.bin'))
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
  const rand = crypto.randomBytes(6).toString('hex');
  return `${visibilityPrefix}/${normalizedFolder}/${Date.now()}-${rand}-${safeName}`;
};

const resolveLocalPathFromKey = (key) => {
  const cleanKey = String(key || '').replace(/^\/+/, '');
  const resolved = path.resolve(LOCAL_UPLOAD_ROOT, cleanKey);
  if (!resolved.startsWith(LOCAL_UPLOAD_ROOT)) {
    throw new Error('Invalid storage key traversal rejected');
  }
  return resolved;
};

const getPublicAssetUrl = (key) => {
  if (!key) return '';
  if (/^https?:\/\//i.test(key)) return key;
  const cleanKey = String(key).replace(/^\/+/, '');
  const cfDomain = process.env.AWS_CLOUDFRONT_DOMAIN?.replace(/\/+$/, '');
  if (cfDomain) {
    const normalizedCf = cfDomain.startsWith('http') ? cfDomain : `https://${cfDomain}`;
    return `${normalizedCf}/${cleanKey}`;
  }
  return `/uploads/${cleanKey}`;
};

const createLocalSignedToken = ({ key, fileName = '', expiresInSeconds = 300 }) => {
  const exp = Date.now() + Math.min(900, Math.max(30, Number(expiresInSeconds) || 300)) * 1000;
  const payload = Buffer.from(JSON.stringify({ key, fileName, exp })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
};

const verifyLocalDownloadToken = (token) => {
  if (!token || !String(token).includes('.')) return null;
  const [payload, sig] = String(token).split('.');
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.key || !decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
};

const uploadBuffer = async ({ buffer, originalName, mimeType, folder = 'notes', isPrivate }) => {
  const size = buffer ? buffer.length : 0;
  const check = validateUploadDescriptor({ folder, mimeType, size, originalName });
  if (!check.valid) {
    const err = new Error(check.message);
    err.statusCode = 400;
    throw err;
  }

  const priv = isFolderPrivate(check.folder, isPrivate);
  const key = buildObjectKey({ folder: check.folder, originalName, isPrivate: priv });

  if (isS3Configured()) {
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        ServerSideEncryption: 'AES256',
      })
    );

    const url = priv ? await getSignedDownloadUrl({ key, fileName: originalName, isPrivate: true }) : getPublicAssetUrl(key);
    return {
      key,
      provider: 's3',
      bucket: process.env.AWS_S3_BUCKET,
      size,
      mimeType,
      isPrivate: priv,
      url,
    };
  }

  const targetPath = resolveLocalPathFromKey(key);
  await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.promises.writeFile(targetPath, buffer);

  const url = priv ? await getSignedDownloadUrl({ key, fileName: originalName, isPrivate: true }) : getPublicAssetUrl(key);
  return {
    key,
    provider: 'local',
    bucket: 'local-disk',
    size,
    mimeType,
    isPrivate: priv,
    url,
  };
};

const createPresignedUpload = async ({
  originalName,
  mimeType,
  size,
  folder = 'notes',
  isPrivate,
  expiresInSeconds = 180,
}) => {
  const check = validateUploadDescriptor({ folder, mimeType, size: Number(size || 0), originalName });
  if (!check.valid) {
    const err = new Error(check.message);
    err.statusCode = 400;
    throw err;
  }

  const ttl = Math.min(600, Math.max(60, Number(expiresInSeconds) || 180));
  const priv = isFolderPrivate(check.folder, isPrivate);
  const key = buildObjectKey({ folder: check.folder, originalName, isPrivate: priv });

  if (isS3Configured()) {
    const client = getS3Client();
    const command = new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      ContentType: mimeType,
      ServerSideEncryption: 'AES256',
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: ttl });
    return {
      provider: 's3',
      method: 'PUT',
      key,
      uploadUrl,
      expiresInSeconds: ttl,
      isPrivate: priv,
      publicUrl: priv ? null : getPublicAssetUrl(key),
    };
  }

  // Local fallback directs client to authenticated multipart upload endpoint
  return {
    provider: 'local',
    method: 'POST',
    key,
    uploadUrl: '/api/storage/upload',
    expiresInSeconds: ttl,
    isPrivate: priv,
    publicUrl: priv ? null : getPublicAssetUrl(key),
  };
};

const getSignedDownloadUrl = async ({ key, fileName = '', isPrivate = true, expiresInSeconds = 300 }) => {
  if (!key) return null;
  if (/^https?:\/\//i.test(key)) return key;

  if (!isPrivate && process.env.AWS_CLOUDFRONT_DOMAIN) {
    return getPublicAssetUrl(key);
  }

  const ttl = Math.min(900, Math.max(30, Number(expiresInSeconds) || 300));

  if (isS3Configured()) {
    const client = getS3Client();
    const disposition = fileName
      ? `attachment; filename="${String(fileName).replace(/["\\]/g, '_')}"`
      : undefined;

    const command = new GetObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      ...(disposition ? { ResponseContentDisposition: disposition } : {}),
    });
    return getSignedUrl(client, command, { expiresIn: ttl });
  }

  const token = createLocalSignedToken({ key, fileName, expiresInSeconds: ttl });
  return `/api/storage/local-download/${token}`;
};

const deleteObject = async (key) => {
  if (!key || /^https?:\/\//i.test(key)) return false;

  if (isS3Configured()) {
    const client = getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
      })
    );
    return true;
  }

  try {
    const targetPath = resolveLocalPathFromKey(key);
    if (fs.existsSync(targetPath)) {
      await fs.promises.unlink(targetPath);
      return true;
    }
  } catch {
    return false;
  }
  return false;
};

const getStorageHealth = async () => {
  const cfDomain = process.env.AWS_CLOUDFRONT_DOMAIN || null;
  if (!isS3Configured()) {
    return {
      provider: 'local',
      status: 'connected',
      bucket: 'local-disk',
      privateBucket: true,
      cloudfrontDomain: cfDomain,
    };
  }

  try {
    const client = getS3Client();
    await client.send(new HeadBucketCommand({ Bucket: process.env.AWS_S3_BUCKET }));
    return {
      provider: 's3',
      status: 'connected',
      bucket: process.env.AWS_S3_BUCKET,
      region: process.env.AWS_REGION || 'ap-south-1',
      privateBucket: true,
      cloudfrontDomain: cfDomain,
    };
  } catch (err) {
    return {
      provider: 's3',
      status: 'degraded',
      bucket: process.env.AWS_S3_BUCKET,
      privateBucket: true,
      cloudfrontDomain: cfDomain,
      error: err.message,
    };
  }
};

module.exports = {
  LOCAL_UPLOAD_ROOT,
  MAX_IMAGE_BYTES,
  MAX_DOC_BYTES,
  MAX_MODEL_BYTES,
  isS3Configured,
  validateUploadDescriptor,
  buildObjectKey,
  resolveLocalPathFromKey,
  getPublicAssetUrl,
  verifyLocalDownloadToken,
  uploadBuffer,
  createPresignedUpload,
  getSignedDownloadUrl,
  deleteObject,
  getStorageHealth,
};
