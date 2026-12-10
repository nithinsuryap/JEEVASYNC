
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FileText,
  FileImage,
  File,
  UploadCloud,
  Download,
  Trash2,
  RefreshCw,
  Search,
  FolderOpen,
  X,
} from "lucide-react";
import { documentsApi } from "../api/documents";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString();
}

function getFileIcon(type = "") {
  if (type.includes("pdf")) return FileText;
  if (type.includes("image")) return FileImage;
  return File;
}

function getErrorMessage(error) {
  const data = error.response?.data;

  if (data instanceof Blob) {
    return "The server could not complete this request.";
  }

  return (
    data?.message ||
    data?.detail ||
    error.message ||
    "Something went wrong."
  );
}

export default function DocumentsPage() {
  const inputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadDocuments = useCallback(async () => {
    try {
      const data = await documentsApi.list();

      setDocuments(
        Array.isArray(data) ? data : data?.content || []
      );

      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const fetchDocuments = async () => {
      try {
        const data = await documentsApi.list();

        if (active) {
          setDocuments(
            Array.isArray(data) ? data : data?.content || []
          );
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchDocuments();

    return () => {
      active = false;
    };
  }, []);

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setError("");
    setMessage("");

    const extension = `.${file.name.split(".").pop().toLowerCase()}`;

    if (
      !ALLOWED_EXTENSIONS.includes(extension) ||
      !ALLOWED_TYPES.includes(file.type)
    ) {
      setError("Only PDF, JPG, JPEG and PNG files are allowed.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size must not exceed 10 MB.");
      return;
    }

    if (file.size === 0) {
      setError("Empty files cannot be uploaded.");
      return;
    }

    setUploading(true);

    try {
      await documentsApi.upload(file);
      setMessage("Document uploaded successfully.");
      await loadDocuments();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(document) {
    setBusyId(document.id);
    setError("");

    try {
      const blob = await documentsApi.download(document.id);
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement("a");

      link.href = url;
      link.download = document.originalFilename || "document";

      window.document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(document) {
    const confirmed = window.confirm(
      `Delete "${document.originalFilename}" permanently?`
    );

    if (!confirmed) return;

    setBusyId(document.id);
    setError("");
    setMessage("");

    try {
      await documentsApi.delete(document.id);

      setDocuments((current) =>
        current.filter((item) => item.id !== document.id)
      );

      setMessage("Document deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const filteredDocuments = documents.filter((document) =>
    (document.originalFilename || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            My Documents
          </h1>

          <p className="mt-1 text-sm text-muted">
            Securely store and manage your important documents.
          </p>
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
        >
          <UploadCloud className="h-5 w-5" />
          {uploading ? "Uploading..." : "Upload document"}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="hidden"
        onChange={handleUpload}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-green-300 bg-green-50 p-4 text-sm text-green-700"
        >
          {message}

          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">Total documents</p>
          <p className="mt-2 text-2xl font-bold text-ink">
            {documents.length}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">PDF files</p>
          <p className="mt-2 text-2xl font-bold text-ink">
            {documents.filter((d) => d.contentType?.includes("pdf")).length}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">Image files</p>
          <p className="mt-2 text-2xl font-bold text-ink">
            {documents.filter((d) => d.contentType?.includes("image")).length}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-5">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-ink">
              Your file library
            </h2>

            <p className="mt-1 text-xs text-muted">
              Your files are private to your account.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search documents..."
                className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-brand sm:w-64"
              />
            </div>

            <button
              type="button"
              onClick={loadDocuments}
              disabled={loading}
              aria-label="Refresh documents"
              className="rounded-xl border border-line p-2 text-muted hover:bg-brand-soft hover:text-ink"
            >
              <RefreshCw
                className={`h-5 w-5 ${loading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-16 animate-pulse rounded-xl bg-canvas"
              />
            ))}
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="rounded-2xl bg-brand-soft p-4 text-brand">
              <FolderOpen className="h-9 w-9" />
            </div>

            <h3 className="mt-4 font-semibold text-ink">
              {search
                ? "No matching documents"
                : "Your vault is empty"}
            </h3>

            <p className="mt-1 max-w-sm text-sm text-muted">
              {search
                ? "Try another filename."
                : "Upload your first PDF or image to get started."}
            </p>

            {!search && (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-4 text-sm font-semibold text-brand hover:underline"
              >
                Upload your first document
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {filteredDocuments.map((document) => {
              const Icon = getFileIcon(document.contentType);
              const isBusy = busyId === document.id;

              return (
                <div
                  key={document.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-brand-soft p-3 text-brand">
                      <Icon className="h-6 w-6" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {document.originalFilename}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        {formatSize(document.fileSize)} ·{" "}
                        {formatDate(document.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => handleDownload(document)}
                      disabled={isBusy}
                      title="Download"
                      className="rounded-lg border border-line p-2 text-muted hover:bg-brand-soft hover:text-brand disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(document)}
                      disabled={isBusy}
                      title="Delete"
                      className="rounded-lg border border-line p-2 text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-xs text-muted">
        Supported formats: PDF, JPG, JPEG and PNG. Maximum size: 10 MB per file.
      </p>
    </div>
  );
}
