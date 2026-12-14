"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden mt-8 inline-flex items-center justify-center border border-[#f3eee4]/30 px-4 py-2 text-[0.72rem] font-medium uppercase tracking-[0.16em] text-[#f3eee4] transition hover:border-[#e4c39a] hover:text-[#e4c39a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4c39a]"
    >
      Print resume
    </button>
  );
}
