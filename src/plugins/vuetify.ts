import '@fontsource/rubik/400.css'
import '@fontsource/rubik/500.css'
import '@fontsource/rubik/700.css'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'
import 'vuetify/styles'
import { createVuetify } from 'vuetify'

// Warna di bawah adalah nilai sementara. Ganti dengan token dari skolla-design-tokens.
export default createVuetify({
  icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
  theme: {
    defaultTheme: 'skolla',
    themes: {
      skolla: {
        dark: false,
        colors: {
          background: '#EAF4FF',
          surface: '#FFFFFF',
          primary: '#1B2E6B',
          secondary: '#2F6FE4',
          accent: '#F2B705',
          success: '#1E8E5A',
          warning: '#E08A00',
          error: '#C62F2F'
        }
      }
    }
  },
  defaults: {
    VBtn: { rounded: 'lg', class: 'text-none' },
    VCard: { rounded: 'xl' },
    VTextField: { variant: 'outlined', density: 'comfortable' },
    VSelect: { variant: 'outlined', density: 'comfortable' },
    VTextarea: { variant: 'outlined', density: 'comfortable' }
  }
})
