// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import App from './App'

const { mockGet } = vi.hoisted(() => ({
  mockGet: vi.fn().mockResolvedValue({ data: { user: null } }),
}))

class TestIntersectionObserver implements IntersectionObserver {
  readonly root = null
  readonly rootMargin = ''
  readonly scrollMargin = ''
  readonly thresholds: number[] = []

  constructor(_callback: IntersectionObserverCallback, _options?: IntersectionObserverInit) {}

  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

vi.mock('axios', () => ({
  default: {
    create: () => ({ get: mockGet, post: vi.fn(), put: vi.fn() }),
    isAxiosError: () => false,
  },
}))

beforeEach(() => {
  mockGet.mockResolvedValue({ data: { user: null } })
  globalThis.IntersectionObserver = TestIntersectionObserver
})

it('shows the public landing page and registration link when signed out', () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: /challenge your mind/i })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /start learning/i })).toHaveAttribute('href', '/register')
})
