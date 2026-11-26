import WebsiteTemplate from './WebsiteTemplate.jsx';
import AdminWebTemplate from './AdminWebTemplate.jsx';
import AdminMobileTemplate from './AdminMobileTemplate.jsx';
import DriverAppTemplate from './DriverAppTemplate.jsx';
import ParentAppTemplate from './ParentAppTemplate.jsx';
import LoginScreenTemplate from './LoginScreenTemplate.jsx';

/**
 * Reusable white-label product template registry.
 * Add new product screens here to automatically render them on the preview page
 * with live logo injection, expand modal, and PNG export.
 */
export const TEMPLATE_REGISTRY = [
  {
    id: 'website',
    title: 'Website',
    category: 'Web',
    spanClass: 'lg:col-span-6',
    component: WebsiteTemplate,
  },
  {
    id: 'admin-web-dashboard',
    title: 'Admin Web Dashboard',
    category: 'Web App',
    spanClass: 'lg:col-span-6',
    component: AdminWebTemplate,
  },
  {
    id: 'admin-mobile-app',
    title: 'Admin Mobile App',
    category: 'Mobile',
    spanClass: 'lg:col-span-4',
    component: AdminMobileTemplate,
  },
  {
    id: 'driver-app',
    title: 'Driver App',
    category: 'Mobile',
    spanClass: 'lg:col-span-4',
    component: DriverAppTemplate,
  },
  {
    id: 'parent-app',
    title: 'Parent App',
    category: 'Mobile',
    spanClass: 'lg:col-span-4',
    component: ParentAppTemplate,
  },
  {
    id: 'login-screen',
    title: 'Login Screen',
    category: 'Auth',
    spanClass: 'lg:col-span-12',
    component: LoginScreenTemplate,
  },
];
