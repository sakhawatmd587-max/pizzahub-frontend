import ProductInner from "./ProductInner";

// Server Component wrapper (Next.js 15+/16): route `params` is a Promise.
// Resolve it exactly ONCE here with `await`, then hand the plain `id`
// string to the Client Component. The client never calls use() on it —
// calling use() on an already-resolved plain object is what threw
// "An unsupported type was passed to use(): [object Object]".
export default async function ProductPage({ params }) {
  const { id } = await params;
  return <ProductInner id={id} />;
}
