const Alumni = require('../models/Alumni');

// @desc   Get alumni directory with filters
const getAlumni = async (req, res) => {
  try {
    const { year, branch, company, search, featured } = req.query;
    const query = {};

    if (year && year !== 'All') {
      query.graduationYear = Number(year);
    }

    if (branch && branch !== 'All') {
      query.branch = { $regex: branch, $options: 'i' };
    }

    if (company && company !== 'All') {
      query.currentCompany = { $regex: company, $options: 'i' };
    }

    if (featured === 'true') {
      query.isFeatured = true;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { currentCompany: { $regex: search, $options: 'i' } },
        { jobTitle: { $regex: search, $options: 'i' } },
        { skills: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    const alumni = await Alumni.find(query).sort({ isFeatured: -1, graduationYear: -1 });
    return res.status(200).json({ success: true, count: alumni.length, alumni });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get single alumni profile
const getAlumniById = async (req, res) => {
  try {
    const alumnus = await Alumni.findById(req.params.id);
    if (!alumnus) {
      return res.status(404).json({ success: false, message: 'Alumni profile not found' });
    }
    return res.status(200).json({ success: true, alumnus });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Create Alumni profile (Super Admin)
const createAlumni = async (req, res) => {
  try {
    const alumnus = await Alumni.create(req.body);
    return res.status(201).json({ success: true, message: 'Alumni profile published', alumnus });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAlumni,
  getAlumniById,
  createAlumni,
};
