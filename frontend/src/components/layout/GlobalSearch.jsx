import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LoaderCircle, Search, X } from "lucide-react";
import { searchApi } from "../../api/search";

const RESULT_ROUTES = {
  TASK: "/tasks",
  REMINDER: "/reminders",
  DOCUMENT: "/documents",
  EXPENSE: "/expenses",
  BUDGET: "/expenses",
  SUBSCRIPTION: "/subscriptions",
  NOTIFICATION: "/notifications",
};

const iconButtonClass =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-brand-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50";

function SearchBox({
  inputRef,
  inputId,
  query,
  setQuery,
  loading,
  onSubmit,
  onKeyDown,
  onFocus,
  onClear,
  groups,
  error,
  open,
  activeIndex,
  onSelect,
  onHover,
}) {
  const flattenedResults = groups.flatMap((group) =>
    group.results.map((result) => ({ ...result, category: group.category }))
  );
  const resultId = (index) => `${inputId}-result-${index}`;

  return (
    <div className="relative">
      <form className="relative" role="search" onSubmit={onSubmit}>
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          role="combobox"
          aria-label="Search tasks, reminders, documents and more"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${inputId}-results`}
          aria-activedescendant={activeIndex >= 0 ? resultId(activeIndex) : undefined}
          autoComplete="off"
          maxLength={100}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          onFocus={onFocus}
          placeholder="Search your workspace..."
          className="h-10 w-full rounded-xl border border-line bg-bg py-2 pl-10 pr-20 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
          {query && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-brand-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="submit"
            disabled={!query.trim() || loading}
            aria-label="Search"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </form>

      {open && (
        <div
          id={`${inputId}-results`}
          role={flattenedResults.length && !loading && !error ? "listbox" : "region"}
          aria-label="Global search results"
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(70vh,32rem)] min-w-[min(92vw,24rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-card"
        >
          {loading ? (
            <p role="status" className="flex items-center gap-2 px-3 py-4 text-sm text-muted">
              <LoaderCircle className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
              Searching your workspace…
            </p>
          ) : error ? (
            <div className="px-3 py-4">
              <p role="alert" className="text-sm text-danger">{error}</p>
              <button
                type="button"
                onClick={onSubmit}
                className="mt-2 text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand"
              >
                Try again
              </button>
            </div>
          ) : !query.trim() ? (
            <p className="px-3 py-4 text-sm text-muted">
              Search your tasks, reminders, documents, expenses, budgets, subscriptions and notifications.
            </p>
          ) : flattenedResults.length === 0 ? (
            <p role="status" className="px-3 py-4 text-sm text-muted">No results found.</p>
          ) : (
            <div className="space-y-2">
              {groups.map((group) => (
                <section key={group.category} role="group" aria-label={group.category}>
                  <h3 className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">
                    {group.category}
                  </h3>
                  <ul role="presentation">
                    {group.results.map((result) => {
                      const index = flattenedResults.findIndex((item) =>
                        item.category === group.category &&
                        item.type === result.type &&
                        item.id === result.id
                      );
                      return (
                        <li key={`${result.type}-${result.id}`} role="presentation">
                          <button
                            id={resultId(index)}
                            type="button"
                            role="option"
                            aria-selected={activeIndex === index}
                            onClick={() => onSelect(result)}
                            onMouseEnter={() => onHover(index)}
                            className={`w-full rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                              activeIndex === index ? "bg-brand-soft" : "hover:bg-bg"
                            }`}
                          >
                            <span className="block truncate text-sm font-medium text-ink">{result.title}</span>
                            {result.description && (
                              <span className="mt-0.5 block truncate text-xs text-muted">
                                {result.description}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function GlobalSearch() {
  const navigate = useNavigate();
  const desktopInputRef = useRef(null);
  const mobileInputRef = useRef(null);
  const mobileTriggerRef = useRef(null);
  const activeRequest = useRef(null);
  const requestSequence = useRef(0);
  const lastRequestedQuery = useRef("");
  const [query, setQuery] = useState("");
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const flatResults = useMemo(
    () => groups.flatMap((group) => group.results.map((result) => ({ ...result, category: group.category }))),
    [groups]
  );

  const executeSearch = useCallback(async (value, force = false) => {
    const term = value.trim().replace(/\s+/g, " ");
    if (!term || (!force && lastRequestedQuery.current === term)) {
      return;
    }

    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    const requestId = ++requestSequence.current;
    lastRequestedQuery.current = term;
    setOpen(true);
    setLoading(true);
    setError("");
    setGroups([]);
    setActiveIndex(-1);

    try {
      const response = await searchApi.search(term, { signal: controller.signal });
      if (requestId === requestSequence.current) {
        setGroups(Array.isArray(response?.groups) ? response.groups : []);
      }
    } catch {
      if (!controller.signal.aborted && requestId === requestSequence.current) {
        setError("Search is temporarily unavailable. Please try again.");
      }
    } finally {
      if (requestId === requestSequence.current) {
        activeRequest.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const term = query.trim().replace(/\s+/g, " ");
    activeRequest.current?.abort();
    requestSequence.current += 1;
    if (!term) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      executeSearch(term);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [executeSearch, query]);

  useEffect(() => {
    if (mobileOpen) {
      mobileInputRef.current?.focus();
    }
  }, [mobileOpen]);

  useEffect(() => () => {
    requestSequence.current += 1;
    activeRequest.current?.abort();
  }, []);

  function changeQuery(value) {
    setQuery(value);
    setOpen(true);
    setGroups([]);
    setError("");
    setActiveIndex(-1);
    if (!value.trim()) {
      activeRequest.current?.abort();
      requestSequence.current += 1;
      lastRequestedQuery.current = "";
      setLoading(false);
    } else {
      setLoading(true);
    }
  }

  function clearSearch() {
    changeQuery("");
    setOpen(false);
    (mobileOpen ? mobileInputRef.current : desktopInputRef.current)?.focus();
  }

  function submitSearch(event) {
    event?.preventDefault?.();
    const selected = flatResults[activeIndex];
    if (selected) {
      chooseResult(selected);
      return;
    }
    void executeSearch(query, true);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" && flatResults.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index + 1) % flatResults.length);
    } else if (event.key === "ArrowUp" && flatResults.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index <= 0 ? flatResults.length - 1 : index - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      submitSearch(event);
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (query) {
        clearSearch();
      } else {
        setOpen(false);
        setMobileOpen(false);
      }
    }
  }

  function chooseResult(result) {
    const path = RESULT_ROUTES[result.type];
    if (!path) {
      return;
    }
    navigate(path);
    changeQuery("");
    setOpen(false);
    setMobileOpen(false);
    setActiveIndex(-1);
  }

  function renderSearchBox(inputRef, inputId) {
    return (
      <SearchBox
        inputRef={inputRef}
        inputId={inputId}
        query={query}
        setQuery={changeQuery}
        loading={loading}
        onSubmit={submitSearch}
        onKeyDown={handleKeyDown}
        onFocus={() => setOpen(true)}
        onClear={clearSearch}
        groups={groups}
        error={error}
        open={open}
        activeIndex={activeIndex}
        onSelect={chooseResult}
        onHover={setActiveIndex}
      />
    );
  }

  return (
    <>
      <div className="relative ml-auto hidden max-w-sm flex-1 md:block">
        {renderSearchBox(desktopInputRef, "global-search")}
      </div>
      <button
        ref={mobileTriggerRef}
        type="button"
        onClick={() => {
          setMobileOpen(true);
          setOpen(true);
        }}
        aria-label="Open global search"
        className={`${iconButtonClass} md:hidden`}
      >
        <Search className="h-5 w-5" aria-hidden="true" />
      </button>
      {mobileOpen && (
        <div className="fixed inset-x-0 top-16 z-40 border-b border-line bg-surface p-3 shadow-card md:hidden">
          <div className="mx-auto max-w-xl">
            {renderSearchBox(mobileInputRef, "mobile-global-search")}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              mobileTriggerRef.current?.focus();
            }}
            aria-label="Close global search"
            className={`${iconButtonClass} absolute right-3 top-3`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
