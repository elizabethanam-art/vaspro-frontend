// Product groupings shared by Products.vue (products vs channels).
// `match` picks catalogue entries (GET .../services) by code/name. Only the Payments text is from the design.
export const PRODUCTS = [
  { key: 'payments', title: 'Payments', icon: 'payments', tone: 'pink', match: ['collection', 'payout', 'payment'], text: 'Manage your payment services and integrations to make collecting and processing customer payments simple.' },
  { key: 'surveys', title: 'Surveys', icon: 'survey', tone: 'mauve', match: ['survey'], text: 'Create surveys and collect feedback from your customers.' },
  { key: 'rewards', title: 'Rewards', icon: 'gift', tone: 'peach', match: ['reward'], text: 'Reward your customers with airtime and data.' },
  { key: 'campaigns', title: 'Campaigns', icon: 'team', tone: 'blue', match: ['campaign'], text: 'Plan and run messaging campaigns for your audience.' },
  { key: 'premium', title: 'Premium Services', icon: 'badge', tone: 'sage', match: ['premium'], text: 'Get access to premium services for your business.' },
  { key: 'contacts', title: 'Contacts', icon: 'idcard', tone: 'slate', match: ['contact'], text: 'Import and manage your contacts and groups.' },
];
export const isProductService = (s) => PRODUCTS.some((p) => p.match.some((m) => `${s.code} ${s.name}`.toLowerCase().includes(m)));
