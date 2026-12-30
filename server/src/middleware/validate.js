function validate(schema) {
  return (req, res, next) => {
    // TODO: validate req.body / req.query against schema
    next();
  };
}

module.exports = { validate };
