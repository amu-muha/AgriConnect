import jwt from 'jsonwebtoken';

export const token = (id) => jwt.sign({ id }, process.env.JWT_SECRET);

export async function call(method, path, userId, body) {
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
