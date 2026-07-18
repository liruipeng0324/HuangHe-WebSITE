import { createApp, h } from 'vue'
import App from './App.vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import { NConfigProvider } from 'naive-ui'
import PrimeVue from 'primevue/config'
import Aura from '@primevue/themes/aura'
import './style.css'
import './contact.css'
import './theme.css'

const Root = {
  render() {
    return h(NConfigProvider, null, {
      default: () => h(App),
    })
  },
}

const app = createApp(Root)

app.use(ElementPlus)
app.use(PrimeVue, {
  theme: {
    preset: Aura,
    options: {
      cssLayer: false,
      darkModeSelector: 'system',
      prefix: 'p',
    },
  },
})

app.mount('#app')
