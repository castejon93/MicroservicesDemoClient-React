import { useForm } from 'react-hook-form';
import { useAuth } from '../hooks/useAuth';
import { useProducts, useCreateProduct, useDeleteProduct } from '../hooks/useProducts';

export default function ProductsPage() {
  const { user, logout } = useAuth();
  const { data: products, isLoading, isError } = useProducts();
  const createMutation = useCreateProduct();
  const deleteMutation = useDeleteProduct();

  const {
    register,
    handleSubmit,
    reset,         // Used to clear the form after a product is created
    formState: { errors, isSubmitting },
  } = useForm({
    // defaultValues sets the initial value of every field.
    // Without this, inputs start as undefined, which React will warn about.
    defaultValues: {
      name: '',
      description: '',
      price: '',
      stock: '',
    },
  });

  const onSubmit = async (data) => {
    // RHF gives us strings for number inputs — convert before sending to API.
    // The backend CreateProductDto expects price as decimal, stock as int.
    await createMutation.mutateAsync({
      name: data.name,
      description: data.description,
      price: parseFloat(data.price),
      stock: parseInt(data.stock, 10),
    });

    // reset() clears all fields back to their defaultValues after creation.
    // Without this the form retains the last submitted values.
    reset();
  };

  if (isLoading) return <p>Loading products…</p>;
  if (isError) return <p>Error loading products. Are you logged in?</p>;

  return (
    <div>
      <header>
        <h1>Welcome, {user?.firstName} {user?.lastName} ({user?.role})</h1>
        <button onClick={logout}>Logout</button>
      </header>

      <section>
        <h2>Add Product</h2>
        <form onSubmit={handleSubmit(onSubmit)}>

          <input
            placeholder="Name"
            {...register('name', {
              required: 'Product name is required',
              maxLength: { value: 100, message: 'Name cannot exceed 100 characters' },
            })}
          />
          {errors.name && <p style={{ color: 'red' }}>{errors.name.message}</p>}

          <input
            placeholder="Description"
            {...register('description')}
            // No rules — description is optional in CreateProductDto
          />

          <input
            type="number"
            placeholder="Price"
            {...register('price', {
              required: 'Price is required',
              min: { value: 0, message: 'Price must be a positive number' },
              // validate runs after the built-in rules.
              // parseFloat returns NaN for blank strings — catches that case.
              validate: (v) => !isNaN(parseFloat(v)) || 'Enter a valid price',
            })}
          />
          {errors.price && <p style={{ color: 'red' }}>{errors.price.message}</p>}

          <input
            type="number"
            placeholder="Stock"
            {...register('stock', {
              required: 'Stock is required',
              min: { value: 0, message: 'Stock cannot be negative' },
              validate: (v) => Number.isInteger(Number(v)) || 'Stock must be a whole number',
            })}
          />
          {errors.stock && <p style={{ color: 'red' }}>{errors.stock.message}</p>}

          {/* isSubmitting waits for the mutateAsync promise to settle */}
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create'}
          </button>
        </form>
      </section>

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