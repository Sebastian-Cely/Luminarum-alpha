const router = require('express').Router();
const db = require('../db');

router.get('/', (req, res) => {
  const testimonials = db
    .prepare(
      `SELECT display_name, title, body, about, reviewed_at FROM testimonials
       WHERE status = 'aprobado' ORDER BY reviewed_at DESC LIMIT 6`
    )
    .all();

  let stats = null;
  if (req.user) {
    stats = {
      mine: db.prepare('SELECT COUNT(*) AS n FROM cases WHERE owner_id = ?').get(req.user.id).n,
      following: db.prepare('SELECT COUNT(*) AS n FROM follows WHERE user_id = ?').get(req.user.id).n,
      community: db.prepare('SELECT COUNT(*) AS n FROM cases').get().n,
    };
  }
  res.render('home', { title: 'Inicio', testimonials, stats });
});

module.exports = router;
