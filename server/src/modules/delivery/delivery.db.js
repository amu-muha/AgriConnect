import pool from '../../config/db.js';

// The offer and listing tables belong to other modules. Delivery only reads them.
export async function transactionForParticipant(id, userId, connection = pool, lock = false) {
  const [rows] = await connection.query(
    `SELECT t.transaction_id, t.status, o.buyer_id, l.producer_id
     FROM transactions t JOIN offers o ON o.offer_id = t.offer_id
     JOIN listings l ON l.listing_id = o.listing_id
     WHERE t.transaction_id = ? AND (o.buyer_id = ? OR l.producer_id = ?)
     ${lock ? 'FOR UPDATE' : ''}`, [id, userId, userId]
  );
  return rows[0] || null;
}

export async function findDelivery(id, connection = pool) {
  const [rows] = await connection.query(
    `SELECT delivery_id, transaction_id, method, delivery_location, planned_date,
       note, issue_note, status, updated_by, updated_at
     FROM delivery_arrangements WHERE transaction_id = ?`, [id]
  );
  return rows[0] || null;
}

export async function insertDelivery(id, userId, body, connection) {
  await connection.query(
    `INSERT INTO delivery_arrangements
       (transaction_id, method, delivery_location, planned_date, note, updated_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, body.method, body.delivery_location, body.planned_date, body.note, userId]
  );
  return findDelivery(id, connection);
}

export async function setDeliveryStatus(id, userId, status, issueNote, connection) {
  await connection.query(
    `UPDATE delivery_arrangements SET status = ?, issue_note = ?, updated_by = ?
     WHERE transaction_id = ?`, [status, issueNote, userId, id]
  );
  return findDelivery(id, connection);
}
