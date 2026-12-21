const fs = require('fs');
const path = require('path');
const StudyNote = require('../models/StudyNote');
const { notifyByFilter } = require('../services/notificationService');
const { logActivity } = require('../services/activityLogger');
const { emitGlobal } = require('../services/realtimeService');
const {
  uploadBuffer,
  getSignedDownloadUrl,
  deleteObject,
  resolveLocalPathFromKey,
} = require('../services/storageService');
const { indexDocument, removeDocument } = require('../services/elasticsearchService');

const NOTES_UPLOAD_DIR = path.join(__dirname, '../uploads/notes');
fs.mkdirSync(NOTES_UPLOAD_DIR, { recursive: true });

// @desc   Get all uploaded study notes (Students, Teachers, Super Admin)
// @route  GET /api/notes
const getNotes = async (req, res) => {
  try {
    const { search, subject, department, mine } = req.query;
    const query = {};

    if (mine === 'true' && req.user) {
      query.uploadedBy = req.user._id;
    }
    if (subject && subject !== 'ALL') {
      query.subject = new RegExp(subject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    if (department && department !== 'ALL') {
      query.department = new RegExp(department.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: regex },
        { subject: regex },
        { department: regex },
        { description: regex },
        { facultyName: regex },
        { fileName: regex },
      ];
    }

    const notes = await StudyNote.find(query)
      .populate('uploadedBy', 'name email branch role avatar')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, notes });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Upload new study notes (Teacher, Super Admin)
// @route  POST /api/notes
const createNote = async (req, res) => {
  try {
    const { title, subject, department, semester, description, externalLink } = req.body;

    if (!title || !title.trim() || !subject || !subject.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Title and Subject / Course are required.',
      });
    }

    if (!req.file && (!externalLink || !externalLink.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a document/file or provide a resource link.',
      });
    }

    let uploadedAsset = null;
    if (req.file) {
      uploadedAsset = await uploadBuffer({
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        folder: 'notes',
        isPrivate: true,
      });
    }

    const note = await StudyNote.create({
      title: title.trim(),
      subject: subject.trim(),
      department: (department || req.user.branch || 'All Departments').trim(),
      semester: (semester || 'All Semesters').trim(),
      description: (description || '').trim(),
      fileName: req.file ? req.file.originalname : '',
      storedFileName: uploadedAsset ? path.basename(uploadedAsset.key) : '',
      storageKey: uploadedAsset ? uploadedAsset.key : '',
      storageProvider: uploadedAsset ? uploadedAsset.provider : 'local',
      isPrivate: true,
      fileSize: req.file ? req.file.size : 0,
      mimeType: req.file ? req.file.mimetype : '',
      externalLink: (externalLink || '').trim(),
      uploadedBy: req.user._id,
      facultyName: req.user.name || 'Faculty',
    });

    await logActivity({
      actor: req.user,
      action: 'NOTE_UPLOADED',
      module: 'NOTES',
      targetModel: 'StudyNote',
      targetId: note._id,
      summary: `Uploaded study notes: ${note.title} (${note.subject})`,
    });

    await notifyByFilter({
      filter: { role: 'student', activeStatus: true },
      title: `📚 New Study Notes: ${note.title}`,
      message: `${req.user.name} uploaded notes for ${note.subject} (${note.department}).`,
      type: 'system',
      link: '/notes',
    });

    const populated = await StudyNote.findById(note._id).populate(
      'uploadedBy',
      'name email branch role avatar'
    );
    indexDocument('studyNote', populated || note).catch(() => {});
    emitGlobal('notes:updated', populated || note);

    return res.status(201).json({
      success: true,
      message: 'Study notes uploaded and shared with students!',
      note: populated || note,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};

// @desc   Download note file attachment
// @route  GET /api/notes/:id/download
const downloadNote = async (req, res) => {
  try {
    const note = await StudyNote.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    if (!note.storageKey && !note.storedFileName) {
      if (note.externalLink) {
        note.downloads += 1;
        await note.save();
        return res.redirect(note.externalLink);
      }
      return res.status(404).json({ success: false, message: 'No downloadable file attached' });
    }

    note.downloads += 1;
    await note.save();

    if (note.storageKey) {
      const signedUrl = await getSignedDownloadUrl({
        key: note.storageKey,
        fileName: note.fileName || path.basename(note.storageKey),
        isPrivate: true,
        expiresInSeconds: 300,
      });

      if (req.query.mode === 'json' || req.query.signed === 'true') {
        return res.status(200).json({ success: true, signedUrl, expiresInSeconds: 300 });
      }

      if (/^https?:\/\//i.test(signedUrl)) {
        return res.redirect(signedUrl);
      }

      const localPath = resolveLocalPathFromKey(note.storageKey);
      if (fs.existsSync(localPath)) {
        return res.download(localPath, note.fileName || path.basename(localPath));
      }
    }

    const filePath = path.join(NOTES_UPLOAD_DIR, path.basename(note.storedFileName));
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Uploaded file not found on server' });
    }

    return res.download(filePath, note.fileName || note.storedFileName);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete uploaded note (Owner Teacher or Super Admin)
// @route  DELETE /api/notes/:id
const deleteNote = async (req, res) => {
  try {
    const note = await StudyNote.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    if (
      req.user.role === 'teacher' &&
      String(note.uploadedBy) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Teachers can only delete notes they uploaded.',
      });
    }

    if (note.storageKey) {
      await deleteObject(note.storageKey);
    } else if (note.storedFileName) {
      const filePath = path.join(NOTES_UPLOAD_DIR, path.basename(note.storedFileName));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await StudyNote.findByIdAndDelete(req.params.id);
    removeDocument('studyNote', req.params.id).catch(() => {});

    await logActivity({
      actor: req.user,
      action: 'NOTE_DELETED',
      module: 'NOTES',
      targetModel: 'StudyNote',
      targetId: req.params.id,
      summary: `Deleted study note: ${note.title}`,
    });

    emitGlobal('notes:updated', { deletedId: req.params.id });
    return res.status(200).json({ success: true, message: 'Study note removed' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getNotes, createNote, downloadNote, deleteNote, NOTES_UPLOAD_DIR };
