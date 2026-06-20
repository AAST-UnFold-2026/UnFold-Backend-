const express = require('express');
const { getAboutData } = require('./about.controller');

const router = express.Router();

router.get('/', getAboutData);

module.exports = router;
