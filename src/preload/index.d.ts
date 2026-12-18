import type { PyLandApi } from './index'

declare global {
  interface Window {
    api: PyLandApi
  }
}

export {}
