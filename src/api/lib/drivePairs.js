'use strict';
const env = require('../../config/env');
const { models } = require('../../models');

const normName = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

async function defaultTenantId() {
  const t = await models.Tenant.findOne({ tenantCode: env.api.defaultTenantCode }, { _id: 1 }).lean();
  return t ? t._id : null;
}

async function pairMapFor(tid, names) {
  const map = new Map();
  if (!tid) return map;
  const q = { tenantId: tid, drivingMinutes: { $ne: null } };
  if (Array.isArray(names) && names.length) { q.fromCompany = { $in: names }; q.toCompany = { $in: names }; }
  const pairs = await models.CompanyDistance.find(q, { fromCompany: 1, toCompany: 1, drivingMinutes: 1 }).lean();
  for (const p of pairs) {
    const a = normName(p.fromCompany); const b = normName(p.toCompany);
    if (!map.has(`${a}||${b}`)) map.set(`${a}||${b}`, p);
    if (!map.has(`${b}||${a}`)) map.set(`${b}||${a}`, p);
  }
  return map;
}

function drivingBetween(pairMap, fromName, toName) {
  const p = pairMap.get(`${normName(fromName)}||${normName(toName)}`);
  return p && p.drivingMinutes != null ? Number(p.drivingMinutes) || 0 : null;
}

function travelForStops(stops, pairMap) {
  const ordered = (stops || []).slice().sort((a, b) => (a.arr ?? a.dep ?? Infinity) - (b.arr ?? b.dep ?? Infinity));
  let minutes = 0; let legs = 0; let synced = 0;
  for (let i = 1; i < ordered.length; i += 1) {
    legs += 1;
    const m = drivingBetween(pairMap, ordered[i - 1].customer, ordered[i].customer);
    if (m != null) { minutes += m; synced += 1; }
  }
  return { minutes, legs, synced };
}

async function pairsForStops(stops) {
  try {
    const names = [...new Set((stops || []).map((s) => s.customer).filter(Boolean))];
    return await pairMapFor(await defaultTenantId(), names);
  } catch (e) { void e; return new Map(); }
}

module.exports = { normName, defaultTenantId, pairMapFor, drivingBetween, travelForStops, pairsForStops };
