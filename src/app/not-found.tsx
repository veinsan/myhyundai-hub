import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-[1280px] px-4 py-20 md:px-10">
      <div className="max-w-xl border border-[#D8D8D8] bg-[#F6F3F2] p-8">
        <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
          Page not found
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#444444]">
          The requested myHyundai Hub route does not exist in this competition prototype. Return to the main overview or open one of the four interactive modules directly.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center bg-[#002C5F] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#063162]"
          >
            Back to Overview
          </Link>
          <Link
            href="/cabin"
            className="inline-flex min-h-[44px] items-center justify-center border border-[#000000] bg-white px-6 py-3 text-sm font-semibold text-[#000000] transition-colors duration-150 hover:bg-[#F2F2F2]"
          >
            Open 3D Cabin Simulator
          </Link>
        </div>
      </div>
    </section>
  );
}
