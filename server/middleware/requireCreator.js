function requireCreator(req, res, next) {
  // cookie-based session: creator_session=1
  if (req.cookies && req.cookies.creator_session === "1") return next();
  return res.status(401).json({ ok: false, error: "Creator login required" });
}
module.exports = requireCreator;
