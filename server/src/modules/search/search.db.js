import pool from '../../config/db.js';

const listingColumns = `
  l.listing_id, l.producer_id, u.full_name AS producer_name,
  l.category_id, c.name_en AS category_name_en, c.name_am AS category_name_am,
  l.quantity, l.unit_code, l.grade, l.expected_price,
  l.available_from, l.available_until, l.region_id, r.name_en AS region_name_en,
  r.name_am AS region_name_am, l.zone_id, z.name_en AS zone_name_en,
  l.woreda_id, w.name_en AS woreda_name_en, l.location_text, l.status, l.created_at
`;
const listingJoins = `
  FROM listings l
  JOIN users u ON u.user_id = l.producer_id
  JOIN categories c ON c.category_id = l.category_id
  JOIN regions r ON r.region_id = l.region_id
  LEFT JOIN zones z ON z.zone_id = l.zone_id
  LEFT JOIN woredas w ON w.woreda_id = l.woreda_id
`;
const visible = "l.status = 'active' AND l.available_until >= CURRENT_DATE AND l.quantity > 0";
const orders = {
  newest: 'l.created_at DESC, l.listing_id DESC',
  price_asc: 'l.expected_price ASC, l.listing_id ASC',
  price_desc: 'l.expected_price DESC, l.listing_id DESC',
  quantity_desc: 'l.quantity DESC, l.listing_id DESC',
};

export async function searchListings(filters) {
  const clauses = [visible];
  const values = [];
  for (const key of ['category_id', 'region_id', 'zone_id', 'woreda_id', 'unit_code', 'grade']) {
    if (filters[key] !== undefined) {
      clauses.push(`l.${key} = ?`);
      values.push(filters[key]);
    }
  }
  for (const [key, expression] of [
    ['min_price', 'l.expected_price >= ?'], ['max_price', 'l.expected_price <= ?'],
    ['min_quantity', 'l.quantity >= ?'],
  ]) {
    if (filters[key] !== undefined) {
      clauses.push(expression);
      values.push(filters[key]);
    }
  }
  if (filters.q) {
    const term = '%' + filters.q.replace(/[!%_]/g, '!$&') + '%';
    clauses.push("(c.name_en LIKE ? ESCAPE '!' OR c.name_am LIKE ? ESCAPE '!' OR l.location_text LIKE ? ESCAPE '!')");
    values.push(term, term, term);
  }
  const where = 'WHERE ' + clauses.join(' AND ');
  const [count] = await pool.query(`SELECT COUNT(*) AS total ${listingJoins} ${where}`, values);
  const [rows] = await pool.query(
    `SELECT ${listingColumns},
      EXISTS(SELECT 1 FROM favorites f WHERE f.listing_id = l.listing_id AND f.user_id = ?) AS is_favorite
     ${listingJoins} ${where} ORDER BY ${orders[filters.sort] || orders.newest} LIMIT ? OFFSET ?`,
    [filters.userId, ...values, filters.limit, filters.offset]
  );
  return { rows: rows.map(normalizeFavorite), total: Number(count[0].total) };
}

function normalizeFavorite(row) {
  return row ? { ...row, is_favorite: Boolean(row.is_favorite) } : null;
}

export async function findListing(id, userId) {
  const [rows] = await pool.query(
    `SELECT ${listingColumns},
       EXISTS(SELECT 1 FROM favorites f WHERE f.listing_id = l.listing_id AND f.user_id = ?) AS is_favorite
     ${listingJoins} WHERE l.listing_id = ? AND ${visible}`, [userId, id]
  );
  if (!rows.length) return null;
  const [photos] = await pool.query(
    'SELECT photo_id, file_path FROM listing_photos WHERE listing_id = ? ORDER BY photo_id', [id]
  );
  return { ...normalizeFavorite(rows[0]), photos };
}

export async function listFavorites(userId) {
  const [rows] = await pool.query(
    `SELECT ${listingColumns}, f.favorite_id, TRUE AS is_favorite
     ${listingJoins} JOIN favorites f ON f.listing_id = l.listing_id
     WHERE f.user_id = ? AND ${visible} ORDER BY f.favorite_id DESC`, [userId]
  );
  return rows.map(normalizeFavorite);
}

export async function insertFavorite(userId, listingId) {
  const [result] = await pool.query(
    'INSERT INTO favorites (user_id, listing_id) VALUES (?, ?)', [userId, listingId]
  );
  return { favorite_id: result.insertId, listing_id: listingId };
}

export async function deleteFavorite(userId, listingId) {
  const [result] = await pool.query(
    'DELETE FROM favorites WHERE user_id = ? AND listing_id = ?', [userId, listingId]
  );
  return result.affectedRows > 0;
}

export async function listAlerts(userId) {
  const [rows] = await pool.query(
    `SELECT s.subscription_id, s.category_id, s.region_id, c.name_en AS category_name_en,
       c.name_am AS category_name_am, r.name_en AS region_name_en, r.name_am AS region_name_am
     FROM subscriptions s JOIN categories c ON c.category_id = s.category_id
     JOIN regions r ON r.region_id = s.region_id
     WHERE s.user_id = ? AND s.active = TRUE ORDER BY s.subscription_id DESC`, [userId]
  );
  return rows;
}

export async function activeAlertReferences(categoryId, regionId) {
  const [rows] = await pool.query(
    `SELECT EXISTS(SELECT 1 FROM categories WHERE category_id = ? AND active = TRUE) AS category_ok,
       EXISTS(SELECT 1 FROM regions WHERE region_id = ? AND active = TRUE) AS region_ok`,
    [categoryId, regionId]
  );
  return Boolean(rows[0].category_ok && rows[0].region_ok);
}

export async function upsertAlert(userId, categoryId, regionId) {
  await pool.query(
    `INSERT INTO subscriptions (user_id, category_id, region_id, active) VALUES (?, ?, ?, TRUE)
     ON DUPLICATE KEY UPDATE active = TRUE`, [userId, categoryId, regionId]
  );
  const [rows] = await pool.query(
    'SELECT subscription_id, category_id, region_id FROM subscriptions WHERE user_id = ? AND category_id = ? AND region_id = ?',
    [userId, categoryId, regionId]
  );
  return rows[0];
}

export async function cancelAlert(userId, id) {
  const [result] = await pool.query(
    'UPDATE subscriptions SET active = FALSE WHERE user_id = ? AND subscription_id = ? AND active = TRUE',
    [userId, id]
  );
  return result.affectedRows > 0;
}
