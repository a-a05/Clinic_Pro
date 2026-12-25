import { createRouter, createWebHistory } from 'vue-router';
import LoginView from '../views/LoginView.vue';
import PatientPortalView from '../views/PatientPortalView.vue';
import RegisterView from '../views/RegisterView.vue';
import ForgotCredentialsView from '../views/ForgotCredentialsView.vue';
import ReceptionistDashboardView from '../views/ReceptionistDashboardView.vue';
import DoctorDashboardView from '../views/DoctorDashboardView.vue';
import StaffLoginView from '../views/StaffLoginView.vue';
import AdminDashboardView from '../views/AdminDashboardView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      alias: '/patient-portal',
      name: 'patient-portal',
      component: PatientPortalView
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      path: '/staff-login',
      name: 'staff-login',
      component: StaffLoginView
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView
    },
    {
      path: '/forgot-credentials',
      name: 'forgot-credentials',
      component: ForgotCredentialsView
    },
    {
      path: '/receptionist-dashboard',
      name: 'receptionist-dashboard',
      component: ReceptionistDashboardView,
      meta: { requiresAuth: true, allowedRoles: ['receptionist', 'administrator'], isStaff: true }
    },
    {
      path: '/doctor-dashboard',
      name: 'doctor-dashboard',
      component: DoctorDashboardView,
      meta: { requiresAuth: true, allowedRoles: ['doctor', 'administrator'], isStaff: true }
    },
    {
      path: '/admin-dashboard',
      name: 'admin-dashboard',
      component: AdminDashboardView,
      meta: { requiresAuth: true, allowedRoles: ['administrator'], isStaff: true }
    }
  ]
});

function getUserRole(user, token) {
  const directRole = user?.role || user?.roleName || user?.rolename;
  if (directRole) return String(directRole).toLowerCase();

  if (token) {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64));
      const tokenRole = payload.role || payload.roleName || payload.rolename;
      if (tokenRole) return String(tokenRole).toLowerCase();
    } catch {
      return '';
    }
  }
  return '';
}

function getHomePathByRole(role) {
  if (role === 'administrator') return '/admin-dashboard';
  if (role === 'doctor') return '/doctor-dashboard';
  if (role === 'receptionist') return '/receptionist-dashboard';
  if (role === 'patient') return '/';
  return '/';
}

router.beforeEach((to, from, next) => {
  if (!to.meta.requiresAuth) {
    return next();
  }

  const token = sessionStorage.getItem('token');
  let user = null;
  try {
    user = JSON.parse(sessionStorage.getItem('user') || 'null');
  } catch {
    user = null;
  }

  if (!token || !user) {
    return next(to.meta.isStaff ? '/staff-login' : '/login');
  }

  const userRole = getUserRole(user, token);

  if (to.meta.allowedRoles && userRole && !to.meta.allowedRoles.includes(userRole)) {
    return next(getHomePathByRole(userRole));
  }

  return next();
});

export default router;