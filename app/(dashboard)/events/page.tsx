"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Calendar,
  Edit2,
  Eye,
  ImagePlus,
  KeyRound,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import {
  createEvent,
  deleteEvent,
  fetchEventImageBlobUrl,
  getBackendBaseUrl,
  getEventDetails,
  getStoredAuthToken,
  listEvents,
  loginBackendAdmin,
  updateEvent,
  type BackendEvent,
  type EventPayload,
  type EventVisitor,
} from "@/lib/api/events";

interface EventFormState {
  eventName: string;
  place: string;
  location: string;
  eventDate: string;
  description: string;
  imageBase64?: string | null;
}

const EMPTY_FORM: EventFormState = {
  eventName: "",
  place: "",
  location: "",
  eventDate: "",
  description: "",
  imageBase64: undefined,
};

function EventImage({
  imageUrl,
  alt,
  className,
}: {
  imageUrl: string;
  alt: string;
  className?: string;
}) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    fetchEventImageBlobUrl(imageUrl)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setSrc(url);
      })
      .catch(() => {
        if (active) setSrc(null);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageUrl]);

  if (!src) return null;
  return <img src={src} alt={alt} className={className} />;
}

export default function EventsPage() {
  const [events, setEvents] = useState<BackendEvent[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tokenInput, setTokenInput] = useState("");
  const [showTokenBar, setShowTokenBar] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<BackendEvent | null>(null);
  const [viewingEvent, setViewingEvent] = useState<BackendEvent | null>(null);
  const [visitors, setVisitors] = useState<EventVisitor[]>([]);
  const [visitorsPage, setVisitorsPage] = useState(1);
  const [visitorsTotalPages, setVisitorsTotalPages] = useState(1);
  const [totalVisitors, setTotalVisitors] = useState(0);
  const [visitorsLoading, setVisitorsLoading] = useState(false);
  const [visitorsError, setVisitorsError] = useState<string | null>(null);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("voter_backend_token") ?? "";
      setTokenInput(saved);
    }
  }, []);

  const fetchEvents = useCallback(async () => {
    const token = getStoredAuthToken();
    if (!token) {
      setShowTokenBar(true);
      setError("Sign in with your backend admin credentials or paste a token to load events.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await listEvents({ search, page, limit: 10 });
      setEvents(res.data);
      setTotal(res.pagination.total);
      setTotalPages(Math.max(1, res.pagination.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (!viewingEvent) return;
    let active = true;
    setVisitorsLoading(true);
    setVisitorsError(null);
    getEventDetails(viewingEvent.id, { page: visitorsPage, limit: 5 })
      .then((res) => {
        if (!active) return;
        setVisitors(res.visitors.data);
        setTotalVisitors(res.totalVisitors);
        setVisitorsTotalPages(Math.max(1, res.visitors.pagination.totalPages));
      })
      .catch((err) => {
        if (!active) return;
        setVisitorsError(
          err instanceof Error ? err.message : "Failed to load visitors"
        );
      })
      .finally(() => {
        if (active) setVisitorsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [viewingEvent, visitorsPage]);

  function handleSaveToken() {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("voter_backend_token", tokenInput.trim());
    }
    setShowTokenBar(false);
    fetchEvents();
  }

  async function handleBackendLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setError(null);
    try {
      const token = await loginBackendAdmin(loginEmail, loginPassword);
      setTokenInput(token);
      setShowTokenBar(false);
      await fetchEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backend login failed");
    } finally {
      setLoggingIn(false);
    }
  }

  function openCreateModal() {
    setEditingEvent(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(ev: BackendEvent) {
    setEditingEvent(ev);
    setForm({
      eventName: ev.eventName ?? "",
      place: ev.place ?? "",
      location: ev.location ?? "",
      eventDate: ev.eventDate ? ev.eventDate.slice(0, 16) : "",
      description: ev.description ?? "",
      imageBase64: undefined,
    });
    setFormError(null);
    setModalOpen(true);
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setFormError("Event image must be 4 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFormError(null);
        setForm((f) => ({ ...f, imageBase64: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const payload: EventPayload = {
      eventName: form.eventName.trim(),
      place: form.place.trim(),
      location: form.location.trim(),
      eventDate: form.eventDate.trim() ? form.eventDate.trim() : null,
      description: form.description.trim() ? form.description.trim() : null,
      ...(form.imageBase64 !== undefined ? { imageBase64: form.imageBase64 } : {}),
    };

    if (!payload.eventName || !payload.place || !payload.location) {
      setFormError("Event name, place, and location are required.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingEvent) {
        await updateEvent(editingEvent.id, payload);
      } else {
        await createEvent(payload);
      }
      setModalOpen(false);
      await fetchEvents();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save event"
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(ev: BackendEvent) {
    if (!window.confirm(`Delete event "${ev.eventName}"?`)) return;
    try {
      await deleteEvent(ev.id);
      await fetchEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete event");
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FDF0E6] text-[#EC6608]">
              <Calendar className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Event Management
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/events/voter-frequency"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3.5 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#FAF7F2]"
            >
              <BarChart3 className="h-4 w-4 text-[#EC6608]" />
              Voter Frequency
            </Link>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EC6608] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#D55804]"
            >
              <Plus className="h-4 w-4" />
              New Event
            </button>
          </div>
        </div>

        {showTokenBar && (
          <div className="mt-4 space-y-2.5 rounded-xl border border-[#F6DFCE] bg-[#FDF4EC] p-3">
            <form
              onSubmit={handleBackendLogin}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Backend admin email"
                className="h-9 flex-1 rounded-lg border border-[#E6DFD6] bg-white px-3 text-xs text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
              />
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Password"
                className="h-9 flex-1 rounded-lg border border-[#E6DFD6] bg-white px-3 text-xs text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loggingIn}
                className="h-9 rounded-lg bg-[#1C1917] px-4 text-xs font-bold text-white hover:bg-[#292524] disabled:opacity-50"
              >
                {loggingIn ? "Signing in..." : "Sign in & Get Token"}
              </button>
            </form>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Or paste Admin JWT Bearer token directly..."
                className="h-9 flex-1 rounded-lg border border-[#E6DFD6] bg-white px-3 text-xs text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveToken}
                className="h-9 rounded-lg bg-[#EC6608] px-4 text-xs font-bold text-white hover:bg-[#D55804]"
              >
                Save Token
              </button>
            </div>
          </div>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="text-xs font-bold text-[#78716C]">
            {total} Total Event{total === 1 ? "" : "s"}
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search events..."
                className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9 text-[12.5px] text-[#292524] focus:border-[#EC6608] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={fetchEvents}
              disabled={loading}
              aria-label="Refresh events"
              className="inline-flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF7F2] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#EFE8DF] text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                <th className="py-3 pr-4">Event Name</th>
                <th className="py-3 pr-4">Place</th>
                <th className="py-3 pr-4">Location</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFE6]">
              {events.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-xs text-[#78716C]"
                  >
                    {loading ? "Loading events..." : "No events found."}
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#FAF7F2]/60">
                    <td className="py-3.5 pr-4 font-semibold text-[#1C1917]">
                      <div className="flex items-center gap-3">
                        {ev.hasImage && ev.imageUrl && (
                          <EventImage
                            imageUrl={ev.imageUrl}
                            alt={ev.eventName}
                            className="h-10 w-10 shrink-0 rounded-lg border border-[#EFE8DF] object-cover"
                          />
                        )}
                        <div>
                          <div>{ev.eventName}</div>
                          {ev.description && (
                            <div className="mt-0.5 line-clamp-1 text-xs font-normal text-[#78716C]">
                              {ev.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-[#44403C]">{ev.place}</td>
                    <td className="py-3.5 pr-4 text-[#44403C]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#EC6608]" />
                        {ev.location}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#57534E]">
                      {ev.eventDate
                        ? new Date(ev.eventDate).toLocaleString()
                        : "—"}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setVisitorsPage(1);
                            setViewingEvent(ev);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD6] px-2.5 py-1.5 text-xs font-semibold text-[#44403C] hover:bg-[#FAF7F2]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(ev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD6] px-2.5 py-1.5 text-xs font-semibold text-[#44403C] hover:bg-[#FAF7F2]"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-[#EFE8DF] pt-4 text-xs text-[#57534E]">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E6DFD6] px-3 py-1.5 font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[#E6DFD6] px-3 py-1.5 font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Card>

      {viewingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#1C1917]">
                Event Details
              </h2>
              <button
                type="button"
                onClick={() => setViewingEvent(null)}
                className="rounded-lg p-1 text-[#78716C] hover:bg-[#FAF7F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {viewingEvent.hasImage && viewingEvent.imageUrl && (
                <EventImage
                  imageUrl={viewingEvent.imageUrl}
                  alt={viewingEvent.eventName}
                  className="max-h-56 w-full rounded-xl border border-[#EFE8DF] object-cover"
                />
              )}

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                  Event Name
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#1C1917]">
                  {viewingEvent.eventName}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                    Place
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#292524]">
                    {viewingEvent.place}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                    Location
                  </div>
                  <div className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#292524]">
                    <MapPin className="h-3.5 w-3.5 text-[#EC6608]" />
                    {viewingEvent.location}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                    Event Date
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#292524]">
                    {viewingEvent.eventDate
                      ? new Date(viewingEvent.eventDate).toLocaleString()
                      : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                    Party Code
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#292524]">
                    {viewingEvent.partyCode ?? "—"}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                  Description
                </div>
                <div className="mt-1 whitespace-pre-wrap rounded-xl border border-[#EFE8DF] bg-[#FAF7F2]/60 p-3 text-xs text-[#44403C]">
                  {viewingEvent.description || "No description provided."}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                    Visitors ({totalVisitors})
                  </div>
                  {visitorsLoading && (
                    <span className="text-[11px] text-[#78716C]">Loading...</span>
                  )}
                </div>

                {visitorsError ? (
                  <div className="mt-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {visitorsError}
                  </div>
                ) : visitors.length === 0 ? (
                  <div className="mt-1.5 rounded-xl border border-[#EFE8DF] bg-[#FAF7F2]/60 px-3 py-4 text-center text-xs text-[#78716C]">
                    {visitorsLoading ? "Loading visitors..." : "No visitors recorded yet."}
                  </div>
                ) : (
                  <div className="mt-1.5 overflow-hidden rounded-xl border border-[#EFE8DF]">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#EFE8DF] bg-[#FAF7F2] text-[10.5px] font-bold uppercase text-[#78716C]">
                          <th className="px-3 py-2">Name</th>
                          <th className="px-3 py-2">EPIC</th>
                          <th className="px-3 py-2">Ward</th>
                          <th className="px-3 py-2">Visited</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F5EFE6]">
                        {visitors.map((v) => (
                          <tr key={v.voterId}>
                            <td className="px-3 py-2 font-semibold text-[#1C1917]">
                              <div>{v.fullName}</div>
                              {v.mobile && (
                                <div className="text-[11px] font-normal text-[#78716C]">
                                  {v.mobile}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2 text-[#44403C]">
                              {v.epicNumber}
                            </td>
                            <td className="px-3 py-2 text-[#44403C]">
                              {v.wardNo ?? "—"}
                            </td>
                            <td className="px-3 py-2 text-[11px] text-[#57534E]">
                              {v.visitedAt
                                ? new Date(v.visitedAt).toLocaleDateString()
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {visitorsTotalPages > 1 && (
                  <div className="mt-2 flex items-center justify-between text-xs text-[#57534E]">
                    <span>
                      Page {visitorsPage} of {visitorsTotalPages}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={visitorsPage <= 1 || visitorsLoading}
                        onClick={() => setVisitorsPage((p) => Math.max(1, p - 1))}
                        className="rounded-lg border border-[#E6DFD6] px-2.5 py-1 font-semibold disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={visitorsPage >= visitorsTotalPages || visitorsLoading}
                        onClick={() =>
                          setVisitorsPage((p) =>
                            Math.min(visitorsTotalPages, p + 1)
                          )
                        }
                        className="rounded-lg border border-[#E6DFD6] px-2.5 py-1 font-semibold disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingEvent;
                    setViewingEvent(null);
                    openEditModal(target);
                  }}
                  className="rounded-xl border border-[#E6DFD6] px-4 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#FAF7F2]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setViewingEvent(null)}
                  className="rounded-xl bg-[#EC6608] px-4 py-2 text-xs font-bold text-white hover:bg-[#D55804]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#1C1917]">
                {editingEvent ? "Edit Event" : "Create New Event"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#78716C] hover:bg-[#FAF7F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#44403C]">
                  Event Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.eventName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, eventName: e.target.value }))
                  }
                  className="h-9.5 w-full rounded-xl border border-[#E6DFD6] px-3 text-xs text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#44403C]">
                  Place *
                </label>
                <input
                  type="text"
                  required
                  value={form.place}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, place: e.target.value }))
                  }
                  className="h-9.5 w-full rounded-xl border border-[#E6DFD6] px-3 text-xs text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#44403C]">
                  Location *
                </label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, location: e.target.value }))
                  }
                  className="h-9.5 w-full rounded-xl border border-[#E6DFD6] px-3 text-xs text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#44403C]">
                  Event Date
                </label>
                <input
                  type="datetime-local"
                  value={form.eventDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, eventDate: e.target.value }))
                  }
                  className="h-9.5 w-full rounded-xl border border-[#E6DFD6] px-3 text-xs text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#44403C]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#E6DFD6] p-3 text-xs text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#44403C]">
                  Event Image (max 4 MB: JPEG, PNG, WebP, GIF)
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#FAF7F2]">
                    <ImagePlus className="h-4 w-4 text-[#EC6608]" />
                    Choose Image
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                  {(form.imageBase64 || (editingEvent?.hasImage && form.imageBase64 !== null)) && (
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, imageBase64: null }))}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove Image
                    </button>
                  )}
                </div>
                {form.imageBase64 ? (
                  <img
                    src={form.imageBase64}
                    alt="Event preview"
                    className="mt-2 h-24 w-auto rounded-xl border border-[#EFE8DF] object-cover"
                  />
                ) : (
                  editingEvent?.hasImage &&
                  editingEvent.imageUrl &&
                  form.imageBase64 !== null && (
                    <EventImage
                      imageUrl={editingEvent.imageUrl}
                      alt={editingEvent.eventName}
                      className="mt-2 h-24 w-auto rounded-xl border border-[#EFE8DF] object-cover"
                    />
                  )
                )}
              </div>

              {formError && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#E6DFD6] px-4 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#FAF7F2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#EC6608] px-4 py-2 text-xs font-bold text-white hover:bg-[#D55804] disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingEvent
                      ? "Save Changes"
                      : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
