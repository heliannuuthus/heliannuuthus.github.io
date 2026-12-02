import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center gap-6 py-20">
      <h1 className="text-6xl font-bold text-zinc-200 dark:text-zinc-800">404</h1>
      <p className="text-lg text-zinc-500 dark:text-zinc-400">
        This page could not be found.
      </p>
      <Link
        href="/"
        className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
      >
        &larr; Back to home
      </Link>
    </div>
  );
}
