const express = require('express');
const router = express.Router();

const newtonForward = require('../methods/forward');
const newtonBackward = require('../methods/backward');
const stirling = require('../methods/central');
const dividedDifference = require('../methods/dividedDifference');

router.post('/forward', (req, res) => {
    try {
        res.json(newtonForward(req.body));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

router.post('/backward', (req, res) => {
    try {
        res.json(newtonBackward(req.body));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});


router.post('/stirling', (req, res) => {
    try {
        res.json(stirling(req.body));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

router.post('/divided-difference', (req, res) => {
    try {
        res.json(dividedDifference(req.body));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

module.exports = router;
