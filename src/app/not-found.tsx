import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 text-center">
      <Backdrop />
      <div>
        <p className="eyebrow">404</p>
        <h1 className="mt-3 text-3xl font-semibold">This page doesn&apos;t exist</h1>
        <Link href="/" className="btn-primary mt-8">Back to home</Link>
      </div>
    </main>
  );
}
