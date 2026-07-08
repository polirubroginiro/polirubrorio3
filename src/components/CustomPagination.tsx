import { useMemo, useState } from "react";
import { Button, Skeleton } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import "../styles/CustomPagination.scss";

export const PAGE_SIZE = 10;

export function getPageCount(totalItems: number, pageSize = PAGE_SIZE) {
  return Math.max(1, Math.ceil(totalItems / pageSize));
}

export function getPageItems<T>(items: T[], page: number, pageSize = PAGE_SIZE) {
  return items.slice((page - 1) * pageSize, page * pageSize);
}

function getVisiblePages(page: number, totalPages: number) {
  const pages = new Set<number>([1, totalPages]);
  for (let current = page - 2; current <= page + 2; current += 1) {
    if (current > 1 && current < totalPages) pages.add(current);
  }
  return Array.from(pages).sort((a, b) => a - b);
}

export default function CustomPagination({
  page,
  totalPages,
  onPageChange
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  const [isChanging, setIsChanging] = useState(false);
  const visiblePages = useMemo(() => getVisiblePages(page, totalPages), [page, totalPages]);

  if (totalPages <= 1) return null;

  const changePage = (nextPage: number) => {
    if (nextPage === page || nextPage < 1 || nextPage > totalPages) return;
    setIsChanging(true);
    onPageChange(nextPage);
    window.setTimeout(() => setIsChanging(false), 220);
  };

  return (
    <nav className="custom-pagination" aria-label="Paginacion">
      <Button
        className="custom-pagination__nav"
        variant="outlined"
        startIcon={<ChevronLeftIcon />}
        onClick={() => changePage(page - 1)}
        disabled={page <= 1}
      >
        Anterior
      </Button>

      <div className="custom-pagination__desktop" aria-live="polite">
        {isChanging ? (
          <Skeleton className="custom-pagination__skeleton" variant="rounded" />
        ) : (
          visiblePages.map((pageNumber, index) => {
            const previousPage = visiblePages[index - 1];
            const hasGap = previousPage && pageNumber - previousPage > 1;

            return (
              <span className="custom-pagination__group" key={pageNumber}>
                {hasGap && <span className="custom-pagination__ellipsis">...</span>}
                <button
                  type="button"
                  className={`custom-pagination__page ${pageNumber === page ? "custom-pagination__page--active" : ""}`}
                  onClick={() => changePage(pageNumber)}
                  aria-current={pageNumber === page ? "page" : undefined}
                >
                  {pageNumber}
                </button>
              </span>
            );
          })
        )}
      </div>

      <div className="custom-pagination__mobile" aria-live="polite">
        {isChanging ? <Skeleton width={118} height={34} variant="rounded" /> : <span>Página {page} de {totalPages}</span>}
      </div>

      <Button
        className="custom-pagination__nav"
        variant="outlined"
        endIcon={<ChevronRightIcon />}
        onClick={() => changePage(page + 1)}
        disabled={page >= totalPages}
      >
        Siguiente
      </Button>
    </nav>
  );
}
