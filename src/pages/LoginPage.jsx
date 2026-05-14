// LoginPage.jsx
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  // useForm() initialises RHF.
  // isSubmitting is true while the async handleSubmit callback is running —
  // we use it to disable the button instead of a separate 'loading' state.
  // setError lets us inject server-side failures into the same errors object.
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm();

  // handleSubmit calls this ONLY when all validation rules pass.
  // The argument `data` is an object with { emailOrUsername, password } —
  // RHF collected these from the registered inputs.
  const onSubmit = async (data) => {
    const result = await login(data.emailOrUsername, data.password);

    if (!result.success) {
      // Inject the server error as a non-field "root" error.
      // This makes it appear in errors.root.message without attaching
      // it to any specific field — perfect for generic "invalid credentials".
      setError('root', { message: result.message });
    } else {
      navigate('/products');
    }
  };

  return (
    // handleSubmit(onSubmit) does two things:
    //   1. Calls e.preventDefault() automatically (no need to do it yourself)
    //   2. Validates all fields; only calls onSubmit() if everything passes
    <form onSubmit={handleSubmit(onSubmit)}>
      <h2>Login</h2>

      {/* Root-level server error — shown when login API returns success: false */}
      {errors.root && <p style={{ color: 'red' }}>{errors.root.message}</p>}

      <input
        placeholder="Email or Username"
        // register() wires the input into RHF with validation rules.
        // 'required' here is both a rule AND its error message.
        {...register('emailOrUsername', {
          required: 'Email or username is required',
        })}
      />
      {/* Show the field-level error directly below its input */}
      {errors.emailOrUsername && (
        <p style={{ color: 'red' }}>{errors.emailOrUsername.message}</p>
      )}

      <input
        type="password"
        placeholder="Password"
        {...register('password', {
          required: 'Password is required',
          minLength: {
            value: 8,
            message: 'Password must be at least 8 characters',
          },
        })}
      />
      {errors.password && (
        <p style={{ color: 'red' }}>{errors.password.message}</p>
      )}

      {/* isSubmitting is true while onSubmit's promise is pending */}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Logging in…' : 'Login'}
      </button>

      <p>
        No account? <a href="/register">Register</a>
      </p>
    </form>
  );
}