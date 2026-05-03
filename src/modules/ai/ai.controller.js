const { checkAIStandalone } = require('./ai-checker.service');

exports.checkAI = async (req, res) => {
  try {
    const { url, text, figmaUrl } = req.body;

    if (!url && !text && !figmaUrl) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Provide at least one of: text, url (GitHub), or figmaUrl.',
      });
    }

    const result = await checkAIStandalone({ url, text, figmaUrl });

    res.json(result);
  } catch (err) {
    console.error('Standalone AI Check Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
