import { createRouter, createWebHistory } from 'vue-router'
import { isAdminLoggedIn } from '@/services/auth'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'claim', component: () => import('@/views/ClaimView.vue') },
    { path: '/admin/login', name: 'admin-login', component: () => import('@/views/AdminLoginView.vue') },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/views/AdminView.vue'),
      meta: { requiresAdmin: true }
    },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

router.beforeEach(async (to) => {
  if (!to.meta.requiresAdmin) return true
  try {
    return (await isAdminLoggedIn()) ? true : { name: 'admin-login' }
  } catch {
    return { name: 'admin-login' }
  }
})
