const jwt = require('jsonwebtoken');

const token = (id, role = 'producer') =>
  jwt.sign({ id, role }, process.env.JWT_SECRET);

async function call(method, path, userId, body) {
  const res = await fetch('http://localhost:3000/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(userId && { Authorization: 'Bearer ' + token(userId) }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}

module.exports = { call, token };

