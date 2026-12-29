'use strict';
const env = require('../../config/env');

function utilizationPct(serviceMinutes, routeDays) {
  if (!routeDays) return null;
  return Math.round(((Number(serviceMinutes) || 0) / (env.utilization.workdayMinutes * routeDays)) * 1000) / 10;
}

function availableMinutes(routeDays) {
  return env.utilization.workdayMinutes * (routeDays || 0);
}

function creditedMinutes(serviceMinutes, travelMinutes = 0) {
  return Math.round((Number(serviceMinutes) || 0) + (Number(travelMinutes) || 0));
}

function utilizationBasis() {
  return `(on-site service + travel) ÷ ${env.utilization.workdayMinutes / 60} hrs per route-day`;
}

module.exports = { utilizationPct, utilizationBasis, availableMinutes, creditedMinutes };
