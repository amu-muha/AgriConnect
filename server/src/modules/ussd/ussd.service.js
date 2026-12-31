const ussdDb = require('./ussd.db');
const menus = require('./ussd.menus');

exports.handleSession = async (req, res) => {
  res.type('text/plain').send(menus.WELCOME);
};

