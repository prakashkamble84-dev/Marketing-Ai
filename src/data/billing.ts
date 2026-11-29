export const BILLING_DATA = {
    plan: 'Professional',
    cycle: 'Monthly',
    status: 'Active',
    nextRenewal: '2026-12-01',
    limits: {
        generations: { used: 124, total: 500 },
        storage: { used: 45, total: 100 },
        members: { used: 3, total: 5 },
    },
    invoices: [
        { id: 'INV-001', date: '2026-10-01', plan: 'Professional', amount: '$49.00', status: 'Paid' },
        { id: 'INV-002', date: '2026-09-01', plan: 'Professional', amount: '$49.00', status: 'Paid' },
    ]
};
