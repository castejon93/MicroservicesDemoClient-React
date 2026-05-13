// src/api/productsApi.test.js
// Unit tests for all Products API functions.
// Same strategy as authApi.test.js — mock axiosInstance to avoid real HTTP.

import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from './productsApi';

jest.mock('./axiosInstance', () => ({
  // __esModule: true is required so Babel's _interopRequireDefault doesn't
  // double-wrap the export — otherwise axiosInstance.get/.post are undefined.
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  },
}));

import axiosInstance from './axiosInstance';

beforeEach(() => jest.clearAllMocks());

// Mock product data matching the ProductDto shape from the backend
const mockProduct = {
  id: '42',
  name: 'Test Widget',
  description: 'A widget for testing',
  price: 9.99,
  stock: 100,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('getAllProducts', () => {
  it('calls GET /api/products', async () => {
    axiosInstance.get.mockResolvedValueOnce({ data: [mockProduct] });

    const result = await getAllProducts();

    expect(axiosInstance.get).toHaveBeenCalledWith('/api/products');
    expect(result.data).toEqual([mockProduct]);
  });
});

describe('getProductById', () => {
  it('calls GET /api/products/:id with the correct ID', async () => {
    axiosInstance.get.mockResolvedValueOnce({ data: mockProduct });

    await getProductById('42');

    // Template literal must produce the correct path
    expect(axiosInstance.get).toHaveBeenCalledWith('/api/products/42');
  });

  it('passes the ID as a string in the URL', async () => {
    axiosInstance.get.mockResolvedValueOnce({ data: mockProduct });

    await getProductById(42); // passing a number

    // JavaScript template literal coerces 42 → "42"
    expect(axiosInstance.get).toHaveBeenCalledWith('/api/products/42');
  });
});

describe('createProduct', () => {
  it('calls POST /api/products with CreateProductDto body', async () => {
    const newProduct = { name: 'Widget', description: 'New', price: 5.0, stock: 50 };
    axiosInstance.post.mockResolvedValueOnce({ data: { id: '99', message: 'Product created successfully' } });

    const result = await createProduct(newProduct);

    expect(axiosInstance.post).toHaveBeenCalledWith('/api/products', newProduct);
    expect(result.data.message).toBe('Product created successfully');
  });
});

describe('updateProduct', () => {
  it('calls PUT /api/products/:id with the updated data', async () => {
    const updates = { name: 'Updated Widget', price: 12.99, stock: 80 };
    axiosInstance.put.mockResolvedValueOnce({ data: { message: 'Product updated successfully' } });

    await updateProduct('42', updates);

    expect(axiosInstance.put).toHaveBeenCalledWith('/api/products/42', updates);
  });
});

describe('deleteProduct', () => {
  it('calls DELETE /api/products/:id', async () => {
    axiosInstance.delete.mockResolvedValueOnce({ data: { message: 'Product deleted successfully' } });

    await deleteProduct('42');

    expect(axiosInstance.delete).toHaveBeenCalledWith('/api/products/42');
  });
});