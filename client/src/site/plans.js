/*
 * Zen OS plans. The only place a Zen OS price or module lives.
 *
 * Prices are decided (December 2026) and are before GST. The split of modules
 * between plans still waits for a last yes: change `plan` on a module
 * (0 Starter, 1 Growth, 2 Full) and every page follows.
 */
export const PLANS = [
  { id: 'starter', name: 'Starter', monthly: 1196, line: 'Take orders and make bills' },
  { id: 'growth', name: 'Growth', monthly: 1997, line: 'Also run the kitchen, stock and staff' },
  { id: 'full', name: 'Full', monthly: 2996, line: 'Also know what every dish earns' },
]

export const MODULES = [
  { id: 'billing', plan: 0, name: 'Billing and invoices', line: 'Cash or UPI, and a day that adds up at closing' },
  { id: 'tables', plan: 0, name: 'Table map', line: 'See which tables are free, eating or waiting to pay' },
  { id: 'menu', plan: 0, name: 'Menu', line: 'Change a price or mark a dish sold out yourself' },
  { id: 'waiter', plan: 0, name: 'Waiter app', line: 'Say the dish name and it is on the order' },
  { id: 'kitchen', plan: 1, name: 'Kitchen display', line: 'Every order, and how long it has waited' },
  { id: 'stock', plan: 1, name: 'Stock and wastage', line: 'What came in, what is left, what was thrown away' },
  { id: 'staff', plan: 1, name: 'Employee 360', line: 'Shifts, attendance, leave and salary on one page' },
  { id: 'recipe', plan: 2, name: 'Profit per dish', line: 'What each plate costs you, and what you keep' },
  { id: 'reports', plan: 2, name: 'Sales reports', line: 'Best sellers, slow days and busy hours' },
  { id: 'outlets', plan: 2, name: 'All outlets together', line: 'Every branch in one view' },
]

export const SETUP_FEE = 20000
export const EVERY_PLAN = ['300 orders a day', '300 menu items', 'Unlimited waiters', 'No fee per order']
export const SETUP_INCLUDES = 'one printer, and 6 months of support and small changes'

export const rupee = (n) => `₹${Number(n).toLocaleString('en-IN')}`
