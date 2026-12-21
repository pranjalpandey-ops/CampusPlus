const Canteen = require('../models/Canteen');
const MenuItem = require('../models/MenuItem');
const { emitGlobal, emitToCanteen } = require('../services/realtimeService');
const { logActivity } = require('../services/activityLogger');
const { cacheWrap, cacheInvalidatePrefix } = require('../services/cacheService');
const { indexDocument, removeDocument } = require('../services/elasticsearchService');

// @desc   Get all canteens
const getCanteens = async (req, res) => {
  try {
    const { data: canteens } = await cacheWrap('cache:canteen:list', 60, async () => {
      return Canteen.find().sort({ name: 1 }).lean();
    });
    return res.status(200).json({ success: true, count: canteens.length, canteens });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get single canteen info
const getCanteenById = async (req, res) => {
  try {
    const canteen = await Canteen.findById(req.params.id);
    if (!canteen) return res.status(404).json({ success: false, message: 'Canteen not found' });
    return res.status(200).json({ success: true, canteen });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get menu items (optionally filtered by canteen, category, timeSlot, search)
const getMenuItems = async (req, res) => {
  try {
    const { canteenId, category, isSpecial, onlyAvailable, timeSlot, search } = req.query;
    const query = {};

    if (canteenId) query.canteen = canteenId;
    if (category && category !== 'All') query.category = category;
    if (isSpecial === 'true') query.isSpecial = true;
    if (onlyAvailable === 'true') query.isAvailable = true;
    if (timeSlot && timeSlot !== 'All') query.timeSlot = { $in: [timeSlot, 'All Day'] };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { foodCode: { $regex: search, $options: 'i' } },
      ];
    }

    const cacheKey = search
      ? null
      : `cache:canteen:menu:${canteenId || 'all'}:${category || 'all'}:${isSpecial || 'all'}:${onlyAvailable || 'all'}:${timeSlot || 'all'}`;

    const fetchMenu = async () =>
      MenuItem.find(query).populate('canteen', 'name location').sort({ category: 1, name: 1 }).lean();

    const menu = cacheKey
      ? (await cacheWrap(cacheKey, 25, fetchMenu)).data
      : await fetchMenu();
    return res.status(200).json({ success: true, count: menu.length, menu });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Helper to verify ownership for canteen_owner
const ensureCanteenOwnerScope = (req, item) => {
  if (req.user.role === 'super_admin' || req.user.role === 'admin') return true;
  if (!req.user.canteenId) return false;
  return item.canteen?.toString() === req.user.canteenId.toString();
};

// @desc   Toggle food item availability (In-Stock / Out-of-Stock)
const toggleItemAvailability = async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    if (!ensureCanteenOwnerScope(req, item)) {
      return res.status(403).json({ success: false, message: 'Forbidden: item belongs to another canteen' });
    }

    item.isAvailable = !item.isAvailable;
    if (item.isAvailable && item.availableQuantity <= 0) {
      item.availableQuantity = item.dailyLimit || 20;
    }
    await item.save();
    await cacheInvalidatePrefix('cache:canteen:');

    emitGlobal('canteen:stock', { type: 'AVAILABILITY', item });
    emitToCanteen(item.canteen, 'canteen:stock', { type: 'AVAILABILITY', item });

    await logActivity({
      actor: req.user,
      action: item.isAvailable ? 'MENU_ITEM_ENABLED' : 'MENU_ITEM_OUT_OF_STOCK',
      module: 'CANTEEN',
      targetModel: 'MenuItem',
      targetId: item._id,
      summary: `Marked '${item.name}' as ${item.isAvailable ? 'Available' : 'Out of Stock'}`,
    });

    return res.status(200).json({
      success: true,
      message: `${item.name} is now marked as ${item.isAvailable ? 'AVAILABLE (In-Stock)' : 'UNAVAILABLE (Sold Out)'}`,
      item,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Set Today's Special item with available quantity
const toggleDailySpecial = async (req, res) => {
  try {
    const { isSpecial, availableQuantity, specialPrice } = req.body;
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    if (!ensureCanteenOwnerScope(req, item)) {
      return res.status(403).json({ success: false, message: 'Forbidden: item belongs to another canteen' });
    }

    item.isSpecial = isSpecial !== undefined ? isSpecial : !item.isSpecial;
    if (availableQuantity !== undefined) item.availableQuantity = Number(availableQuantity);
    if (specialPrice !== undefined) item.price = Number(specialPrice);
    item.specialValidDate = new Date();
    await item.save();
    await cacheInvalidatePrefix('cache:canteen:');

    emitGlobal('canteen:stock', { type: 'SPECIAL', item });

    await logActivity({
      actor: req.user,
      action: 'TODAY_SPECIAL_UPDATED',
      module: 'CANTEEN',
      targetModel: 'MenuItem',
      targetId: item._id,
      summary: `Set Today's Special on '${item.name}' (${item.isSpecial ? 'ACTIVE' : 'OFF'})`,
    });

    return res.status(200).json({
      success: true,
      message: `${item.name} special status updated to: ${item.isSpecial ? 'ACTIVE TODAY' : 'INACTIVE'}`,
      item,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Create menu item
const createMenuItem = async (req, res) => {
  try {
    const targetCanteenId = req.user.canteenId || req.body.canteen;
    if (!targetCanteenId) {
      return res.status(400).json({ success: false, message: 'Target canteenId is required' });
    }
    const foodCode = req.body.foodCode || `FD-${Math.floor(1000 + Math.random() * 8999)}`;
    const qty = Number(req.body.availableQuantity ?? req.body.totalStock ?? 40);
    const item = await MenuItem.create({
      ...req.body,
      foodCode,
      availableQuantity: qty,
      totalStock: Number(req.body.totalStock ?? qty),
      dailyLimit: Number(req.body.dailyLimit ?? qty),
      canteen: targetCanteenId,
    });
    await cacheInvalidatePrefix('cache:canteen:');
    indexDocument('menuItem', item).catch(() => {});

    emitGlobal('canteen:stock', { type: 'CREATED', item });
    await logActivity({
      actor: req.user,
      action: 'MENU_ITEM_CREATED',
      module: 'CANTEEN',
      targetModel: 'MenuItem',
      targetId: item._id,
      summary: `Added dish '${item.name}' (₹${item.price}) to menu`,
    });

    return res.status(201).json({ success: true, message: 'Menu dish added successfully', item });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update menu item (stock, price, timeSlot, availability)
const updateMenuItem = async (req, res) => {
  try {
    const existing = await MenuItem.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Item not found' });
    if (!ensureCanteenOwnerScope(req, existing)) {
      return res.status(403).json({ success: false, message: 'Forbidden: item belongs to another canteen' });
    }

    Object.assign(existing, req.body);
    if (req.body.availableQuantity !== undefined && Number(req.body.availableQuantity) <= 0) {
      existing.isAvailable = false;
    }
    await existing.save();
    await cacheInvalidatePrefix('cache:canteen:');
    indexDocument('menuItem', existing).catch(() => {});

    emitGlobal('canteen:stock', { type: 'UPDATED', item: existing });
    await logActivity({
      actor: req.user,
      action: 'MENU_ITEM_UPDATED',
      module: 'CANTEEN',
      targetModel: 'MenuItem',
      targetId: existing._id,
      summary: `Updated '${existing.name}' (₹${existing.price}, stock: ${existing.availableQuantity})`,
    });

    return res.status(200).json({ success: true, message: 'Menu dish updated', item: existing });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete menu item
const deleteMenuItem = async (req, res) => {
  try {
    const existing = await MenuItem.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Item not found' });
    if (!ensureCanteenOwnerScope(req, existing)) {
      return res.status(403).json({ success: false, message: 'Forbidden: item belongs to another canteen' });
    }

    await MenuItem.findByIdAndDelete(req.params.id);
    await cacheInvalidatePrefix('cache:canteen:');
    removeDocument('menuItem', req.params.id).catch(() => {});
    emitGlobal('canteen:stock', { type: 'DELETED', id: req.params.id });
    await logActivity({
      actor: req.user,
      action: 'MENU_ITEM_DELETED',
      module: 'CANTEEN',
      targetModel: 'MenuItem',
      targetId: req.params.id,
      summary: `Removed '${existing.name}' from canteen menu`,
    });

    return res.status(200).json({ success: true, message: 'Menu item deleted' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getCanteens,
  getCanteenById,
  getMenuItems,
  toggleItemAvailability,
  toggleDailySpecial,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
};
