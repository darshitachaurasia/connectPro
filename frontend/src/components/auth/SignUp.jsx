import { useNavigate } from "react-router-dom";
import Input from "../ui/Input";
import AuthLayout from "./AuthLayout";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { signUpUser } from "../../redux/authSlice";
import { useEffect, useId } from "react";
import { toast } from "react-toastify";

function SignUp() {
  const { error, status } = useSelector(state => state.auth);
  const dispatch = useDispatch();
  const { register, handleSubmit, setValue, watch } = useForm();
  const navigate = useNavigate();
  const roleId = useId();

  useEffect(() => {
    if (error) {
      const subscription = watch(() => {
        if (error) dispatch({ type: "auth/clearError" });
      });
      return () => subscription.unsubscribe();
    }
  }, [watch, error, dispatch]);

  const onSubmit = data => {
    dispatch(signUpUser(data)).then(res => {
      if (res.meta.requestStatus === "fulfilled") {
        const role = res.payload?.role;
        navigate(role ? `/${role}-login` : "/");
      } else {
        toast.error(res.payload || "Signup failed. Please try again.");
      }
    });
  };

  return (
    <AuthLayout
      title="Create your account"
      error={error}
      onSubmit={handleSubmit(onSubmit)}
      loading={status === "loading"}
      submitLabel="Create account"
      loadingLabel="Creating..."
      prompt="Already have an account?"
      linkTo="/login"
      linkLabel="Log in"
    >
      <Input
        label="Full name"
        autoComplete="name"
        placeholder="Your full name"
        {...register("fullname", { required: "Name is required" })}
      />
      <Input
        label="Email"
        autoComplete="email"
        type="email"
        placeholder="you@example.com"
        {...register("email", {
          required: "Email is required",
          pattern: {
            value: /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
            message: "Invalid email address",
          },
        })}
      />
      <Input
        label="Password"
        autoComplete="new-password"
        type="password"
        placeholder="Create a password"
        {...register("password", { required: "Password is required" })}
      />
      <div>
        <label className="mb-1 block text-sm font-medium text-app-ink" htmlFor={roleId}>
          Role
        </label>
        <select
          id={roleId}
          className="app-field"
          onChange={event => setValue("role", event.target.value)}
          defaultValue=""
        >
          <option value="" disabled>Select your role</option>
          <option value="user">User</option>
          <option value="mentor">Mentor</option>
          <option value="admin">Admin</option>
        </select>
      </div>
    </AuthLayout>
  );
}

export default SignUp;
