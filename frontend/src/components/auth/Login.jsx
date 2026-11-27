import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { loginUser } from "../../redux/authSlice";
import Input from "../ui/Input";
import AuthLayout from "./AuthLayout";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { getToken } from "../../helper";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { register, handleSubmit, watch } = useForm();
  const { user, status, error } = useSelector((state) => state.auth);

  useEffect(() => {
    if (error) {
      const subscription = watch(() => {
        if (error) {
          dispatch({ type: "auth/clearError" });
        }
      });
      return () => subscription.unsubscribe();
    }
  }, [watch, error, dispatch]);

  const onSubmit = (data) => dispatch(loginUser(data));

  useEffect(() => {
    if (user && getToken()) {
      const from = location.state?.from;
      const oaPrepRequested = from?.pathname === "/oa-prep" ||
        new URLSearchParams(location.search).get("next") === "/oa-prep";
      if (oaPrepRequested) navigate("/oa-prep", { replace: true });
      else if (user.role === "admin") navigate("/admin-login");
      else if (user.role === "mentor") navigate("/mentor-login");
      else {
        const returnPath = from?.pathname;
        navigate(returnPath?.startsWith("/booking-page/") ? returnPath : "/user-login");
      }
    }
  }, [user, navigate, location.state, location.search]);

  return (
    <AuthLayout
      title="Sign in to your account"
      error={error}
      onSubmit={handleSubmit(onSubmit)}
      loading={status === "loading"}
      submitLabel="Log in"
      loadingLabel="Logging in..."
      prompt="Don't have an account?"
      linkTo="/signup"
      linkLabel="Sign up"
    >
      <Input
        label="Email"
        autoComplete="email"
        placeholder="Enter your email"
        type="email"
        {...register("email", {
          required: "Email is required",
          pattern: {
            value: /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
            message: "Enter a valid email address",
          },
        })}
      />
      <Input
        label="Password"
        autoComplete="current-password"
        type="password"
        placeholder="Enter your password"
        {...register("password", {
          required: "Password is required",
        })}
      />
    </AuthLayout>
  );
}

export default Login;
