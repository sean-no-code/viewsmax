import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'
import i18n from '@/i18n'

// Start i18next as the app does, so t() fills {{placeholders}}, plurals and
// <Trans> render their English defaults. Pinned to English: tests assert English
// text whatever language the machine running them uses.
void i18n.changeLanguage('en')

// Mock environment variables
Object.defineProperty(import.meta, 'env', {
  value: {
    VITE_API_BASE_URL: 'http://localhost:3000',
    VITE_GOOGLE_CLIENT_ID: 'test-google-client-id',
    VITE_PAYPAL_CLIENT_ID: 'test-paypal-client-id',
    VITE_PAYPAL_PLAN_ID: 'test-paypal-plan-id',
  },
  writable: true,
})

// Mock import.meta.env globally
vi.stubGlobal('import', {
  meta: {
    env: {
      VITE_API_BASE_URL: 'http://localhost:3000',
      VITE_GOOGLE_CLIENT_ID: 'test-google-client-id',
      VITE_PAYPAL_CLIENT_ID: 'test-paypal-client-id',
      VITE_PAYPAL_PLAN_ID: 'test-paypal-plan-id',
    }
  }
})

// Mock fetch globally
global.fetch = vi.fn()

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
})

// Mock window.location
Object.defineProperty(window, 'location', {
  value: {
    href: 'http://localhost:3000',
    origin: 'http://localhost:3000',
    pathname: '/',
    search: '',
    hash: '',
  },
  writable: true,
})

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

// React Flow (@xyflow/react) measures nodes and the viewport; happy-dom has
// no layout engine, so give it the primitives it reads (per its testing guide).
if (typeof globalThis.DOMMatrixReadOnly === 'undefined') {
  class DOMMatrixReadOnlyMock {
    m22: number
    constructor(transform?: string) {
      const scale = transform?.match(/scale\(([1-9.])\)/)?.[1]
      this.m22 = scale !== undefined ? +scale : 1
    }
  }
  // @ts-expect-error minimal stand-in
  globalThis.DOMMatrixReadOnly = DOMMatrixReadOnlyMock
}
Object.defineProperties(globalThis.HTMLElement.prototype, {
  offsetHeight: { get() { return parseFloat(this.style.height) || 1 }, configurable: true },
  offsetWidth: { get() { return parseFloat(this.style.width) || 1 }, configurable: true },
})
// @ts-expect-error happy-dom lacks getBBox
globalThis.SVGElement.prototype.getBBox = () => ({ x: 0, y: 0, width: 0, height: 0 })
// React Flow calls `new ResizeObserver(...)`; the arrow-function mock above is
// not constructible, so replace it with a class that is.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
