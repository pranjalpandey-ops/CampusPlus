const fs = require('fs');
const path = require('path');
const {
  uploadBuffer,
  createPresignedUpload,
  getSignedDownloadUrl,
  verifyLocalDownloadToken,
  resolveLocalPathFromKey,
  deleteObject,
  getPublicAssetUrl,
} = require('../services/storageService');
const { logActivity } = require('../services/activityLogger');

const PRIVILEGED_DELETE_ROLES = new Set([
  'super_admin',
  'admin',
  'librarian',
  'canteen_owner',
  'club_admin',
  'teacher',
]);

// @desc   Upload file directly to configured storage (S3 private bucket or local disk fallback)
// @route  POST /api/storage/upload
const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file attached.' });
    }

    const folder = req.body.folder || req.query.folder || 'notes';
    const isPrivate =
      req.body.isPrivate !== undefined ? String(req.body.isPrivate) === 'true' : undefined;

    const uploaded = await uploadBuffer({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      folder,
      isPrivate,
    });

    await logActivity({
      actor: req.user,
      action: 'STORAGE_FILE_UPLOADED',
      module: 'SYSTEM',
      targetModel: 'StorageObject',
      summary: `Uploaded ${uploaded.key} via ${uploaded.provider}`,
    });

    return res.status(201).json({
      success: true,
      file: uploaded,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc   Generate short-lived presigned upload URL for direct-to-S3 or signed upload flow
// @route  POST /api/storage/presign-upload
const presignUpload = async (req, res) => {
  try {
    const { originalName, mimeType, size, folder = 'notes', isPrivate, expiresInSeconds } = req.body;
    if (!originalName || !mimeType || size === undefined) {
      return res.status(400).json({
        success: false,
        message: 'originalName, mimeType, and size are required.',
      });
    }

    const presigned = await createPresignedUpload({
      originalName,
      mimeType,
      size: Number(size),
      folder,
      isPrivate,
      expiresInSeconds,
    });

    return res.status(200).json({
      success: true,
      ...presigned,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc   Generate short-lived signed download URL (private objects) or CloudFront CDN URL (public objects)
// @route  GET /api/storage/signed-url
const getSignedAccessUrl = async (req, res) => {
  try {
    const { key, fileName, isPrivate = 'true', expiresInSeconds = 300 } = req.query;
    if (!key) {
      return res.status(400).json({ success: false, message: 'Storage key is required.' });
    }

    const priv = String(isPrivate) !== 'false';
    const url = priv
      ? await getSignedDownloadUrl({
          key: String(key),
          fileName: fileName ? String(fileName) : '',
          isPrivate: true,
          expiresInSeconds: Number(expiresInSeconds),
        })
      : getPublicAssetUrl(String(key));

    return res.status(200).json({
      success: true,
      key,
      isPrivate: priv,
      url,
      expiresInSeconds: priv ? Math.min(900, Math.max(30, Number(expiresInSeconds) || 300)) : null,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Verify HMAC-signed local fallback download token & stream file cleanly
// @route  GET /api/storage/local-download/:token
const streamLocalSignedDownload = async (req, res) => {
  try {
    const decoded = verifyLocalDownloadToken(req.params.token);
    if (!decoded) {
      return res.status(403).json({
        success: false,
        message: 'Signed download link is invalid or has expired.',
      });
    }

    const targetPath = resolveLocalPathFromKey(decoded.key);
    if (!fs.existsSync(targetPath)) {
      return res.status(404).json({ success: false, message: 'Stored file not found.' });
    }

    return res.download(targetPath, decoded.fileName || path.basename(targetPath));
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc   Delete stored asset (restricted to staff/admins)
// @route  DELETE /api/storage/object
const removeStoredObject = async (req, res) => {
  try {
    if (!PRIVILEGED_DELETE_ROLES.has(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Insufficient privileges to delete storage objects.' });
    }

    const key = req.body.key || req.query.key;
    if (!key) {
      return res.status(400).json({ success: false, message: 'Storage key is required.' });
    }

    const deleted = await deleteObject(String(key));
    await logActivity({
      actor: req.user,
      action: 'STORAGE_FILE_DELETED',
      module: 'SYSTEM',
      targetModel: 'StorageObject',
      summary: `Deleted storage key '${key}' (${deleted ? 'removed' : 'not found'})`,
    });

    return res.status(200).json({
      success: true,
      deleted,
      key,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  uploadFile,
  presignUpload,
  getSignedAccessUrl,
  streamLocalSignedDownload,
  removeStoredObject,
};
