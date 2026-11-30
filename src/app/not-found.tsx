import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return <main id="main" className="not-found shell"><p className="eyebrow">404</p><h1>Page unavailable.</h1><a className="text-link" href="/"><ArrowLeft size={17} aria-hidden="true" /> Back to home</a></main>;
}
