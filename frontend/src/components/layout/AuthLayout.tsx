import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footerText: string;
  footerLinkText: string;
  footerLink: string;
}

export default function AuthLayout({
  title,
  subtitle,
  children,
  footerText,
  footerLinkText,
  footerLink,
}: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-8 flex items-center justify-center gap-2"
        >
          <div className="rounded-xl bg-indigo-600 p-3 text-white">
            <Ticket size={24} />
          </div>

          <span className="text-2xl font-bold text-slate-900">
            Event<span className="text-indigo-600">Book</span>
          </span>
        </Link>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">
            {title}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {subtitle}
          </p>

          <div className="mt-7">{children}</div>

          <p className="mt-6 text-center text-sm text-slate-600">
            {footerText}{" "}
            <Link
              to={footerLink}
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              {footerLinkText}
            </Link>
          </p>
        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} EventBook. All rights reserved.
        </p>
      </div>
    </main>
  );
}