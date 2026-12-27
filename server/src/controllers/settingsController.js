const Settings = require('../models/Settings');
const { deleteFromCloudinary } = require('../config/cloudinary');

const getOrCreateSettings = async () => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({});
  }
  return settings;
};

const sortSlides = (slides = []) =>
  [...slides].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

/**
 * @desc    Get public store settings (only active, sorted heroSlides)
 * @route   GET /api/settings
 * @access  Public
 */
const getPublicSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const obj = settings.toObject();
    obj.heroSlides = sortSlides(obj.heroSlides).filter((s) => s.isActive !== false);
    res.json(obj);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get public active hero slides
 * @route   GET /api/hero-slides
 * @access  Public
 */
const getPublicHeroSlides = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const slides = sortSlides(settings.heroSlides).filter((s) => s.isActive !== false);
    res.json(slides);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get store settings (creates default document if none exists)
 * @route   GET /api/admin/settings
 * @access  Private/Admin
 */
const getSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const obj = settings.toObject();
    obj.heroSlides = sortSlides(obj.heroSlides);
    res.json(obj);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update store settings
 * @route   PATCH /api/admin/settings
 * @access  Private/Admin
 */
const updateSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();

    const allowedFields = [
      'easypaisaNumber',
      'easypaisaName',
      'whatsappNumber',
      'deliveryCharges',
      'announcementText',
      'returnPolicyText',
      'heroSlides',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    }

    const updated = await settings.save();
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all hero slides (sorted by order)
 * @route   GET /api/admin/hero-slides
 * @access  Private/Admin
 */
const getHeroSlides = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(sortSlides(settings.heroSlides));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a new hero slide
 * @route   POST /api/admin/hero-slides
 * @access  Private/Admin
 */
const addHeroSlide = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const {
      image,
      publicId = '',
      title = '',
      subtitle = '',
      buttonText = '',
      buttonLink = '/shop',
      order,
      isActive = true,
    } = req.body;

    const nextOrder =
      order !== undefined && order !== null && order !== ''
        ? Number(order)
        : settings.heroSlides.length;

    settings.heroSlides.push({
      image,
      publicId,
      title,
      subtitle,
      buttonText,
      buttonLink: buttonLink || '/shop',
      order: nextOrder,
      isActive: Boolean(isActive),
    });

    await settings.save();
    res.status(201).json(sortSlides(settings.heroSlides));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing hero slide
 * @route   PUT /api/admin/hero-slides/:slideId
 * @access  Private/Admin
 */
const updateHeroSlide = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const slide = settings.heroSlides.id(req.params.slideId);
    if (!slide) {
      return res.status(404).json({ message: 'Hero slide not found' });
    }

    const fields = [
      'image',
      'publicId',
      'title',
      'subtitle',
      'buttonText',
      'buttonLink',
      'order',
      'isActive',
    ];

    for (const field of fields) {
      if (req.body[field] !== undefined) {
        slide[field] = req.body[field];
      }
    }

    await settings.save();
    res.json(sortSlides(settings.heroSlides));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a hero slide
 * @route   DELETE /api/admin/hero-slides/:slideId
 * @access  Private/Admin
 */
const deleteHeroSlide = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const slide = settings.heroSlides.id(req.params.slideId);
    if (!slide) {
      return res.status(404).json({ message: 'Hero slide not found' });
    }

    if (slide.publicId) {
      try {
        await deleteFromCloudinary(slide.publicId, 'image');
      } catch {
        // Ignore Cloudinary deletion failure if asset was already removed
      }
    }

    slide.deleteOne();
    await settings.save();
    res.json(sortSlides(settings.heroSlides));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reorder hero slides
 * @route   PATCH /api/admin/hero-slides/reorder
 * @access  Private/Admin
 */
const reorderHeroSlides = async (req, res, next) => {
  try {
    const { slideIds } = req.body;
    if (!Array.isArray(slideIds)) {
      return res.status(400).json({ message: 'slideIds array is required' });
    }

    const settings = await getOrCreateSettings();
    slideIds.forEach((id, index) => {
      const slide = settings.heroSlides.id(id);
      if (slide) {
        slide.order = index;
      }
    });

    await settings.save();
    res.json(sortSlides(settings.heroSlides));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicSettings,
  getPublicHeroSlides,
  getSettings,
  updateSettings,
  getHeroSlides,
  addHeroSlide,
  updateHeroSlide,
  deleteHeroSlide,
  reorderHeroSlides,
};
