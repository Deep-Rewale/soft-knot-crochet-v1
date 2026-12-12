import { Fragment } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const buttonClass =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-md border px-2.5 text-sm font-medium " +
  "outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#5F7355] disabled:cursor-not-allowed disabled:opacity-45";
const normalClass = "border-[#EAE6DE] bg-white text-[#45443E] enabled:hover:bg-[#F5F4EF]";
const currentClass = "border-[#829477] bg-[#E8EFE4] font-semibold text-[#40533A]";

export default function AdminPagination({ label, page, totalPages, summary, onPageChange, listHeading }) {
  const pages = totalPages <= 7
    ? Array.from({ length: totalPages }, (_, index) => index + 1)
    : [...new Set([1, page - 1, page, page + 1, totalPages])]
        .filter((number) => number >= 1 && number <= totalPages)
        .sort((a, b) => a - b);

  function changePage(nextPage) {
    if (nextPage === page) return;
    onPageChange(nextPage);
    listHeading.current?.focus();
  }

  return (
    <nav
      aria-label={`${label} pagination`}
      className="mt-5 flex flex-col items-center gap-3 rounded-md border border-[#EAE6DE] bg-white p-3 sm:flex-row sm:justify-between"
    >
      <div className="text-center text-sm text-[#68645D] sm:text-left">
        <p className="font-medium">Page {page} of {totalPages}</p>
        <p>{summary}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          className={`${buttonClass} ${normalClass}`}
          disabled={page === 1}
          aria-label="Previous page"
          onClick={() => changePage(page - 1)}
        >
          <ChevronLeft size={16} aria-hidden="true" /> Previous
        </button>
        {pages.map((number, index) => (
          <Fragment key={number}>
            {index > 0 && number - pages[index - 1] > 1 && (
              <span className="px-1 text-[#68645D]" aria-hidden="true">…</span>
            )}
            <button
              type="button"
              aria-label={`Page ${number}`}
              aria-current={number === page ? "page" : undefined}
              className={`${buttonClass} ${number === page ? currentClass : normalClass}`}
              onClick={() => changePage(number)}
            >
              {number}
            </button>
          </Fragment>
        ))}
        <button
          type="button"
          className={`${buttonClass} ${normalClass}`}
          disabled={page === totalPages}
          aria-label="Next page"
          onClick={() => changePage(page + 1)}
        >
          Next <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
