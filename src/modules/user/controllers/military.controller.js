const Military = require('../models/Military');

exports.getMilitary = async (req, res) => {
  try {
    const doc = await Military.findOne({ userId: req.user.id });
    res.json({ success: true, military: doc ? { status: doc.status } : null });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch military data', error: err.message });
  }
};

exports.updateMilitary = async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!['Completed', 'Exempted', 'Postponed'].includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid military status. Must be Completed, Exempted, or Postponed.' 
      });
    }

    let doc = await Military.findOne({ userId: req.user.id });
    
    if (doc) {
      doc.status = status;
      await doc.save();
    } else {
      doc = await Military.create({ userId: req.user.id, status });
    }

    res.json({ success: true, military: { status: doc.status } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to save military data', error: err.message });
  }
};

exports.createMilitary = exports.updateMilitary;
