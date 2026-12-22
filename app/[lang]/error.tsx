"use client";

export default function Oops({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap band pt-32">
      <h1>This page did not load</h1>
      <p className="mt-4 max-w-[46ch]">Your cart is saved on this phone. Load the page again, and if it still fails, wait a minute before the next try.</p>
      <button className="btn btn-dark mt-8" onClick={reset}>Load again</button>
    </div>
  );
}
