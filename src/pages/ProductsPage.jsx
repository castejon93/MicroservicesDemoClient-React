import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useProducts, useCreateProduct, useDeleteProduct } from '../hooks/useProducts';

export default function ProductsPage() {
  const { user, logout } = useAuth();

  // React Query — data is { id, name, description, price, stock, createdAt }
  const { data: products, isLoading, isError } = useProducts();

  // Mutations — automatically refresh the product list on success
  const createMutation = useCreateProduct();
  const deleteMutation = useDeleteProduct();

  // CreateProductDto fields: name, description, price, stock
  const [newProduct, setNewProduct] = useState({
    name: '', description: '', price: '', stock: '',
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    // Convert price/stock to numbers (API expects decimal/int)
    await createMutation.mutateAsync({
      ...newProduct,
      price: parseFloat(newProduct.price),
      stock: parseInt(newProduct.stock, 10),
    });
    setNewProduct({ name: '', description: '', price: '', stock: '' });
  };

  if (isLoading) return <p>Loading products…</p>;
  if (isError) return <p>Error loading products. Are you logged in?</p>;

  return (
    <div>
      <header>
        {/* UserInfo from AuthResponseDto: firstName, lastName, role */}
        <h1>Welcome, {user?.firstName} {user?.lastName} ({user?.role})</h1>
        <button onClick={logout}>Logout</button>
      </header>

      {/* Create Product Form */}
      <section>
        <h2>Add Product</h2>
        <form onSubmit={handleCreate}>
          <input
            placeholder="Name"
            value={newProduct.name}
            onChange={(e) => setNewProduct((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <input
            placeholder="Description"
            value={newProduct.description}
            onChange={(e) => setNewProduct((p) => ({ ...p, description: e.target.value }))}
          />
          <input
            type="number"
            placeholder="Price"
            value={newProduct.price}
            onChange={(e) => setNewProduct((p) => ({ ...p, price: e.target.value }))}
            required
          />
          <input
            type="number"
            placeholder="Stock"
            value={newProduct.stock}
            onChange={(e) => setNewProduct((p) => ({ ...p, stock: e.target.value }))}
            required
          />
          <button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creating…' : 'Create'}
          </button>
        </form>
      </section>

      {/* Product List */}
      <ul>
        {products?.map((product) => (
          <li key={product.id}>
            <strong>{product.name}</strong> — ${product.price} — {product.stock} in stock
            <p>{product.description}</p>
            <small>Created: {new Date(product.createdAt).toLocaleDateString()}</small>
            <button
              onClick={() => deleteMutation.mutate(product.id)}
              disabled={deleteMutation.isPending}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}