let Client;
try {
  ({ Client } = require('@elastic/elasticsearch'));
} catch {
  Client = null;
}

const INDEX_NAME = process.env.ELASTICSEARCH_INDEX || 'campusplus_catalog';

let esClient = null;
let indexEnsured = false;

const isElasticsearchConfigured = () => {
  const flag = String(process.env.ELASTICSEARCH_ENABLED || '').toLowerCase();
  if (flag === 'false') return false;
  return Boolean(process.env.ELASTICSEARCH_URL) && Boolean(Client);
};

const getElasticsearchClient = () => {
  if (!isElasticsearchConfigured()) return null;
  if (!esClient) {
    const config = {
      node: process.env.ELASTICSEARCH_URL,
      requestTimeout: 2500,
      maxRetries: 1,
    };
    if (process.env.ELASTICSEARCH_API_KEY) {
      config.auth = { apiKey: process.env.ELASTICSEARCH_API_KEY };
    } else if (process.env.ELASTICSEARCH_USERNAME && process.env.ELASTICSEARCH_PASSWORD) {
      config.auth = {
        username: process.env.ELASTICSEARCH_USERNAME,
        password: process.env.ELASTICSEARCH_PASSWORD,
      };
    }
    esClient = new Client(config);
  }
  return esClient;
};

const ensureIndex = async (client) => {
  if (!client || indexEnsured) return true;
  try {
    const exists = await client.indices.exists({ index: INDEX_NAME });
    if (!exists) {
      await client.indices.create({
        index: INDEX_NAME,
        mappings: {
          properties: {
            docType: { type: 'keyword' },
            entityId: { type: 'keyword' },
            title: { type: 'text' },
            name: { type: 'text' },
            author: { type: 'text' },
            subject: { type: 'text' },
            category: { type: 'text' },
            description: { type: 'text' },
            bookId: { type: 'keyword' },
            isbn: { type: 'keyword' },
            shelfLocation: { type: 'text' },
            clubName: { type: 'text' },
            venue: { type: 'text' },
            canteenId: { type: 'keyword' },
            canteenName: { type: 'text' },
            department: { type: 'text' },
            company: { type: 'text' },
            skills: { type: 'text' },
            archived: { type: 'boolean' },
            isAvailable: { type: 'boolean' },
            updatedAt: { type: 'date' },
          },
        },
      });
    }
    indexEnsured = true;
    return true;
  } catch {
    return false;
  }
};

const toDocId = (docType, id) => `${docType}:${String(id)}`;

const serializeDocument = (docType, doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const id = String(plain._id || plain.id || '');
  if (!id) return null;

  switch (docType) {
    case 'book':
      return {
        docType,
        entityId: id,
        title: plain.title || '',
        author: plain.author || '',
        category: plain.category || '',
        bookId: plain.bookId || '',
        isbn: plain.isbn || '',
        shelfLocation: plain.shelfLocation || '',
        availableCopies: plain.availableCopies ?? 0,
        totalCopies: plain.totalCopies ?? 0,
        archived: Boolean(plain.archived),
        updatedAt: plain.updatedAt || new Date(),
      };
    case 'club':
      return {
        docType,
        entityId: id,
        name: plain.name || '',
        slug: plain.slug || '',
        category: plain.category || '',
        description: plain.tagline || plain.description || '',
        membersCount: plain.membersCount ?? 0,
        logo: plain.logo || '',
        updatedAt: plain.updatedAt || new Date(),
      };
    case 'event':
      return {
        docType,
        entityId: id,
        title: plain.title || '',
        clubName: plain.clubName || '',
        venue: plain.venue || '',
        category: plain.category || '',
        description: plain.description || '',
        eventDate: plain.eventDate || null,
        dateDisplay: plain.dateDisplay || '',
        status: plain.status || 'Upcoming',
        updatedAt: plain.updatedAt || new Date(),
      };
    case 'menuItem':
      return {
        docType,
        entityId: id,
        name: plain.name || '',
        category: plain.category || '',
        description: plain.description || '',
        price: plain.price ?? 0,
        isAvailable: Boolean(plain.isAvailable),
        canteenId: plain.canteen?._id ? String(plain.canteen._id) : String(plain.canteen || ''),
        canteenName: plain.canteenName || plain.canteen?.name || '',
        updatedAt: plain.updatedAt || new Date(),
      };
    case 'studyNote':
      return {
        docType,
        entityId: id,
        title: plain.title || '',
        subject: plain.subject || '',
        department: plain.department || '',
        description: plain.description || '',
        facultyName: plain.facultyName || '',
        fileName: plain.fileName || '',
        updatedAt: plain.updatedAt || new Date(),
      };
    case 'alumni':
      return {
        docType,
        entityId: id,
        name: plain.name || '',
        company: plain.company || '',
        department: plain.branch || plain.department || '',
        skills: Array.isArray(plain.skills) ? plain.skills.join(' ') : '',
        updatedAt: plain.updatedAt || new Date(),
      };
    default:
      return null;
  }
};

const indexDocument = async (docType, doc) => {
  const client = getElasticsearchClient();
  if (!client) return false;
  try {
    const body = serializeDocument(docType, doc);
    if (!body) return false;
    await ensureIndex(client);
    await client.index({
      index: INDEX_NAME,
      id: toDocId(docType, body.entityId),
      document: body,
    });
    return true;
  } catch {
    return false;
  }
};

const removeDocument = async (docType, id) => {
  const client = getElasticsearchClient();
  if (!client || !id) return false;
  try {
    await client.delete({
      index: INDEX_NAME,
      id: toDocId(docType, id),
    });
    return true;
  } catch {
    return false;
  }
};

const searchIndex = async ({ query, types = [], canteenId = null, limit = 6 }) => {
  const client = getElasticsearchClient();
  if (!client || !query) return null;

  try {
    const filterClauses = [];
    if (types.length > 0) {
      filterClauses.push({ terms: { docType: types } });
    }
    if (canteenId) {
      filterClauses.push({
        bool: {
          should: [
            { bool: { must_not: [{ term: { docType: 'menuItem' } }] } },
            { term: { canteenId: String(canteenId) } },
          ],
          minimum_should_match: 1,
        },
      });
    }

    const response = await client.search({
      index: INDEX_NAME,
      size: Math.min(50, Math.max(6, limit * Math.max(1, types.length))),
      query: {
        bool: {
          must: [
            {
              multi_match: {
                query,
                fields: ['title^3', 'name^3', 'author^2', 'subject^2', 'clubName^2', 'category', 'description', 'company', 'skills', 'bookId', 'isbn'],
                fuzziness: 'AUTO',
                prefix_length: 1,
              },
            },
          ],
          filter: filterClauses,
          must_not: [{ term: { archived: true } }],
        },
      },
    });

    const grouped = {
      books: [],
      clubs: [],
      events: [],
      menuItems: [],
      studyNotes: [],
      alumni: [],
    };

    const typeToBucket = {
      book: 'books',
      club: 'clubs',
      event: 'events',
      menuItem: 'menuItems',
      studyNote: 'studyNotes',
      alumni: 'alumni',
    };

    for (const hit of response?.hits?.hits || []) {
      const src = hit._source || {};
      const bucket = typeToBucket[src.docType];
      if (!bucket || grouped[bucket].length >= limit) continue;
      grouped[bucket].push({
        _id: src.entityId,
        ...src,
        _score: hit._score,
      });
    }

    return grouped;
  } catch {
    return null;
  }
};

const syncCatalogToElasticsearch = async (models) => {
  const client = getElasticsearchClient();
  if (!client) {
    return { enabled: false, indexedCount: 0, reason: 'Elasticsearch is disabled' };
  }

  await ensureIndex(client);
  const { Book, Club, Event, MenuItem, StudyNote, Alumni } = models;
  const sources = [
    ['book', Book ? await Book.find({ archived: { $ne: true } }).lean() : []],
    ['club', Club ? await Club.find().lean() : []],
    ['event', Event ? await Event.find().lean() : []],
    ['menuItem', MenuItem ? await MenuItem.find().populate('canteen', 'name').lean() : []],
    ['studyNote', StudyNote ? await StudyNote.find().lean() : []],
    ['alumni', Alumni ? await Alumni.find().lean() : []],
  ];

  const operations = [];
  for (const [docType, rows] of sources) {
    for (const row of rows) {
      const doc = serializeDocument(docType, row);
      if (!doc) continue;
      operations.push({ index: { _index: INDEX_NAME, _id: toDocId(docType, doc.entityId) } });
      operations.push(doc);
    }
  }

  if (operations.length > 0) {
    await client.bulk({ refresh: true, operations });
  }

  return {
    enabled: true,
    index: INDEX_NAME,
    indexedCount: operations.length / 2,
  };
};

const getElasticsearchHealth = async () => {
  if (!isElasticsearchConfigured()) {
    return {
      enabled: false,
      status: 'disabled',
      fallback: 'mongodb',
    };
  }

  const client = getElasticsearchClient();
  const start = Date.now();
  try {
    const info = await client.ping();
    return {
      enabled: Boolean(info),
      status: 'connected',
      index: INDEX_NAME,
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      enabled: false,
      status: 'degraded',
      fallback: 'mongodb',
      error: err.message,
    };
  }
};

module.exports = {
  INDEX_NAME,
  isElasticsearchConfigured,
  getElasticsearchClient,
  indexDocument,
  removeDocument,
  searchIndex,
  syncCatalogToElasticsearch,
  getElasticsearchHealth,
};
