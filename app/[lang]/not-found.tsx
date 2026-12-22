import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap band pt-32">
      <h1>This jar is not on our shelf</h1>
      <p className="mt-4 max-w-[46ch]">The page may have moved, or the link lost a letter on the way. Everything being cooked is on the batches page.</p>
      <Link href="/shop" className="btn btn-dark mt-8">See every batch</Link>
    </div>
  );
}
