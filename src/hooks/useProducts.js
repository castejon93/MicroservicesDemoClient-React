import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../api/productsApi';

// Fetch all products — cached under the key ['products']
// React Query automatically refetches when the window regains focus
export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: () => getAllProducts().then((res) => res.data),
  });
}

// Fetch a single product by ID — cached under ['products', id]
export function useProduct(id) {
  return useQuery({
    queryKey: ['products', id],
    queryFn: () => getProductById(id).then((res) => res.data),
    enabled: !!id, // Don't run if id is undefined/null
  });
}

// Create a product and invalidate the cached list so it refetches
export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => createProduct(data).then((res) => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  });
}

// Update a product — invalidates both the list and this item's detail cache
export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updateProduct(id, data).then((res) => res.data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['products', id] });
    },
  });
}

// Delete a product and refresh the list
export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteProduct(id).then((res) => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  });
}