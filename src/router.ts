import { createRouter, createWebHistory } from 'vue-router'
import { isAdminLoggedIn } from '@/services/auth'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'claim', component: () => import('@/views/ClaimView.vue') },
    { path: '/admin/login', name: 'admin-login', component: () => import('@/views/AdminLoginView.vue') },
    {
      path: '/admin',
      component: () => import('@/components/admin/AdminLayout.vue'),
      meta: { requiresAdmin: true },
      children: [
        { path: '', name: 'admin', component: () => import('@/views/AdminStatsView.vue') },
        { path: 'input-kode', name: 'admin-input', component: () => import('@/views/AdminAddCodesView.vue') },
        { path: 'klaim', name: 'admin-claims', component: () => import('@/views/AdminClaimsView.vue') }
      ]
    },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

// meta.requiresAdmin diwarisi oleh rute anak, jadi semua halaman admin dijaga di sini.
router.beforeEach(async (to) => {
  if (!to.meta.requiresAdmin) return true
  try {
    return (await isAdminLoggedIn()) ? true : { name: 'admin-login' }
  } catch {
    return { name: 'admin-login' }
  }
})
