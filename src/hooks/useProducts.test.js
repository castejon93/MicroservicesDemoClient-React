// src/hooks/useProducts.test.js
// Tests for the React Query hooks in useProducts.js.
// React Query hooks require a QueryClient + QueryClientProvider wrapper.
// We mock the productsApi module to control API responses.

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useProducts, useProduct } from './useProducts';

// Mock the API layer — same pattern as before
jest.mock('../api/productsApi', () => ({
  getAllProducts: jest.fn(),
  getProductById: jest.fn(),
  createProduct: jest.fn(),
  updateProduct: jest.fn(),
  deleteProduct: jest.fn(),
}));

import { getAllProducts, getProductById } from '../api/productsApi';

// Factory function that creates a fresh QueryClient for each test.
// Using a new client per test prevents cached data from leaking between tests.
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Disable retries in tests — we want failures to surface immediately
        retry: false,
        // Disable garbage collection timeout to simplify test cleanup
        gcTime: Infinity,
      },
    },
  });

  // Return a wrapper component that provides the QueryClient
  return ({ children }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}

const mockProducts = [
  { id: '1', name: 'Widget A', price: 5.99, stock: 100 },
  { id: '2', name: 'Widget B', price: 12.99, stock: 50 },
];

beforeEach(() => jest.clearAllMocks());

// ---------------------------------------------------------------------------
// useProducts — fetches all products
// ---------------------------------------------------------------------------
describe('useProducts', () => {
  it('returns products data after a successful fetch', async () => {
    // Arrange: mock the API to return product list
    getAllProducts.mockResolvedValueOnce({ data: mockProducts });

    const { result } = renderHook(() => useProducts(), {
      wrapper: createWrapper(),
    });

    // Initially the query is loading
    expect(result.current.isLoading).toBe(true);

    // Wait for the query to complete (React Query fetches asynchronously)
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Assert: data matches what the API returned
    expect(result.current.data).toEqual(mockProducts);
    expect(getAllProducts).toHaveBeenCalledTimes(1);
  });

  it('sets isError when the API call fails', async () => {
    // Simulate a 500 server error
    getAllProducts.mockRejectedValueOnce(new Error('Server error'));

    const { result } = renderHook(() => useProducts(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error.message).toBe('Server error');
    expect(result.current.data).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// useProduct — fetches a single product by ID
// ---------------------------------------------------------------------------
describe('useProduct', () => {
  it('fetches a single product by ID', async () => {
    const singleProduct = mockProducts[0];
    getProductById.mockResolvedValueOnce({ data: singleProduct });

    const { result } = renderHook(() => useProduct('1'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(singleProduct);
    // Verifies the hook passed the ID correctly to the API function
    expect(getProductById).toHaveBeenCalledWith('1');
  });

  it('does not fetch when ID is undefined (enabled: !!id guard)', () => {
    // The hook has 'enabled: !!id' so passing undefined should skip the fetch
    renderHook(() => useProduct(undefined), {
      wrapper: createWrapper(),
    });

    // The API should never be called because the query is disabled
    expect(getProductById).not.toHaveBeenCalled();
  });
});