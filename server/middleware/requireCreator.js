const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

function requireCreator(req, res, next) {
  const apiKey = req.headers['x-admin-api-key'];
  
  if (req.user && req.user.role === 'creator') {
    return next();
  }

  if (apiKey && apiKey === ADMIN_API_KEY) {
    return next();
  }

  return res.status(403).json({ error: 'Creator access required' });
}

module.exports = requireCreator;
