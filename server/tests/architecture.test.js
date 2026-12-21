const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_campusplus';
process.env.RAZORPAY_KEY_ID = 'rzp_test_unit_key';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_unit_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_webhook_unit_secret';
process.env.STORAGE_PROVIDER = 'local';
process.env.ELASTICSEARCH_ENABLED = 'false';

const { app } = require('../server');
const User = require('../models/User');
const Book = require('../models/Book');
const Canteen = require('../models/Canteen');
const MenuItem = require('../models/MenuItem');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const VenueBooking = require('../models/VenueBooking');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const StudyNote = require('../models/StudyNote');
const StudyPodBooking = require('../models/StudyPodBooking');

const cacheService = require('../services/cacheService');
const storageService = require('../services/storageService');
const esService = require('../services/elasticsearchService');
const { createRateLimiter } = require('../middleware/rateLimitMiddleware');

let mongod;
let httpServer;
let baseUrl;

const apiRequest = async (path, options = {}) => {
  const { method = 'GET', body, token, headers = {} } = options;
  const reqHeaders = { ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;
  let payload = body;
  if (body && !(body instanceof FormData) && typeof body === 'object' && !Buffer.isBuffer(body)) {
    reqHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, { method, headers: reqHeaders, body: payload });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, headers: res.headers, data: json };
};

describe('Campus+ Production Architecture & Workflow Suite', () => {
  let studentA;
  let studentB;
  let librarian;
  let teacher;
  let canteenOwner;
  let superAdmin;
  let canteenDoc;
  let menuItemDoc;
  let bookDoc;
  let eventDoc;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());

    await Promise.all([
      User.syncIndexes(),
      Book.syncIndexes(),
      Event.syncIndexes(),
      EventRegistration.syncIndexes(),
      VenueBooking.syncIndexes(),
      Order.syncIndexes(),
      Payment.syncIndexes(),
      StudyNote.syncIndexes(),
      StudyPodBooking.syncIndexes(),
    ]);

    canteenDoc = await Canteen.create({
      name: 'Main Canteen',
      slug: 'main-canteen',
      location: 'Academic Block A',
      description: 'Test Canteen',
    });

    studentA = await User.create({
      name: 'Student Alpha',
      email: 'alpha@campusplus.edu',
      password: 'password123',
      role: 'student',
      enrollmentNo: 'EN-101',
      branch: 'CSE',
    });

    studentB = await User.create({
      name: 'Student Beta',
      email: 'beta@campusplus.edu',
      password: 'password123',
      role: 'student',
      enrollmentNo: 'EN-102',
      branch: 'ECE',
    });

    librarian = await User.create({
      name: 'Chief Librarian',
      email: 'lib@campusplus.edu',
      password: 'password123',
      role: 'librarian',
      enrollmentNo: 'LIB-101',
    });

    teacher = await User.create({
      name: 'Prof. Teacher',
      email: 'prof@campusplus.edu',
      password: 'password123',
      role: 'teacher',
      branch: 'CSE',
      enrollmentNo: 'FAC-101',
    });

    canteenOwner = await User.create({
      name: 'Canteen Owner',
      email: 'owner@campusplus.edu',
      password: 'password123',
      role: 'canteen_owner',
      canteenId: canteenDoc._id,
      enrollmentNo: 'CAN-101',
    });

    superAdmin = await User.create({
      name: 'Super Admin',
      email: 'super@campusplus.edu',
      password: 'password123',
      role: 'super_admin',
      enrollmentNo: 'ADM-101',
    });

    const login = async (email) => {
      const r = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password: 'password123' },
      });
      return r.data.token;
    };

    httpServer = http.createServer(app);
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const addr = httpServer.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;

    studentA.token = await login(studentA.email);
    studentB.token = await login(studentB.email);
    librarian.token = await login(librarian.email);
    teacher.token = await login(teacher.email);
    canteenOwner.token = await login(canteenOwner.email);
    superAdmin.token = await login(superAdmin.email);

    menuItemDoc = await MenuItem.create({
      canteen: canteenDoc._id,
      canteenSlug: 'main-canteen',
      name: 'Masala Dosa',
      description: 'Crispy South Indian dosa',
      image: '/uploads/food-images/dosa.jpg',
      category: 'Breakfast',
      price: 80,
      isAvailable: true,
      availableQuantity: 2,
      totalStock: 10,
      dailyLimit: 10,
    });

    bookDoc = await Book.create({
      bookId: 'BK-9001',
      title: 'Operating System Concepts',
      author: 'Silberschatz',
      category: 'Computer Science',
      section: 'Computer Science',
      rack: 'CS-01',
      shelf: '1',
      totalCopies: 1,
      availableCopies: 1,
      issuedCopies: 0,
    });

    eventDoc = await Event.create({
      title: 'AI Systems Workshop',
      description: 'Hands-on AI workshop',
      bannerImage: '/uploads/event-banners/ai-workshop.jpg',
      clubName: 'IGNITE Club',
      venue: 'Auditorium',
      eventDate: new Date(Date.now() + 86400000 * 5),
      dateDisplay: 'Oct 20, 2026',
      capacity: 1,
      registeredCount: 0,
      status: 'Upcoming',
    });
  });

  after(async () => {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('reports live multi-service health and readiness', async () => {
    const res = await apiRequest('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'online');
    assert.equal(res.data.services.mongodb.status, 'connected');
    assert.equal(res.data.services.storage.provider, 'local');
    assert.equal(res.data.services.elasticsearch.status, 'disabled');

    const ready = await apiRequest('/api/health/ready');
    assert.equal(ready.status, 200);
    assert.equal(ready.data.ready, true);
  });

  it('enforces RBAC and forces public registration role to student', async () => {
    const reg = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Attempt Escalation',
        email: 'escalate@campusplus.edu',
        password: 'password123',
        role: 'super_admin',
        enrollmentNo: 'EN-999',
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, 'student');

    const forbiddenAdmin = await apiRequest('/api/admin/stats', { token: studentA.token });
    assert.equal(forbiddenAdmin.status, 403);

    const allowedAdmin = await apiRequest('/api/admin/stats', { token: superAdmin.token });
    assert.equal(allowedAdmin.status, 200);
    assert.equal(typeof allowedAdmin.data.stats.totalStudents, 'number');
  });

  it('prevents concurrent event overbooking and duplicate registration', async () => {
    const [r1, r2] = await Promise.all([
      apiRequest(`/api/events/${eventDoc._id}/register`, { method: 'POST', token: studentA.token }),
      apiRequest(`/api/events/${eventDoc._id}/register`, { method: 'POST', token: studentB.token }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 400]);

    const refreshed = await Event.findById(eventDoc._id);
    assert.equal(refreshed.registeredCount, 1);

    // Duplicate registration attempt by same user is blocked
    const winnerToken = r1.status === 201 ? studentA.token : studentB.token;
    const dup = await apiRequest(`/api/events/${eventDoc._id}/register`, {
      method: 'POST',
      token: winnerToken,
    });
    assert.equal(dup.status, 400);
  });

  it('prevents concurrent library book overselling', async () => {
    const [i1, i2] = await Promise.all([
      apiRequest('/api/library/issue', {
        method: 'POST',
        token: librarian.token,
        body: { bookId: String(bookDoc._id), studentId: String(studentA._id) },
      }),
      apiRequest('/api/library/issue', {
        method: 'POST',
        token: librarian.token,
        body: { bookId: String(bookDoc._id), studentId: String(studentB._id) },
      }),
    ]);

    const statuses = [i1.status, i2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    const refreshedBook = await Book.findById(bookDoc._id);
    assert.equal(refreshedBook.availableCopies, 0);
    assert.equal(refreshedBook.issuedCopies, 1);
  });

  it('prevents overlapping venue bookings cleanly', async () => {
    const b1 = await apiRequest('/api/venues/book', {
      method: 'POST',
      token: superAdmin.token,
      body: {
        venueName: 'Main Auditorium',
        eventTitle: 'Morning Keynote',
        date: '2026-11-15',
        startTime: '10:00 AM',
        endTime: '12:00 PM',
      },
    });
    assert.equal(b1.status, 201);

    const b2 = await apiRequest('/api/venues/book', {
      method: 'POST',
      token: superAdmin.token,
      body: {
        venueName: 'Main Auditorium',
        eventTitle: 'Overlapping Talk',
        date: '2026-11-15',
        startTime: '11:00 AM',
        endTime: '01:00 PM',
      },
    });
    assert.equal(b2.status, 409);
  });

  it('handles atomic canteen stock, temporary verification code, and single-use pickup verification', async () => {
    const orderRes = await apiRequest('/api/orders', {
      method: 'POST',
      token: studentA.token,
      body: {
        items: [{ _id: String(menuItemDoc._id), quantity: 2 }],
        pickupTime: 'Now',
      },
    });
    assert.equal(orderRes.status, 201);
    const createdOrder = orderRes.data.order;
    assert.ok(/^\d{6}$/.test(createdOrder.verificationCode));

    // Stock should now be exhausted
    const outOfStockRes = await apiRequest('/api/orders', {
      method: 'POST',
      token: studentB.token,
      body: { items: [{ _id: String(menuItemDoc._id), quantity: 1 }] },
    });
    assert.equal(outOfStockRes.status, 400);

    // Verification code is cached and validates cleanly
    const verifyRes = await apiRequest('/api/orders/verify-code', {
      method: 'POST',
      token: canteenOwner.token,
      body: { verificationCode: createdOrder.verificationCode },
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.cacheHit, true);

    // Collect order & ensure replay fails
    const collectRes = await apiRequest('/api/orders/collect-verified', {
      method: 'POST',
      token: canteenOwner.token,
      body: { orderId: createdOrder._id },
    });
    assert.equal(collectRes.status, 200);

    const replayVerify = await apiRequest('/api/orders/verify-code', {
      method: 'POST',
      token: canteenOwner.token,
      body: { verificationCode: createdOrder.verificationCode },
    });
    assert.equal(replayVerify.status, 400);
  });

  it('enforces Razorpay idempotency, HMAC signature verification, and duplicate webhook safety', async () => {
    const order = await Order.create({
      orderNumber: 'CN-77701',
      transactionId: 'TXN-777011',
      verificationCode: '654321',
      user: studentA._id,
      canteen: canteenDoc._id,
      canteenName: canteenDoc.name,
      items: [{ name: 'Idli', price: 60, quantity: 1 }],
      subtotal: 60,
      totalAmount: 60,
      status: 'PLACED',
      paymentStatus: 'PENDING',
    });

    const p1 = await apiRequest('/api/payments/create-order', {
      method: 'POST',
      token: studentA.token,
      headers: { 'x-idempotency-key': 'idem-key-1' },
      body: { orderId: String(order._id), amount: 60 },
    });
    const p2 = await apiRequest('/api/payments/create-order', {
      method: 'POST',
      token: studentA.token,
      headers: { 'x-idempotency-key': 'idem-key-1' },
      body: { orderId: String(order._id), amount: 60 },
    });
    assert.equal(p1.status, 200);
    assert.equal(p2.status, 200);
    assert.equal(p1.data.razorpayOrder.id, p2.data.razorpayOrder.id);

    const rzOrderId = p1.data.razorpayOrder.id;
    const rzPaymentId = 'pay_test_99001122';

    // Forged signature must fail
    const badVerify = await apiRequest('/api/payments/verify', {
      method: 'POST',
      token: studentA.token,
      body: {
        razorpay_order_id: rzOrderId,
        razorpay_payment_id: rzPaymentId,
        razorpay_signature: 'invalid_hex_signature_0000',
        orderId: String(order._id),
      },
    });
    assert.equal(badVerify.status, 400);

    // Valid signature must succeed & be idempotent on replay
    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${rzOrderId}|${rzPaymentId}`)
      .digest('hex');

    const okVerify = await apiRequest('/api/payments/verify', {
      method: 'POST',
      token: studentA.token,
      body: {
        razorpay_order_id: rzOrderId,
        razorpay_payment_id: rzPaymentId,
        razorpay_signature: validSig,
        orderId: String(order._id),
      },
    });
    assert.equal(okVerify.status, 200);
    assert.equal(okVerify.data.order.status, 'CONFIRMED');

    const replayVerify = await apiRequest('/api/payments/verify', {
      method: 'POST',
      token: studentA.token,
      body: {
        razorpay_order_id: rzOrderId,
        razorpay_payment_id: rzPaymentId,
        razorpay_signature: validSig,
        orderId: String(order._id),
      },
    });
    assert.equal(replayVerify.status, 200);
    assert.equal(replayVerify.data.idempotent, true);

    // Webhook verification + duplicate event deduplication
    const webhookPayload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: rzPaymentId, order_id: rzOrderId } } },
    });
    const webhookSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(webhookPayload)
      .digest('hex');

    const w1 = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': webhookSig,
        'x-razorpay-event-id': 'evt_unique_1001',
      },
      body: webhookPayload,
    });
    assert.equal(w1.status, 200);

    const w2 = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': webhookSig,
        'x-razorpay-event-id': 'evt_unique_1001',
      },
      body: webhookPayload,
    });
    const w2Json = await w2.json();
    assert.equal(w2.status, 200);
    assert.equal(w2Json.duplicate, true);
  });

  it('validates cache TTL/invalidation, distributed locks, and rate limiting', async () => {
    await cacheService.cacheSet('test:group:a', { v: 1 }, 60);
    await cacheService.cacheSet('test:group:b', { v: 2 }, 60);
    assert.deepEqual(await cacheService.cacheGet('test:group:a'), { v: 1 });

    await cacheService.cacheInvalidatePrefix('test:group:');
    assert.equal(await cacheService.cacheGet('test:group:a'), null);
    assert.equal(await cacheService.cacheGet('test:group:b'), null);

    const lock1 = await cacheService.acquireDistributedLock('lock:unit:job', 30);
    const lock2 = await cacheService.acquireDistributedLock('lock:unit:job', 30);
    assert.ok(lock1);
    assert.equal(lock2, null);
    await cacheService.releaseDistributedLock('lock:unit:job', lock1);
    assert.ok(await cacheService.acquireDistributedLock('lock:unit:job', 30));

    // Rate limiter unit check
    const limiter = createRateLimiter({ windowSeconds: 60, max: 2, prefix: 'rl:unit' });
    const makeRes = () => ({
      headers: {},
      statusCode: 200,
      payload: null,
      setHeader(k, v) {
        this.headers[k] = v;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.payload = body;
        return this;
      },
    });
    const reqMock = { ip: '10.0.0.99', headers: {} };
    let nextCount = 0;
    await limiter(reqMock, makeRes(), () => { nextCount += 1; });
    await limiter(reqMock, makeRes(), () => { nextCount += 1; });
    const blockedRes = makeRes();
    await limiter(reqMock, blockedRes, () => { nextCount += 1; });
    assert.equal(nextCount, 2);
    assert.equal(blockedRes.statusCode, 429);
  });

  it('validates storage MIME/size rules, private access control, and short-lived signed URLs', async () => {
    const exeCheck = storageService.validateUploadDescriptor({
      folder: 'notes',
      mimeType: 'application/x-msdownload',
      size: 1024,
      originalName: 'malware.exe',
    });
    assert.equal(exeCheck.valid, false);

    const form = new FormData();
    form.append('title', 'Kernel Architecture Notes');
    form.append('subject', 'Operating Systems');
    form.append(
      'file',
      new Blob([Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n')], { type: 'application/pdf' }),
      'os-notes.pdf'
    );

    const uploadRes = await apiRequest('/api/notes', {
      method: 'POST',
      token: teacher.token,
      body: form,
    });
    assert.equal(uploadRes.status, 201);
    const note = uploadRes.data.note;
    assert.ok(note.storageKey.startsWith('private/notes/'));

    // Direct unauthenticated static read of private storage folder is blocked
    const directBlocked = await apiRequest(`/uploads/${note.storageKey}`);
    assert.equal(directBlocked.status, 403);

    // Authenticated signed URL issuance & download
    const signedMeta = await apiRequest(`/api/notes/${note._id}/download?mode=json`, {
      token: studentA.token,
    });
    assert.equal(signedMeta.status, 200);
    assert.ok(signedMeta.data.signedUrl.includes('/api/storage/local-download/'));

    const dl = await fetch(`${baseUrl}${signedMeta.data.signedUrl}`);
    assert.equal(dl.status, 200);
    const dlBuf = await dl.text();
    assert.ok(dlBuf.includes('%PDF-1.4'));

    // Tampered token must fail
    const badDl = await apiRequest(`${signedMeta.data.signedUrl}tampered`);
    assert.equal(badDl.status, 403);
  });

  it('keeps global search operational via MongoDB fallback and supports book pagination', async () => {
    assert.equal(esService.isElasticsearchConfigured(), false);
    const searchRes = await apiRequest('/api/search?q=Operating', { token: studentA.token });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.engine, 'mongodb');
    assert.equal(searchRes.data.results.books.length, 1);
    assert.equal(searchRes.data.results.books[0].title, 'Operating System Concepts');

    const pagedBooks = await apiRequest('/api/books?page=1&limit=1', { token: studentA.token });
    assert.equal(pagedBooks.status, 200);
    assert.equal(pagedBooks.data.books.length, 1);
    assert.equal(pagedBooks.data.pagination.page, 1);
    assert.equal(pagedBooks.data.pagination.limit, 1);
    assert.ok(pagedBooks.data.pagination.total >= 1);
  });

  it('restricts profile editing and staff provisioning (teacher, librarian, canteen_owner) exclusively to Super Admin', async () => {
    // 1. Non-super-admin cannot edit own profile via /api/auth/profile
    const studentProfileEdit = await apiRequest('/api/auth/profile', {
      method: 'PUT',
      token: studentA.token,
      body: { name: 'Hacked Name' },
    });
    assert.equal(studentProfileEdit.status, 403);

    // 2. Non-super-admin cannot provision staff via /api/admin/users
    const studentCreateStaff = await apiRequest('/api/admin/users', {
      method: 'POST',
      token: studentA.token,
      body: {
        name: 'Unauthorized Teacher',
        email: 'unauth.teach@campusplus.edu',
        password: 'password123',
        role: 'teacher',
      },
    });
    assert.equal(studentCreateStaff.status, 403);

    // 3. Super Admin creates Teacher, Librarian, and Canteen Owner
    const createdTeacher = await apiRequest('/api/admin/users', {
      method: 'POST',
      token: superAdmin.token,
      body: {
        name: 'Prof. Provisioned Teacher',
        email: 'prov.teacher@campusplus.edu',
        password: 'password123',
        role: 'teacher',
        branch: 'CSE',
      },
    });
    assert.equal(createdTeacher.status, 201);
    assert.equal(createdTeacher.data.user.role, 'teacher');

    const createdLibrarian = await apiRequest('/api/admin/users', {
      method: 'POST',
      token: superAdmin.token,
      body: {
        name: 'Provisioned Librarian',
        email: 'prov.lib@campusplus.edu',
        password: 'password123',
        role: 'librarian',
      },
    });
    assert.equal(createdLibrarian.status, 201);
    assert.equal(createdLibrarian.data.user.role, 'librarian');

    const createdCanteenOwner = await apiRequest('/api/admin/users', {
      method: 'POST',
      token: superAdmin.token,
      body: {
        name: 'Provisioned Canteen Owner',
        email: 'prov.canteen@campusplus.edu',
        password: 'password123',
        role: 'canteen_owner',
        canteenId: String(canteenDoc._id),
      },
    });
    assert.equal(createdCanteenOwner.status, 201);
    assert.equal(createdCanteenOwner.data.user.role, 'canteen_owner');
    assert.equal(String(createdCanteenOwner.data.user.canteenId), String(canteenDoc._id));

    // 4. Newly provisioned staff can immediately log in
    for (const email of ['prov.teacher@campusplus.edu', 'prov.lib@campusplus.edu', 'prov.canteen@campusplus.edu']) {
      const staffLogin = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password: 'password123' },
      });
      assert.equal(staffLogin.status, 200);
      assert.ok(staffLogin.data.token);
    }

    // 5. Super Admin updates Student profile & suspension blocks login
    const updatedStudent = await apiRequest(`/api/admin/users/${studentA._id}`, {
      method: 'PUT',
      token: superAdmin.token,
      body: { branch: 'Data Science & AI', activeStatus: false },
    });
    assert.equal(updatedStudent.status, 200);
    assert.equal(updatedStudent.data.user.branch, 'Data Science & AI');
    assert.equal(updatedStudent.data.user.activeStatus, false);

    const suspendedLogin = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: studentA.email, password: 'password123' },
    });
    assert.equal(suspendedLogin.status, 403);

    // Reactivate studentA cleanly
    const reactivate = await apiRequest(`/api/admin/users/${studentA._id}`, {
      method: 'PUT',
      token: superAdmin.token,
      body: { activeStatus: true },
    });
    assert.equal(reactivate.status, 200);
  });

  it('prevents concurrent double-booking of study pods and enforces cancellation authorization', async () => {
    const today = new Date().toISOString().split('T')[0];

    const [p1, p2] = await Promise.all([
      apiRequest('/api/library/reserve-pod', {
        method: 'POST',
        token: studentA.token,
        body: {
          podNumber: '205',
          zone: 'Deep Focus Pod Cluster A',
          timeSlot: '6:00 PM - 7:30 PM',
          bookingDate: today,
        },
      }),
      apiRequest('/api/library/reserve-pod', {
        method: 'POST',
        token: studentB.token,
        body: {
          podNumber: '205',
          zone: 'Deep Focus Pod Cluster A',
          timeSlot: '6:00 PM - 7:30 PM',
          bookingDate: today,
        },
      }),
    ]);

    const statuses = [p1.status, p2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    const winnerBooking = p1.status === 201 ? p1.data.booking : p2.data.booking;
    const ownerToken = p1.status === 201 ? studentA.token : studentB.token;
    const otherToken = p1.status === 201 ? studentB.token : studentA.token;

    // Listing endpoint reflects active reservation
    const podsList = await apiRequest(`/api/library/pods?date=${today}`, {
      token: studentA.token,
    });
    assert.equal(podsList.status, 200);
    assert.ok(podsList.data.bookings.some((b) => String(b._id) === String(winnerBooking._id)));

    // Another student cannot cancel someone else's pod reservation
    const unauthCancel = await apiRequest(`/api/library/pods/${winnerBooking._id}`, {
      method: 'DELETE',
      token: otherToken,
    });
    assert.equal(unauthCancel.status, 403);

    // Owner cancels cleanly, freeing the slot for re-reservation
    const ownerCancel = await apiRequest(`/api/library/pods/${winnerBooking._id}`, {
      method: 'DELETE',
      token: ownerToken,
    });
    assert.equal(ownerCancel.status, 200);

    const rebook = await apiRequest('/api/library/reserve-pod', {
      method: 'POST',
      token: otherToken,
      body: {
        podNumber: '205',
        zone: 'Deep Focus Pod Cluster A',
        timeSlot: '6:00 PM - 7:30 PM',
        bookingDate: today,
      },
    });
    assert.equal(rebook.status, 201);
  });

  it('blocks duplicate canteen order submissions via idempotencyKey without double-deducting stock', async () => {
    const tempDish = await MenuItem.create({
      name: 'Idempotent Paneer Wrap',
      description: 'Wrap for duplicate submission test',
      price: 90,
      image: '/uploads/food/paneer-wrap.jpg',
      category: 'Snacks',
      canteen: canteenDoc._id,
      availableQuantity: 4,
      totalStock: 10,
      isAvailable: true,
    });

    const idempotencyKey = `idem-${Date.now()}`;
    const first = await apiRequest('/api/orders', {
      method: 'POST',
      token: studentA.token,
      body: {
        items: [{ _id: String(tempDish._id), quantity: 1 }],
        pickupTime: 'Now',
        idempotencyKey,
      },
    });
    assert.equal(first.status, 201);

    const duplicate = await apiRequest('/api/orders', {
      method: 'POST',
      token: studentA.token,
      body: {
        items: [{ _id: String(tempDish._id), quantity: 1 }],
        pickupTime: 'Now',
        idempotencyKey,
      },
    });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.data.duplicate, true);

    const refreshedDish = await MenuItem.findById(tempDish._id);
    assert.equal(refreshedDish.availableQuantity, 3);
  });
});
