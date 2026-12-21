const express = require('express');
const router = express.Router();
const {
  getBooks,
  getMyLibrary,
  lookupBookAndStudent,
  getLibrarianRecords,
  updateLibraryTimings,
  getJournals,
  createJournal,
  issueJournal,
  returnJournal,
  deleteJournal,
  issueBook,
  renewBook,
  returnBook,
  updateFineStatus,
  getStudyPods,
  reserveStudyPod,
  cancelStudyPod,
  createBook,
  updateBook,
  deleteBook,
} = require('../controllers/libraryController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Protected Student / Campus Member Routes
router.get('/books', protect, getBooks);
router.get('/library/my-books', protect, getMyLibrary);
router.post('/library/issue', protect, issueBook);
router.post('/library/renew/:transactionId', protect, renewBook);
router.post('/library/return', protect, returnBook);
router.get('/library/pods', protect, getStudyPods);
router.post('/library/reserve-pod', protect, reserveStudyPod);
router.delete('/library/pods/:id', protect, cancelStudyPod);
router.get('/library/journals', protect, getJournals);

// Dedicated Librarian & Super Admin Portal Endpoints
router.get('/library/admin/lookup', protect, authorize('librarian', 'library_admin', 'super_admin'), lookupBookAndStudent);
router.get('/library/admin/records', protect, authorize('librarian', 'library_admin', 'super_admin'), getLibrarianRecords);
router.put('/library/admin/timings', protect, authorize('librarian', 'library_admin', 'super_admin'), updateLibraryTimings);
router.put('/library/fines/:fineId', protect, authorize('librarian', 'library_admin', 'super_admin'), updateFineStatus);
router.post('/library/journals', protect, authorize('librarian', 'library_admin', 'super_admin'), createJournal);
router.post('/library/journals/:id/issue', protect, authorize('librarian', 'library_admin', 'super_admin'), issueJournal);
router.post('/library/journals/:id/return', protect, authorize('librarian', 'library_admin', 'super_admin'), returnJournal);
router.delete('/library/journals/:id', protect, authorize('librarian', 'library_admin', 'super_admin'), deleteJournal);
router.post('/books', protect, authorize('librarian', 'library_admin', 'super_admin'), createBook);
router.put('/books/:id', protect, authorize('librarian', 'library_admin', 'super_admin'), updateBook);
router.delete('/books/:id', protect, authorize('librarian', 'library_admin', 'super_admin'), deleteBook);

module.exports = router;
