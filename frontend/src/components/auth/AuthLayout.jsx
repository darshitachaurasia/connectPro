import { Button } from "antd";
import { Link } from "react-router-dom";
import Logo from "../layout/Logo";

export default function AuthLayout({
  title,
  error,
  onSubmit,
  loading,
  submitLabel,
  loadingLabel,
  prompt,
  linkTo,
  linkLabel,
  children,
}) {
  return (
    <section className="flex flex-1 items-center justify-center bg-gradient-to-br from-app-page to-blue-50 px-4 py-10 sm:py-16">
      <div className="w-full max-w-md rounded-2xl border border-app-border bg-app-surface p-6 shadow-sm sm:p-8">
        <Logo width="120px" />
        <h1 className="mt-4 text-center text-2xl font-bold text-app-ink">{title}</h1>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          {children}
          <Button type="primary" htmlType="submit" block disabled={loading}>
            {loading ? loadingLabel : submitLabel}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-app-muted">
          {prompt}{" "}
          <Link to={linkTo} className="font-semibold text-blue-700 hover:underline">
            {linkLabel}
          </Link>
        </p>
      </div>
    </section>
  );
}
