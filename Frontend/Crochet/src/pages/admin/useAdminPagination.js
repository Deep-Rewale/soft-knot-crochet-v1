import { useEffect, useState } from "react";

export default function useAdminPagination(records, pageSize, collectionSize, [singular, plural]) {
  const [selectedPage, setPage] = useState(1);
  const count = records.length;
  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const page = Math.min(selectedPage, totalPages);
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, count);

  useEffect(() => {
    // Keep a shortened result set on its new last page, even if it grows again.
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages]);

  const range = count ? `${start + 1}–${end}` : "0";
  const label = count === 1 ? singular : plural;
  const filterTotal = count < collectionSize ? ` (${collectionSize} total)` : "";

  return {
    page,
    totalPages,
    setPage,
    pageRecords: records.slice(start, end),
    summary: `Showing ${range} of ${count} ${label}${filterTotal}`,
  };
}
