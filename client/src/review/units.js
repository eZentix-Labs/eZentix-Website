/* The same table as MEASURES in server/src/models/Measure.js. */
const of = (unit, up, money = false) => ({ unit, up, money })
export const UNITS = {
  takehome: of('rupees', true, true), sales: of('rupees', true, true), costs: of('rupees', false, true), udhaar: of('rupees', false, true), bill: of('rupees', true, true),
  orders: of('count', true), customers: of('count', true), waste: of('percent', false), left: of('count', false), calls: of('count', true), reviews: of('count', true),
}
