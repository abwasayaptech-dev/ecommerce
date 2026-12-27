const Blacklist = require('../models/Blacklist');

/**
 * @desc    Get all blacklisted phone numbers
 * @route   GET /api/admin/blacklist
 * @access  Private/Admin
 */
const getBlacklist = async (req, res, next) => {
  try {
    const entries = await Blacklist.find()
      .populate('addedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json(entries);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a phone number to blacklist
 * @route   POST /api/admin/blacklist
 * @access  Private/Admin
 */
const addToBlacklist = async (req, res, next) => {
  try {
    const { phone, reason } = req.body;
    const entry = await Blacklist.create({
      phone,
      reason: reason || '',
      addedBy: req.user._id,
    });
    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove a phone number from blacklist
 * @route   DELETE /api/admin/blacklist/:id
 * @access  Private/Admin
 */
const removeFromBlacklist = async (req, res, next) => {
  try {
    const entry = await Blacklist.findByIdAndDelete(req.params.id);
    if (!entry) {
      return res.status(404).json({ message: 'Blacklist entry not found' });
    }
    res.json({ message: 'Removed from blacklist' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getBlacklist, addToBlacklist, removeFromBlacklist };
