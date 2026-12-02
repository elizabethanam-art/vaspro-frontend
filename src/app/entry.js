// Runs once for every Vue island. Here it installs Vue Router so the dashboard island can use it.
import { createRouter, createWebHistory, createMemoryHistory } from 'vue-router';

const soon = () => import('./views/Placeholder.vue');
const routes = [
  { path: '/', component: () => import('./views/Overview.vue'), meta: { title: 'Home page' } },
  // Products and Channels are two pages built from one view (Products.vue), told apart by the `kind` prop.
  { path: '/guide/products', component: () => import('./views/Products.vue'), props: { kind: 'products' }, meta: { title: 'Guide' } },
  { path: '/guide/channels', component: () => import('./views/Products.vue'), props: { kind: 'channels' }, meta: { title: 'Guide' } },
  { path: '/services', redirect: '/guide/products?tab=available' }, // old URL
  { path: '/guide', component: () => import('./views/Guide.vue'), meta: { title: 'Guide' } },
  { path: '/bulk-sms', component: () => import('./views/BulkSms.vue'), meta: { title: 'Bulk SMS' } },
  { path: '/contacts', component: () => import('./views/Contacts.vue'), meta: { title: 'Contacts' } },
  { path: '/sender-ids', component: soon, meta: { title: 'Sender IDs' } },
  { path: '/developers', component: soon, meta: { title: 'Developers' } },
  { path: '/reports', component: soon, meta: { title: 'Reports' } },
  { path: '/billing', component: soon, meta: { title: 'Billing' } },
  { path: '/notifications', component: soon, meta: { title: 'Notifications' } },
  { path: '/support', component: soon, meta: { title: 'Support' } },
  { path: '/settings', component: () => import('./views/Settings.vue'), meta: { title: 'Settings' } },
];

export const router = createRouter({
  // Memory history on the server (no window there); real URLs under /app/ in the browser.
  history: import.meta.env.SSR ? createMemoryHistory() : createWebHistory('/app/'),
  routes,
});

export default (app) => {
  app.use(router);
};
