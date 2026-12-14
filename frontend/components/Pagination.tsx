import Link from "next/link";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  // Builds the URL for a page, so the caller decides which filters to keep.
  getHref: (page: number) => string;
};

type PageItem = number | "gap";

// First page, last page and the pages around the current one, with gaps between.
function getPageItems(currentPage: number, totalPages: number): PageItem[] {
  const pages = [1, currentPage - 1, currentPage, currentPage + 1, totalPages]
    .filter((page) => page >= 1 && page <= totalPages)
    .filter((page, index, all) => all.indexOf(page) === index)
    .sort((a, b) => a - b);

  const items: PageItem[] = [];
  let previous = 0;

  for (const page of pages) {
    if (page - previous > 1) items.push("gap");
    items.push(page);
    previous = page;
  }

  return items;
}

export default function Pagination({ currentPage, totalPages, getHref }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="pagination">
      <ul className="pagination__list">
        <li>
          {currentPage > 1 ? (
            <Link href={getHref(currentPage - 1)} className="pagination__link" rel="prev">
              Previous
            </Link>
          ) : (
            <span className="pagination__link pagination__link--off" aria-disabled="true">
              Previous
            </span>
          )}
        </li>

        {getPageItems(currentPage, totalPages).map((item, index) => (
          <li key={item === "gap" ? `gap-${index}` : item}>
            {item === "gap" ? (
              <span className="pagination__gap" aria-hidden="true">
                &hellip;
              </span>
            ) : item === currentPage ? (
              <span className="pagination__current" aria-current="page">
                <span className="sr-only">Page </span>
                {item}
              </span>
            ) : (
              <Link href={getHref(item)} className="pagination__link">
                <span className="sr-only">Page </span>
                {item}
              </Link>
            )}
          </li>
        ))}

        <li>
          {currentPage < totalPages ? (
            <Link href={getHref(currentPage + 1)} className="pagination__link" rel="next">
              Next
            </Link>
          ) : (
            <span className="pagination__link pagination__link--off" aria-disabled="true">
              Next
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
