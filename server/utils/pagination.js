const parsePagination = (query = {}, { defaultLimit = 50, maxLimit = 200 } = {}) => {
  const hasPaginationParam = query.page !== undefined || query.limit !== undefined;
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, maxLimit) : defaultLimit;
  const skip = (page - 1) * limit;

  return {
    hasPaginationParam,
    page,
    limit,
    skip,
    buildMeta: (total) => ({
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    }),
  };
};

module.exports = { parsePagination };
