const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const Book = require('./models/Book');
const LibraryTransaction = require('./models/LibraryTransaction');
const Journal = require('./models/Journal');
const LibrarySetting = require('./models/LibrarySetting');
const Canteen = require('./models/Canteen');
const MenuItem = require('./models/MenuItem');
const Order = require('./models/Order');
const Payment = require('./models/Payment');
const Update = require('./models/Update');
const Alumni = require('./models/Alumni');
const Event = require('./models/Event');
const VenueBooking = require('./models/VenueBooking');
const AcademicCalendar = require('./models/AcademicCalendar');
const Club = require('./models/Club');
const ClubMember = require('./models/ClubMember');
const Notification = require('./models/Notification');

const seedAll = async () => {
  try {
    console.log('🌱 Starting comprehensive Campus+ RBAC data seeding...');

    // Clear existing collections
    await Promise.all([
      User.deleteMany({}),
      Book.deleteMany({}),
      LibraryTransaction.deleteMany({}),
      Journal.deleteMany({}),
      LibrarySetting.deleteMany({}),
      Canteen.deleteMany({}),
      MenuItem.deleteMany({}),
      Order.deleteMany({}),
      Payment.deleteMany({}),
      Update.deleteMany({}),
      Alumni.deleteMany({}),
      Event.deleteMany({}),
      VenueBooking.deleteMany({}),
      AcademicCalendar.deleteMany({}),
      Club.deleteMany({}),
      ClubMember.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    // 1. Create Canteens
    const mainCanteen = await Canteen.create({
      name: 'Main Canteen',
      slug: 'main-canteen',
      location: 'Central Food Court • Ground Floor',
      rating: 4.8,
      operatingHours: '08:00 AM - 09:00 PM',
      avgWaitTime: '4 mins',
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=600',
    });

    const ccdCanteen = await Canteen.create({
      name: 'Café Coffee Day Lounge',
      slug: 'ccd-lounge',
      location: 'Innovation Tower • Block B',
      rating: 4.9,
      operatingHours: '07:30 AM - 11:00 PM',
      avgWaitTime: '3 mins',
      image: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&q=80&w=600',
    });

    const juiceCanteen = await Canteen.create({
      name: 'Pure Juice & Health Bar',
      slug: 'juice-corner',
      location: 'Sports Complex Wing',
      rating: 4.7,
      operatingHours: '06:30 AM - 08:30 PM',
      avgWaitTime: '2 mins',
      image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&q=80&w=600',
    });

    const foodCourtCanteen = await Canteen.create({
      name: 'Global Food Court Pavilion',
      slug: 'food-court',
      location: 'Student Activity Center',
      rating: 4.6,
      operatingHours: '09:00 AM - 10:00 PM',
      avgWaitTime: '5 mins',
      image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=600',
    });

    // 2. Create Clubs
    const igniteClub = await Club.create({
      name: 'IGNITE Technical Club',
      slug: 'ignite-club',
      category: 'Technical',
      coordinatorName: 'Priya Sharma',
      coordinatorEmail: 'priya.sharma@campusplus.edu',
      description: 'Premier campus technological ecosystem driving AI/ML hackathons, robotics incubations, and open-source systems development.',
      bannerImage: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&q=80&w=800',
      logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=200',
      membersCount: 420,
      meetingSchedule: 'Wednesdays @ 5:30 PM (Seminar Hall B)',
      recruitmentEnabled: false,
      recruitmentNotice: 'Recruitment is currently locked for the Spring cycle. Stay tuned for Autumn recruitment.',
    });

    const codingClub = await Club.create({
      name: 'ACM Student Chapter',
      slug: 'acm-chapter',
      category: 'Technical',
      coordinatorName: 'Vikram Mehta',
      coordinatorEmail: 'vikram.club@campusplus.edu',
      description: 'Algorithmics, Data Structures, ICPC training camps, and systems engineering summits.',
      bannerImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80&w=800',
      logo: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&q=80&w=200',
      membersCount: 310,
      meetingSchedule: 'Fridays @ 4:00 PM',
      recruitmentEnabled: false,
    });

    // 3. Create Alumni Directory
    const rahulAlumni = await Alumni.create({
      name: 'Rahul Sharma',
      email: 'rahul.alumni@campusplus.edu',
      graduationYear: 2022,
      branch: 'Computer Science & Engineering',
      currentCompany: 'Google DeepMind',
      jobTitle: 'Senior Machine Learning Systems Engineer',
      location: 'Mountain View, CA / Bengaluru Hub',
      skills: ['Distributed PyTorch', 'Transformer Architecture', 'LLM Acceleration', 'Go / C++'],
      bio: 'Alumnus of Class of 2022. Building multi-modal foundation models and low-latency transformer inference pipelines at Google DeepMind.',
      achievements: [
        'ICPC World Finalist 2021',
        'Published 3 IEEE NeurIPS Workshop Papers',
        'Top 1% Campus Merit Scholar',
      ],
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
      linkedinUrl: 'https://www.linkedin.com/in/rahul-sharma-deepmind-campusplus-demo',
      isFeatured: true,
      kudosCount: 540,
    });

    const ananyaAlumni = await Alumni.create({
      name: 'Ananya Deshmukh',
      email: 'ananya.alumni@campusplus.edu',
      graduationYear: 2021,
      branch: 'Information Technology',
      currentCompany: 'Stripe',
      jobTitle: 'Staff Backend Infrastructure Architect',
      location: 'Seattle, WA',
      skills: ['Distributed Financial Ledger', 'High Throughput API', 'Kafka Streams', 'Rust'],
      bio: 'Designing ultra-reliable payment routing engines and real-time ledger consistency algorithms at Stripe.',
      achievements: ['Dean Gold Medalist 2021', 'Led IGNITE Club to National Smart India Hackathon Championship'],
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400',
      linkedinUrl: 'https://www.linkedin.com/in/ananya-deshmukh-stripe-demo',
      isFeatured: true,
      kudosCount: 420,
    });

    // 4. Create Users for all 8 Roles
    const salt = await bcrypt.genSalt(10);
    const defaultPassword = await bcrypt.hash('password123', salt);

    // 4.1 Student
    const studentUser = await User.create({
      name: 'Aarav Patel',
      email: 'aarav.patel@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'STU2026-CS104',
      branch: 'Computer Science & Engineering',
      year: '3rd Year (Class of 2026)',
      phone: '+91 98765 43210',
      role: 'student',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=300',
      mealCredits: 850,
      quickPassId: 'CP-5849',
    });

    // 4.2 Teacher
    const teacherUser = await User.create({
      name: 'Prof. Rajesh Verma',
      email: 'prof.verma@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'FAC-CSE-019',
      branch: 'Department of Computer Science',
      year: 'Senior Faculty & Research Head',
      phone: '+91 98112 34567',
      role: 'teacher',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300',
      quickPassId: 'FAC-9912',
    });

    // 4.3 Librarian
    const librarianUser = await User.create({
      name: 'Dr. Meenakshi Sundaram',
      email: 'library.admin@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'LIB-HEAD-001',
      branch: 'Central Library Directorate',
      year: 'Chief University Librarian',
      phone: '+91 98450 11223',
      role: 'librarian',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=300',
      quickPassId: 'LIB-001',
    });

    // 4.4 Canteen Owners (Individual logins per vendor)
    const mainCanteenOwner = await User.create({
      name: 'Suresh Kumar (Main Canteen)',
      email: 'canteen.main@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'VEND-MAIN-01',
      branch: 'Dining Operations',
      role: 'canteen_owner',
      canteenId: mainCanteen._id,
      canteenName: mainCanteen.name,
      canteenSlug: mainCanteen.slug,
      avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=300',
    });

    const ccdCanteenOwner = await User.create({
      name: 'Kavita Roy (CCD Lounge)',
      email: 'canteen.ccd@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'VEND-CCD-02',
      branch: 'Dining Operations',
      role: 'canteen_owner',
      canteenId: ccdCanteen._id,
      canteenName: ccdCanteen.name,
      canteenSlug: ccdCanteen.slug,
      avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&q=80&w=300',
    });

    const juiceCanteenOwner = await User.create({
      name: 'Ramesh Patel (Juice Bar)',
      email: 'canteen.juice@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'VEND-JUICE-03',
      branch: 'Dining Operations',
      role: 'canteen_owner',
      canteenId: juiceCanteen._id,
      canteenName: juiceCanteen.name,
      canteenSlug: juiceCanteen.slug,
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300',
    });

    const foodCourtOwner = await User.create({
      name: 'Vikram Sethi (Food Court)',
      email: 'canteen.foodcourt@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'VEND-FC-04',
      branch: 'Dining Operations',
      role: 'canteen_owner',
      canteenId: foodCourtCanteen._id,
      canteenName: foodCourtCanteen.name,
      canteenSlug: foodCourtCanteen.slug,
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=300',
    });

    // 4.5 Club Admin
    const clubAdminUser = await User.create({
      name: 'Priya Sharma',
      email: 'priya.sharma@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'STU2025-CS042',
      branch: 'Computer Science & Engineering',
      year: '4th Year (Class of 2025)',
      phone: '+91 98223 99881',
      role: 'club_admin',
      clubId: igniteClub._id,
      clubName: igniteClub.name,
      clubSlug: igniteClub.slug,
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=300',
    });

    // 4.6 Club Sub-Admin
    const clubSubAdminUser = await User.create({
      name: 'Rohan Deshmukh',
      email: 'rohan.sub@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'STU2026-IT088',
      branch: 'Information Technology',
      year: '3rd Year (Class of 2026)',
      phone: '+91 97654 32190',
      role: 'club_sub_admin',
      clubId: igniteClub._id,
      clubName: igniteClub.name,
      clubSlug: igniteClub.slug,
      subAdminPermissions: {
        canManageMembers: true,
        canManageUpdates: true,
        canManageClubInfo: false,
        canViewReports: true,
      },
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&q=80&w=300',
    });

    // Update club subAdmins list
    igniteClub.leadAdmin = clubAdminUser._id;
    igniteClub.subAdmins = [
      {
        user: clubSubAdminUser._id,
        name: clubSubAdminUser.name,
        email: clubSubAdminUser.email,
        permissions: clubSubAdminUser.subAdminPermissions,
      },
    ];
    await igniteClub.save();

    // 4.7 Super Admin
    const superAdminUser = await User.create({
      name: 'Dr. Alok Nath (Super Admin)',
      email: 'admin@campusplus.edu',
      password: 'password123',
      enrollmentNo: 'ROOT-SUPER-001',
      branch: 'Office of Academic Affairs & Governance',
      year: 'Dean & Root Administrator',
      phone: '+91 98100 00001',
      role: 'super_admin',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300',
      quickPassId: 'ROOT-001',
    });

    console.log('🌱 Seeded alumni directory.');

    // 5. Create Library Inventory & Books
    const booksData = [
      {
        bookId: 'BK-CS-101',
        isbn: '978-0133591620',
        title: 'Operating System Concepts (Dinosaur Book)',
        author: 'Abraham Silberschatz, Peter Galvin, Greg Gagne',
        publisher: 'Wiley Global Education',
        edition: '10th Edition',
        publicationYear: 2021,
        category: 'Computer Science',
        section: 'Computer Science',
        rack: 'CS-04',
        shelf: '2',
        shelfLocation: 'Rack CS-04 • Shelf 2',
        condition: 'Good',
        totalCopies: 6,
        availableCopies: 4,
        issuedCopies: 2,
        coverImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
      },
      {
        bookId: 'BK-CS-102',
        isbn: '978-0262033848',
        title: 'Introduction to Algorithms (CLRS)',
        author: 'Thomas H. Cormen, Charles Leiserson, Ronald Rivest, Clifford Stein',
        publisher: 'MIT Press',
        edition: '4th Edition',
        publicationYear: 2022,
        category: 'Computer Science',
        section: 'Computer Science',
        rack: 'CS-01',
        shelf: '1',
        shelfLocation: 'Rack CS-01 • Shelf 1',
        condition: 'New',
        totalCopies: 8,
        availableCopies: 5,
        issuedCopies: 3,
        coverImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
      },
      {
        bookId: 'BK-ENG-201',
        isbn: '978-0134444406',
        title: 'Computer Networks: A Systems Approach',
        author: 'Larry L. Peterson, Bruce S. Davie',
        publisher: 'Morgan Kaufmann / Elsevier',
        edition: '6th Edition',
        publicationYear: 2021,
        category: 'Engineering',
        section: 'Engineering',
        rack: 'ENG-08',
        shelf: '3',
        shelfLocation: 'Rack ENG-08 • Shelf 3',
        condition: 'Good',
        totalCopies: 5,
        availableCopies: 3,
        issuedCopies: 2,
        coverImage: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=400',
      },
      {
        bookId: 'BK-MATH-301',
        isbn: '978-0073383095',
        title: 'Discrete Mathematics and Its Applications',
        author: 'Kenneth H. Rosen',
        publisher: 'McGraw-Hill Education',
        edition: '8th Edition',
        publicationYear: 2019,
        category: 'Mathematics',
        section: 'Mathematics',
        rack: 'MATH-02',
        shelf: '4',
        shelfLocation: 'Rack MATH-02 • Shelf 4',
        condition: 'Fair',
        totalCopies: 7,
        availableCopies: 6,
        issuedCopies: 1,
        coverImage: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&q=80&w=400',
      },
      {
        bookId: 'BK-RES-401',
        isbn: '978-0262035613',
        title: 'Deep Learning & Neural Networks',
        author: 'Ian Goodfellow, Yoshua Bengio, Aaron Courville',
        publisher: 'MIT Press',
        edition: '1st Edition',
        publicationYear: 2020,
        category: 'Research',
        section: 'Research',
        rack: 'RES-09',
        shelf: '1',
        shelfLocation: 'Rack RES-09 • Shelf 1',
        condition: 'New',
        totalCopies: 4,
        availableCopies: 3,
        issuedCopies: 1,
        coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&q=80&w=400',
      },
    ];

    const createdBooks = await Book.insertMany(booksData);

    // 6. Create Issued Library Transactions (Active & Overdue)
    const dueDate1 = new Date();
    dueDate1.setDate(dueDate1.getDate() + 7); // Active

    const overdueDate = new Date();
    overdueDate.setDate(overdueDate.getDate() - 5); // 5 days overdue

    await LibraryTransaction.create({
      user: studentUser._id,
      book: createdBooks[0]._id,
      issueDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      dueDate: dueDate1,
      status: 'ISSUED',
      renewalsCount: 1,
      librarian: librarianUser._id,
    });

    await LibraryTransaction.create({
      user: studentUser._id,
      book: createdBooks[1]._id,
      issueDate: new Date(Date.now() - 19 * 24 * 60 * 60 * 1000),
      dueDate: overdueDate,
      status: 'OVERDUE',
      renewalsCount: 0,
      fineAmount: 50, // 5 days * 10 fine
      librarian: librarianUser._id,
    });

    const teacherDueDate = new Date();
    teacherDueDate.setDate(teacherDueDate.getDate() + 4);
    await LibraryTransaction.create({
      user: teacherUser._id,
      book: createdBooks[2]._id,
      issueDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      dueDate: teacherDueDate,
      status: 'ISSUED',
      renewalsCount: 0,
      librarian: librarianUser._id,
    });

    // 7. Create College Journals
    await Journal.insertMany([
      {
        title: 'Deep Residual Learning and Quantized Transformer Architectures for Edge Inference',
        authors: 'Dr. Ramesh Verma, Aarav Patel',
        journalName: 'IEEE Transactions on Pattern Analysis and Machine Intelligence (TPAMI)',
        issn: '0162-8828',
        publisher: 'IEEE Computer Society',
        volume: 'Vol. 46, Issue 8',
        publicationYear: 2024,
        department: 'Computer Science & Engineering',
        section: 'Research Archival Bay 3',
        abstract: 'This paper presents novel INT8 quantization techniques for transformer attention heads deployed on battery-constrained edge devices.',
        doi: '10.1109/TPAMI.2024.339182',
        isAvailable: true,
        issuedCount: 1,
      },
      {
        title: 'Survey of Byzantine Fault Tolerance and Decentralized Ledger Consensus in Smart Campuses',
        authors: 'Dr. Meenakshi Sundaram, Ananya Deshmukh',
        journalName: 'ACM Computing Surveys (CSUR)',
        issn: '0360-0300',
        publisher: 'ACM Digital Library',
        volume: 'Vol. 56, Issue 3',
        publicationYear: 2024,
        department: 'Information Technology',
        section: 'Research Archival Bay 1',
        abstract: 'Comprehensive architectural comparative analysis of modern consensus protocols for high-concurrency university management systems.',
        doi: '10.1145/3610214',
        isAvailable: true,
        issuedCount: 0,
      },
    ]);

    // 8. Create Library Setting
    await LibrarySetting.create({
      openTime: '08:00 AM',
      closeTime: '09:30 PM',
      weekendTimings: '09:00 AM - 05:00 PM (Saturdays), Sundays Closed',
      workingDays: 'Monday to Saturday',
      statusMessage: 'Silent study pods and research terminal desks fully open for Spring semester.',
      lastUpdatedBy: librarianUser._id,
    });

    // 9. Create Canteen Menu Items & Specials
    const menuItemsData = [
      // Main Canteen
      {
        canteen: mainCanteen._id,
        canteenSlug: mainCanteen.slug,
        name: 'Artisan Farmhouse Woodfired Pizza',
        description: 'Hand-stretched dough topped with fresh mozzarella, sun-dried tomatoes, bell peppers & organic basil.',
        price: 180,
        category: 'Fast Food',
        isVeg: true,
        image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=400',
        isAvailable: true,
        isSpecial: true,
        availableQuantity: 35,
        preparationTime: '10-12 mins',
      },
      {
        canteen: mainCanteen._id,
        canteenSlug: mainCanteen.slug,
        name: 'Crispy Paneer Supreme Burger',
        description: 'Golden fried herb-crusted paneer patty with spicy chipotle mayo, lettuce, and pickled gherkins.',
        price: 90,
        category: 'Snacks',
        isVeg: true,
        image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400',
        isAvailable: true,
        isSpecial: false,
        preparationTime: '6-8 mins',
      },
      {
        canteen: mainCanteen._id,
        canteenSlug: mainCanteen.slug,
        name: 'South Indian Special Ghee Dosa',
        description: 'Crisp golden crepe served with freshly ground coconut chutney and hot drumstick sambar.',
        price: 65,
        category: 'Breakfast',
        isVeg: true,
        image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&q=80&w=400',
        isAvailable: true,
        isSpecial: false,
        preparationTime: '5 mins',
      },
      // CCD Lounge
      {
        canteen: ccdCanteen._id,
        canteenSlug: ccdCanteen.slug,
        name: 'Signature Hazelnut Cold Coffee',
        description: 'Double shot slow-brewed Arabica espresso blended with toasted hazelnut and velvety milk.',
        price: 95,
        category: 'Beverages',
        isVeg: true,
        image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&q=80&w=400',
        isAvailable: true,
        isSpecial: true,
        availableQuantity: 50,
        preparationTime: '3 mins',
      },
      {
        canteen: ccdCanteen._id,
        canteenSlug: ccdCanteen.slug,
        name: 'Belgian Dark Chocolate Brownie',
        description: 'Rich gooey 70% dark cocoa warm brownie with melted fudge ganache drizzle.',
        price: 80,
        category: 'Desserts',
        isVeg: true,
        image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&q=80&w=400',
        isAvailable: false, // Out of stock demo
        isSpecial: false,
        preparationTime: '2 mins',
      },
      // Juice Corner
      {
        canteen: juiceCanteen._id,
        canteenSlug: juiceCanteen.slug,
        name: 'Fresh Dragonfruit Mango Smoothie',
        description: 'Cold-pressed fresh Alphonso mango and pink dragonfruit blended with Greek yogurt and chia seeds.',
        price: 75,
        category: 'Beverages',
        isVeg: true,
        image: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&q=80&w=400',
        isAvailable: true,
        isSpecial: true,
        availableQuantity: 40,
        preparationTime: '3 mins',
      },
    ];

    const createdMenuItems = await MenuItem.insertMany(menuItemsData);

    // 10. Create Orders with 6-Digit Verification Codes & Transactions
    await Order.create({
      orderNumber: 'CN-28471',
      transactionId: 'TXN-982734',
      verificationCode: '583921',
      verificationStatus: 'UNUSED',
      user: studentUser._id,
      canteen: mainCanteen._id,
      canteenName: mainCanteen.name,
      items: [
        {
          menuItem: createdMenuItems[1]._id,
          name: 'Crispy Paneer Supreme Burger',
          price: 90,
          quantity: 2,
        },
        {
          menuItem: createdMenuItems[3]._id,
          name: 'Signature Hazelnut Cold Coffee',
          price: 95,
          quantity: 1,
        },
      ],
      subtotal: 275,
      discount: 0,
      trayLevy: 0,
      totalAmount: 275,
      pickupTime: 'Now (8 mins)',
      status: 'PREPARING',
      paymentStatus: 'SUCCESS',
      paymentMethod: 'Campus Pay / UPI',
    });

    await Order.create({
      orderNumber: 'CN-39120',
      transactionId: 'TXN-449102',
      verificationCode: '492810',
      verificationStatus: 'UNUSED',
      user: studentUser._id,
      canteen: ccdCanteen._id,
      canteenName: ccdCanteen.name,
      items: [
        {
          menuItem: createdMenuItems[3]._id,
          name: 'Signature Hazelnut Cold Coffee',
          price: 95,
          quantity: 2,
        },
      ],
      subtotal: 190,
      discount: 0,
      totalAmount: 190,
      pickupTime: 'Now (3 mins)',
      status: 'READY',
      paymentStatus: 'SUCCESS',
      paymentMethod: 'Campus Pay / UPI',
    });

    // 11. Create Official Campus Updates (Super Admin Only with 60-day expiry)
    await Update.create({
      title: 'End Semester Final Examination Schedule Published',
      content: 'The Office of the Dean of Academic Affairs has officially released the complete examination timetable for all undergraduate and postgraduate engineering batches. Practical labs commence from 15th November.',
      description: 'End semester examinations timetable released for all departments.',
      category: 'EXAM',
      priority: 'URGENT',
      pinned: true,
      createdBy: superAdminUser._id,
      authorName: 'Office of Dean & Super Admin',
      image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=600',
      expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    });

    await Update.create({
      title: 'National Smart Campus Innovation Grant 2026',
      content: 'Campus+ teams selected for the Ministry of Education Higher AI Innovation Challenge. Grants of up to ₹15,00,000 sanctioned for top autonomous student research initiatives.',
      description: 'National innovation challenge grant sanctioned for student researchers.',
      category: 'ACADEMIC',
      priority: 'HIGH',
      pinned: false,
      createdBy: superAdminUser._id,
      authorName: 'Super Admin Directorate',
      image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&q=80&w=600',
      expiresAt: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    });

    console.log('🌱 Seeded notifications & alerts.');

    // 13. Create Events & Calendar Schedule (Strictly for Student and Teacher)
    const event1Date = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const event2Date = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const holiday1Date = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const holiday2Date = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000);

    const fmtDate = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const fmtIso = (d) => d.toISOString().split('T')[0];

    await Event.create({
      title: 'IGNITE GenAI on Edge Hackathon 2026',
      clubName: 'IGNITE Technical Club',
      category: 'Hackathons',
      venue: 'Main University Auditorium & Innovation Lab',
      eventDate: event1Date,
      dateDisplay: fmtDate(event1Date),
      startTime: '04:30 PM',
      endTime: '09:00 PM',
      timeDisplay: '04:30 PM - 09:00 PM',
      description: 'Deploy quantized transformer models directly to neural processing units with live telemetry.',
      bannerImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&q=80&w=600',
      capacity: 300,
      registeredCount: 245,
      status: 'Upcoming',
    });

    await Event.create({
      title: 'ACM ICPC Regional Winter Bootcamp',
      clubName: 'ACM Student Chapter',
      category: 'Technical',
      venue: 'Seminar Hall B',
      eventDate: event2Date,
      dateDisplay: fmtDate(event2Date),
      startTime: '05:00 PM',
      endTime: '08:00 PM',
      timeDisplay: '05:00 PM - 08:00 PM',
      description: 'Masterclass on Disjoint Set Union optimizations and DAG topological dynamic programming.',
      bannerImage: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&q=80&w=600',
      capacity: 150,
      registeredCount: 120,
      status: 'Upcoming',
    });

    await VenueBooking.insertMany([
      {
        venueName: 'Main Auditorium',
        eventTitle: 'Technical Workshop & AI Demo',
        bookedBy: 'IGNITE Technical Club',
        user: clubAdminUser._id,
        date: fmtIso(new Date()),
        startTime: '04:30 PM',
        endTime: '06:00 PM',
        status: 'CONFIRMED',
        badgeText: 'Workshop Slot',
      },
      {
        venueName: 'Seminar Hall B',
        eventTitle: 'DSA Problem Solving Session',
        bookedBy: 'ACM Student Chapter',
        user: clubAdminUser._id,
        date: fmtIso(new Date(Date.now() + 1 * 24 * 60 * 60 * 1000)),
        startTime: '05:30 PM',
        endTime: '07:00 PM',
        status: 'SCHEDULED',
        badgeText: 'Coding Session',
      },
    ]);

    await AcademicCalendar.insertMany([
      {
        title: 'Winter Academic Holiday (Closed)',
        type: 'HOLIDAY',
        date: holiday1Date,
        venue: 'Campus Wide',
        description: 'Official institutional holiday across all academic blocks.',
        createdBy: superAdminUser._id,
      },
      {
        title: 'University Foundation Day Holiday',
        type: 'HOLIDAY',
        date: holiday2Date,
        venue: 'Campus Wide',
        description: 'Campus foundation celebration holiday; emergency library counter open till 1 PM.',
        createdBy: superAdminUser._id,
      },
      {
        title: 'IGNITE GenAI Edge Hackathon Kickoff',
        type: 'CLUB_EVENT',
        date: event1Date,
        startTime: '04:30 PM',
        endTime: '09:00 PM',
        venue: 'Main Auditorium',
        description: 'Official hackathon orientation and team check-in.',
        createdBy: clubAdminUser._id,
      },
    ]);

    // 14. Create Starter Notifications for student
    await Notification.create({
      user: studentUser._id,
      title: '📚 Library Operational Hours Update',
      message: 'Library will remain open from 08:00 AM to 09:30 PM Monday to Saturday.',
      type: 'library',
      link: '/library',
    });

    await Notification.create({
      user: studentUser._id,
      title: '📢 Official Announcement Released',
      message: 'End Semester Final Examination Schedule Published by Dean Office.',
      type: 'urgent',
      link: '/updates',
    });

    console.log('✅ Campus+ RBAC Data Seeding Completed Successfully!');
    console.log('--------------------------------------------------');
    console.log('🔑 TEST ACCOUNTS (Password: password123)');
    console.log('1. Student:            aarav.patel@campusplus.edu');
    console.log('2. Teacher:            prof.verma@campusplus.edu');
    console.log('3. Librarian:          library.admin@campusplus.edu');
    console.log('4. Canteen Owner Main: canteen.main@campusplus.edu');
    console.log('5. Canteen Owner CCD:  canteen.ccd@campusplus.edu');
    console.log('6. Canteen Juice:      canteen.juice@campusplus.edu');
    console.log('7. Canteen Food Court: canteen.foodcourt@campusplus.edu');
    console.log('8. Club Admin:         priya.sharma@campusplus.edu');
    console.log('9. Club Sub-Admin:     rohan.sub@campusplus.edu');
    console.log('10. Super Admin:       admin@campusplus.edu');
    console.log('--------------------------------------------------');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
  }
};

module.exports = seedAll;

if (require.main === module) {
  const connectDB = require('./config/db');
  connectDB().then(async () => {
    await seedAll();
    process.exit(0);
  });
}
