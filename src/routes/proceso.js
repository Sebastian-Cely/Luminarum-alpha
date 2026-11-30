const router = require('express').Router();
const db = require('../db');

router.get('/', (req, res) => {
  const videos = db.prepare('SELECT * FROM videos ORDER BY position, id').all();
  res.render('proceso', {
    title: 'El proceso de sanación',
    principal: videos.find((v) => v.kind === 'principal') || null,
    apoyo: videos.filter((v) => v.kind === 'apoyo'),
  });
});

module.exports = router;
