// RegisterPage.jsx
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  // NOTE: we alias useAuth's 'register' to 'registerUser' to avoid naming
  // conflict with RHF's 'register' function — both would be named 'register'.
  const {
    register,    // RHF's register
    handleSubmit,
    setError,
    watch,       // Needed to read 'password' for the confirmPassword validator
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    // At this point confirmPassword has already passed validation,
    // so we don't need to send it to the API.
    const { confirmPassword, ...payload } = data;

    const result = await registerUser(payload);

    if (!result.success) {
      setError('root', { message: result.message });
    } else {
      navigate('/products');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <h2>Create Account</h2>

      {errors.root && <p style={{ color: 'red' }}>{errors.root.message}</p>}

      <input
        placeholder="First Name"
        {...register('firstName', {
          required: 'First name is required',
        })}
      />
      {errors.firstName && <p style={{ color: 'red' }}>{errors.firstName.message}</p>}

      <input
        placeholder="Last Name"
        {...register('lastName', {
          required: 'Last name is required',
        })}
      />
      {errors.lastName && <p style={{ color: 'red' }}>{errors.lastName.message}</p>}

      <input
        placeholder="Username (3–50 chars)"
        {...register('username', {
          required: 'Username is required',
          minLength: { value: 3, message: 'Username must be at least 3 characters' },
          maxLength: { value: 50, message: 'Username cannot exceed 50 characters' },
        })}
      />
      {errors.username && <p style={{ color: 'red' }}>{errors.username.message}</p>}

      <input
        type="email"
        placeholder="Email"
        {...register('email', {
          required: 'Email is required',
          pattern: {
            // Standard email format check
            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            message: 'Enter a valid email address',
          },
        })}
      />
      {errors.email && <p style={{ color: 'red' }}>{errors.email.message}</p>}

      <input
        type="password"
        placeholder="Password (min 8 chars, e.g. Pass1@word)"
        {...register('password', {
          required: 'Password is required',
          minLength: { value: 8, message: 'Password must be at least 8 characters' },
          pattern: {
            // Must contain: uppercase, lowercase, digit, special char (@$!%*?&)
            // This matches the RegisterRequestDto validation on the backend.
            value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/,
            message: 'Password must contain uppercase, lowercase, number and special character (@$!%*?&)',
          },
        })}
      />
      {errors.password && <p style={{ color: 'red' }}>{errors.password.message}</p>}

      <input
        type="password"
        placeholder="Confirm Password"
        {...register('confirmPassword', {
          required: 'Please confirm your password',
          validate: (value) => {
            // watch('password') reads the current live value of the password field.
            // If they don't match, this message is shown as errors.confirmPassword.message.
            // RHF re-runs this validator whenever confirmPassword changes.
            return value === watch('password') || 'Passwords do not match';
          },
        })}
      />
      {errors.confirmPassword && (
        <p style={{ color: 'red' }}>{errors.confirmPassword.message}</p>
      )}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Registering…' : 'Register'}
      </button>
    </form>
  );
}