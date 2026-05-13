import axiosInstance from './axiosInstance';

// GET /api/products
// Returns: ProductDto[] — array of all products
// ProductDto: { id, name, description, price, stock, createdAt, updatedAt }
export const getAllProducts = () =>
  axiosInstance.get('/api/products');

// GET /api/products/:id
// Returns: ProductDto for the given ID
// Throws 404 if not found
export const getProductById = (id) =>
  axiosInstance.get(`/api/products/${id}`);

// POST /api/products
// Body matches CreateProductDto: { name, description, price, stock }
// Returns: { id, message: "Product created successfully" }
// Status 201 Created
export const createProduct = (data) =>
  axiosInstance.post('/api/products', data);

// PUT /api/products/:id
// Body matches UpdateProductDto: { name, description, price, stock }
// Returns: { message: "Product updated successfully" }
export const updateProduct = (id, data) =>
  axiosInstance.put(`/api/products/${id}`, data);

// DELETE /api/products/:id
// Returns: { message: "Product deleted successfully" }
export const deleteProduct = (id) =>
  axiosInstance.delete(`/api/products/${id}`);