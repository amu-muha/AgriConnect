// Buyer search API contract (all paths are under /api).
// GET /search/listings accepts q, category_id, region_id, zone_id, woreda_id,
// unit_code, grade, min_price, max_price, min_quantity, page, limit and sort.
// sort is newest (default), price_asc, price_desc or quantity_desc.
// Results contain data and meta { page, limit, total }; limit defaults to 20, max 100.
// GET /search/listings/:id includes photos. Only active, unexpired listings with
// positive quantity are returned by search and details.
// POST /favorites takes { listing_id }; DELETE /favorites/:id uses the listing ID.
// POST /alerts takes { category_id, region_id }; DELETE /alerts/:id uses the subscription ID.
// Alert endpoints manage subscriptions only. Publishing notifications requires
// integration with the listings and notifications modules.

import AppError from '../../utils/AppError.js';
import * as db from './search.db.js';

function invalid(message) {
  throw new AppError(400, 'VALIDATION_ERROR', message);
}

function integer(value, name, fallback, max = 2147483647) {
  if (value === undefined && fallback !== undefined) return fallback;
  if ((typeof value !== 'string' && typeof value !== 'number') ||
      !/^[0-9]+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) ||
      Number(value) < 1 || Number(value) > max) invalid(`Invalid ${name}`);
  return Number(value);
}

function decimal(value, name) {
  if ((typeof value !== 'string' && typeof value !== 'number') ||
      !/^\d+(?:\.\d{1,2})?$/.test(String(value)) || !Number.isFinite(Number(value)) ||
      Number(value) > 99999999.99) invalid(`Invalid ${name}`);
  return Number(value);
}

function string(value, name, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) invalid(`Invalid ${name}`);
  return value.trim();
}

export function parseSearch(query = {}) {
  const filters = {};
  for (const key of ['category_id', 'region_id', 'zone_id', 'woreda_id']) {
    if (query[key] !== undefined) filters[key] = integer(query[key], key);
  }
  for (const key of ['min_price', 'max_price', 'min_quantity']) {
    if (query[key] !== undefined) filters[key] = decimal(query[key], key);
  }
  if (filters.min_price !== undefined && filters.max_price !== undefined &&
      filters.min_price > filters.max_price) invalid('min_price cannot exceed max_price');
  for (const [key, max] of [['q', 100], ['grade', 20], ['unit_code', 12]]) {
    if (query[key] !== undefined) filters[key] = string(query[key], key, max);
  }
  const sort = query.sort === undefined ? 'newest' : query.sort;
  if (!['newest', 'price_asc', 'price_desc', 'quantity_desc'].includes(sort)) invalid('Invalid sort');
  const page = integer(query.page, 'page', 1, 1000000);
  const limit = integer(query.limit, 'limit', 20, 100);
  return { ...filters, sort, page, limit, offset: (page - 1) * limit };
}

function send(res, data, status = 200, meta) {
  const payload = meta ? { data, meta } : { data };
  return res ? res.status(status).json(payload) : payload;
}

function missing(message) {
  throw new AppError(404, 'NOT_FOUND', message);
}

export async function searchListings({ user, query = {} }, res) {
  const filters = parseSearch(query);
  const { rows, total } = await db.searchListings({ ...filters, userId: user.id });
  const { page, limit } = filters;
  return send(res, rows, 200, { page, limit, total });
}

export async function getListingDetails({ user, params }, res) {
  const id = integer(params.id, 'listing id');
  const listing = await db.findListing(id, user.id);
  if (!listing) missing('Listing not found');
  return send(res, listing);
}

export async function getFavorites({ user }, res) {
  return send(res, await db.listFavorites(user.id));
}

// Favorite routes accept the listing_id, including DELETE /favorites/:id.
export async function addFavorite({ user, body = {} }, res) {
  const id = integer(body?.listing_id, 'listing_id');
  if (!await db.findListing(id, user.id)) missing('Listing not found');
  const favorite = await db.insertFavorite(user.id, id);
  return send(res, favorite, 201);
}

export async function removeFavorite({ user, params }, res) {
  const id = integer(params.id, 'listing id');
  if (!await db.deleteFavorite(user.id, id)) missing('Favorite not found');
  return send(res, { listing_id: id });
}

export async function getAlerts({ user }, res) {
  return send(res, await db.listAlerts(user.id));
}

export async function createAlert({ user, body = {} }, res) {
  const categoryId = integer(body?.category_id, 'category_id');
  const regionId = integer(body?.region_id, 'region_id');
  if (!await db.activeAlertReferences(categoryId, regionId)) missing('Active category or region not found');
  return send(res, await db.upsertAlert(user.id, categoryId, regionId), 201);
}

export async function cancelAlert({ user, params }, res) {
  const id = integer(params.id, 'subscription id');
  if (!await db.cancelAlert(user.id, id)) missing('Alert not found');
  return send(res, { subscription_id: id });
}
