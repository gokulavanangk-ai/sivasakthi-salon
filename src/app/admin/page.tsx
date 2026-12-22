"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { siteConfig } from "@/data/site";
import { defaultContent, type SiteContent } from "@/data/content";
import { apiRequest } from "@/lib/upload-client";
import { Container } from "@/components/Container";
import { HeroBannerManager } from "@/components/admin/HeroBannerManager";
import {
  adminButton,
  adminField,
  ImageUpload,
  MediaPreview,
} from "@/components/admin/ImageUpload";

type Tab = "hero" | "gallery" | "services" | "faq";
export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState<Tab>("hero");
  const [published, setPublished] = useState<SiteContent>(defaultContent);
  const [draft, setDraft] = useState<SiteContent>(defaultContent);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(
    null,
  );
  const [authError, setAuthError] = useState("");
  const onMessage = useCallback(
    (text: string, error = false) => setNotice({ text, error }),
    [],
  );
  const onBusy = useCallback(
    (active: boolean) =>
      setUploads((count) => Math.max(0, count + (active ? 1 : -1))),
    [],
  );
  const disabled = busy || uploads > 0;
  const dirty = JSON.stringify(draft) !== JSON.stringify(published);
  const load = useCallback(async () => {
    setBusy(true);
    setReady(false);
    try {
      const value = await apiRequest<SiteContent>("/api/admin/content");
      setDraft(value);
      setPublished(value);
      setReady(true);
    } catch (error) {
      onMessage((error as Error).message, true);
    } finally {
      setBusy(false);
    }
  }, [onMessage]);
  useEffect(() => {
    apiRequest<{ authenticated: boolean }>("/api/admin/session")
      .then((value) => {
        setAuthenticated(value.authenticated);
        if (value.authenticated) void load();
      })
      .catch((error) => setAuthError(error.message));
  }, [load]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  async function login(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setAuthError("");
    try {
      await apiRequest("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      setPassword("");
      setAuthenticated(true);
      await load();
    } catch (error) {
      setAuthError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    try {
      const result = await apiRequest<{
        content: SiteContent;
        warning: string | null;
      }>("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      setPublished(result.content);
      setDraft(result.content);
      onMessage(
        result.warning ||
          "Content saved and published. Refresh the public site to see your changes.",
        Boolean(result.warning),
      );
    } catch (error) {
      onMessage((error as Error).message, true);
    } finally {
      setBusy(false);
    }
  }
  function move(index: number, direction: number) {
    setDraft((previous) => {
      const gallery = [...previous.gallery];
      const target = index + direction;
      if (target < 0 || target >= gallery.length) return previous;
      [gallery[index], gallery[target]] = [gallery[target], gallery[index]];
      return { ...previous, gallery };
    });
  }
  async function discard() {
    if (
      !window.confirm(
        "Discard all unpublished changes? Published images remain unchanged.",
      )
    )
      return;
    setBusy(true);
    const refs = (content: SiteContent) => [
      content.hero.desktopImageUrl,
      content.hero.mobileImageUrl,
      ...content.gallery.map((photo) => photo.src),
      ...content.services.map((service) => service.image),
    ];
    const saved = new Set(refs(published));
    const abandoned = [
      ...new Set(
        refs(draft).filter(
          (url) => url.startsWith("https:") && !saved.has(url),
        ),
      ),
    ];
    setDraft(published);
    const results = await Promise.allSettled(
      abandoned.map((url) =>
        apiRequest("/api/admin/media", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        }),
      ),
    );
    onMessage(
      results.some((result) => result.status === "rejected")
        ? "Draft discarded. Some unused uploads need storage cleanup."
        : "Draft discarded.",
    );
    setBusy(false);
  }
  if (!authenticated)
    return (
      <main
        id="main-content"
        className="min-h-screen bg-ink text-background flex items-center justify-center px-5 py-16"
      >
        <div className="w-full max-w-[440px] border border-background/15 rounded-xl p-8 md:p-10">
          <p className="text-xs uppercase tracking-[0.22em] text-accent mb-4">
            Content Manager
          </p>
          <h1 className="font-display text-4xl">
            {siteConfig.shortBrand} Admin
          </h1>
          <p className="text-sm leading-7 text-background/65 mt-4 mb-8">
            Sign in to upload salon images and publish content securely.
          </p>
          <form className="space-y-6" onSubmit={login}>
            <label className="block text-sm">
              Admin email
              <input
                type="email"
                required
                autoComplete="username"
                className={adminField}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="block text-sm">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                className={adminField}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {authError ? (
              <p role="alert" className="text-sm text-[#E7A08A]">
                {authError}
              </p>
            ) : null}
            <button
              disabled={busy}
              className={`${adminButton} bg-accent text-ink w-full`}
              type="submit"
            >
              {busy ? "Signing in..." : "Continue to Dashboard"}
            </button>
          </form>
          <Link className="block mt-8 text-sm text-accent" href="/">
            Back to Website
          </Link>
        </div>
      </main>
    );
  return (
    <main
      id="main-content"
      className="min-h-screen bg-ink text-background py-10 md:py-14"
    >
      <Container>
        <header className="flex flex-wrap justify-between gap-6 border-b border-background/15 pb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-accent mb-3">
              Content-only admin
            </p>
            <h1 className="font-display text-4xl">
              {siteConfig.shortBrand} Content
            </h1>
            <p className="text-sm text-background/60 mt-4 max-w-xl">
              Edit images, services and FAQs. Homepage copy, contact details,
              navigation and SEO remain developer-controlled.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" target="_blank" className={adminButton}>
              View Website
            </Link>
            <button
              type="button"
              className={adminButton}
              disabled={disabled}
              onClick={async () => {
                if (
                  !window.confirm(
                    "Delete unused uploads older than 24 hours and retry pending file deletions? Published images are protected.",
                  )
                )
                  return;
                setBusy(true);
                try {
                  const result = await apiRequest<{ remaining: number }>(
                    "/api/admin/media/cleanup",
                    { method: "POST" },
                  );
                  onMessage(
                    result.remaining
                      ? "Some files still need cleanup. Retry later."
                      : "Storage cleanup complete.",
                  );
                } catch (error) {
                  onMessage((error as Error).message, true);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Clean unused uploads
            </button>
            <button
              type="button"
              className={adminButton}
              disabled={disabled}
              onClick={async () => {
                if (dirty && !window.confirm("Leave with unpublished changes?"))
                  return;
                try {
                  await apiRequest("/api/admin/session", { method: "DELETE" });
                  setAuthenticated(false);
                  setReady(false);
                  setDraft(published);
                } catch (error) {
                  onMessage((error as Error).message, true);
                }
              }}
            >
              Sign out
            </button>
          </div>
        </header>
        {notice ? (
          <div
            role={notice.error ? "alert" : "status"}
            className={`fixed top-5 right-5 left-5 sm:left-auto sm:w-[420px] z-[90] bg-ink shadow-xl rounded-lg border p-4 text-sm ${notice.error ? "border-[#E7A08A]/50 text-[#E7A08A]" : "border-accent/40 text-accent"}`}
          >
            <button
              type="button"
              className="float-right ml-3 text-xs underline"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notification"
            >
              Dismiss
            </button>
            <p>{notice.text}</p>
            {notice.error ? (
              <span>
                <button
                  type="button"
                  className="underline mt-2 mr-3"
                  disabled={disabled || !ready || !dirty}
                  onClick={() => void save()}
                >
                  Retry save
                </button>
                <button
                  type="button"
                  className="underline mt-2"
                  disabled={disabled}
                  onClick={async () => {
                    try {
                      const result = await apiRequest<{ remaining: number }>(
                        "/api/admin/media/cleanup",
                        { method: "POST" },
                      );
                      onMessage(
                        result.remaining
                          ? "Some files still need cleanup. Retry later."
                          : "Storage cleanup complete.",
                      );
                    } catch (error) {
                      onMessage((error as Error).message, true);
                    }
                  }}
                >
                  Retry storage cleanup
                </button>
              </span>
            ) : null}
          </div>
        ) : null}
        {!ready ? (
          <div className="py-12 space-y-4">
            <p className="text-sm text-background/65">
              {busy
                ? "Loading published content..."
                : "Content could not be loaded. Check cloud and database configuration."}
            </p>
            <button
              type="button"
              className={adminButton}
              disabled={busy}
              onClick={() => void load()}
            >
              Retry loading
            </button>
          </div>
        ) : (
          <>
            <nav
              aria-label="Content sections"
              className="flex flex-wrap gap-2 py-6 border-b border-background/10"
            >
              {(
                [
                  { id: "hero", title: "Hero Banner" },
                  { id: "gallery", title: "Gallery" },
                  { id: "services", title: "Services" },
                  { id: "faq", title: "FAQ" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={tab === item.id ? "page" : undefined}
                  disabled={disabled}
                  className={`${adminButton} ${tab === item.id ? "bg-accent text-ink" : ""}`}
                  onClick={() => setTab(item.id)}
                >
                  {item.title}
                </button>
              ))}
            </nav>
            <fieldset disabled={disabled} className="py-8 space-y-8 min-w-0">
              {tab === "hero" ? (
                <HeroBannerManager
                  value={draft.hero}
                  published={published.hero}
                  disabled={disabled}
                  onBusy={onBusy}
                  onMessage={onMessage}
                  onChange={(hero) =>
                    setDraft((previous) => ({ ...previous, hero }))
                  }
                />
              ) : null}
              {tab === "gallery" ? (
                <section
                  aria-label="Gallery image management"
                  className="space-y-8"
                >
                  <h2 className="font-display text-4xl">Gallery</h2>
                  <div className="rounded-xl border border-background/15 p-6">
                    <ImageUpload
                      kind="gallery"
                      label="Upload gallery images"
                      multiple
                      onBusy={onBusy}
                      onMessage={onMessage}
                      disabled={disabled || draft.gallery.length >= 100}
                      onUploaded={(url) =>
                        setDraft((previous) => ({
                          ...previous,
                          gallery: [
                            ...previous.gallery,
                            {
                              id: crypto.randomUUID(),
                              src: url,
                              alt: "",
                              caption: "",
                              visible: true,
                            },
                          ],
                        }))
                      }
                    />
                  </div>
                  {draft.gallery.map((photo, index) => {
                    const current = published.gallery.find(
                      (item) => item.id === photo.id,
                    );
                    return (
                      <article
                        key={photo.id}
                        className="rounded-xl border border-background/15 p-5 grid gap-6 md:grid-cols-2"
                      >
                        <div className="space-y-4">
                          <MediaPreview
                            src={photo.src}
                            alt={photo.alt}
                            label="Draft image"
                          />
                          {current ? (
                            <MediaPreview
                              src={current.src}
                              alt={current.alt}
                              label="Current published image"
                            />
                          ) : (
                            <p className="text-xs text-accent">
                              New image - not published yet
                            </p>
                          )}
                          <ImageUpload
                            kind="gallery"
                            label="Replace gallery image"
                            onBusy={onBusy}
                            onMessage={onMessage}
                            disabled={disabled}
                            onUploaded={(url) =>
                              setDraft((previous) => ({
                                ...previous,
                                gallery: previous.gallery.map((item) =>
                                  item.id === photo.id
                                    ? { ...item, src: url }
                                    : item,
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="space-y-5">
                          <label className="block text-sm">
                            Caption
                            <input
                              className={adminField}
                              value={photo.caption}
                              maxLength={1000}
                              onChange={(event) =>
                                setDraft((previous) => ({
                                  ...previous,
                                  gallery: previous.gallery.map((item) =>
                                    item.id === photo.id
                                      ? { ...item, caption: event.target.value }
                                      : item,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <label className="block text-sm">
                            Alt text (required)
                            <input
                              className={adminField}
                              value={photo.alt}
                              maxLength={1000}
                              onChange={(event) =>
                                setDraft((previous) => ({
                                  ...previous,
                                  gallery: previous.gallery.map((item) =>
                                    item.id === photo.id
                                      ? { ...item, alt: event.target.value }
                                      : item,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <label className="flex items-center gap-3 text-sm">
                            <input
                              type="checkbox"
                              checked={photo.visible}
                              onChange={(event) =>
                                setDraft((previous) => ({
                                  ...previous,
                                  gallery: previous.gallery.map((item) =>
                                    item.id === photo.id
                                      ? {
                                          ...item,
                                          visible: event.target.checked,
                                        }
                                      : item,
                                  ),
                                }))
                              }
                            />
                            Visible on website
                          </label>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className={adminButton}
                              disabled={index === 0}
                              onClick={() => move(index, -1)}
                            >
                              Move up
                            </button>
                            <button
                              type="button"
                              className={adminButton}
                              disabled={index === draft.gallery.length - 1}
                              onClick={() => move(index, 1)}
                            >
                              Move down
                            </button>
                            <button
                              type="button"
                              className={`${adminButton} text-[#E7A08A]`}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "Delete this gallery image? Save to publish removal and delete the unused cloud file.",
                                  )
                                )
                                  setDraft((previous) => ({
                                    ...previous,
                                    gallery: previous.gallery.filter(
                                      (item) => item.id !== photo.id,
                                    ),
                                  }));
                              }}
                            >
                              Delete image
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </section>
              ) : null}
              {tab === "services" ? (
                <section
                  aria-label="Service card management"
                  className="space-y-8"
                >
                  <h2 className="font-display text-4xl">Services</h2>
                  {draft.services.map((service) => (
                    <article
                      key={service.id}
                      className="rounded-xl border border-background/15 p-6 grid gap-6 md:grid-cols-2"
                    >
                      <div className="space-y-4">
                        <MediaPreview
                          src={service.image}
                          alt={service.alt}
                          label="Draft card image"
                        />
                        <MediaPreview
                          src={
                            published.services.find(
                              (item) => item.id === service.id,
                            )?.image || ""
                          }
                          alt={service.alt}
                          label="Current published image"
                        />
                        <ImageUpload
                          kind="service"
                          label="Upload / replace card image"
                          onBusy={onBusy}
                          onMessage={onMessage}
                          disabled={disabled}
                          onUploaded={(url) =>
                            setDraft((previous) => ({
                              ...previous,
                              services: previous.services.map((item) =>
                                item.id === service.id
                                  ? { ...item, image: url }
                                  : item,
                              ),
                            }))
                          }
                        />
                        <button
                          type="button"
                          className={adminButton}
                          onClick={() => {
                            if (
                              window.confirm(
                                "Remove this service image? Save to publish removal.",
                              )
                            )
                              setDraft((previous) => ({
                                ...previous,
                                services: previous.services.map((item) =>
                                  item.id === service.id
                                    ? { ...item, image: "" }
                                    : item,
                                ),
                              }));
                          }}
                        >
                          Remove image
                        </button>
                      </div>
                      <div className="space-y-5">
                        {(
                          ["title", "description", "price", "alt"] as const
                        ).map((key) => (
                          <label key={key} className="block text-sm">
                            {key === "alt"
                              ? "Image alt text"
                              : key === "price"
                                ? "Owner-confirmed price (blank hides it)"
                                : key === "title"
                                  ? "Title"
                                  : "Description"}
                            <input
                              className={adminField}
                              value={service[key]}
                              maxLength={key === "price" ? 80 : 1000}
                              onChange={(event) =>
                                setDraft((previous) => ({
                                  ...previous,
                                  services: previous.services.map((item) =>
                                    item.id === service.id
                                      ? { ...item, [key]: event.target.value }
                                      : item,
                                  ),
                                }))
                              }
                            />
                          </label>
                        ))}
                        <label className="flex items-center gap-3 text-sm">
                          <input
                            type="checkbox"
                            checked={service.visible}
                            onChange={(event) =>
                              setDraft((previous) => ({
                                ...previous,
                                services: previous.services.map((item) =>
                                  item.id === service.id
                                    ? { ...item, visible: event.target.checked }
                                    : item,
                                ),
                              }))
                            }
                          />
                          Visible on website
                        </label>
                      </div>
                    </article>
                  ))}
                </section>
              ) : null}
              {tab === "faq" ? (
                <section
                  aria-label="Frequently asked question management"
                  className="space-y-6"
                >
                  <h2 className="font-display text-4xl">FAQ</h2>
                  {draft.faqs.map((faq) => (
                    <article
                      key={faq.id}
                      className="rounded-xl border border-background/15 p-6 space-y-4"
                    >
                      {(["question", "answer"] as const).map((key) => (
                        <label key={key} className="block text-sm">
                          {key === "question" ? "Question" : "Answer"}
                          <textarea
                            rows={key === "answer" ? 3 : 2}
                            className={adminField}
                            maxLength={1000}
                            value={faq[key]}
                            onChange={(event) =>
                              setDraft((previous) => ({
                                ...previous,
                                faqs: previous.faqs.map((item) =>
                                  item.id === faq.id
                                    ? { ...item, [key]: event.target.value }
                                    : item,
                                ),
                              }))
                            }
                          />
                        </label>
                      ))}
                      <button
                        type="button"
                        className={adminButton}
                        onClick={() => {
                          if (
                            window.confirm("Remove this FAQ after publishing?")
                          )
                            setDraft((previous) => ({
                              ...previous,
                              faqs: previous.faqs.filter(
                                (item) => item.id !== faq.id,
                              ),
                            }));
                        }}
                      >
                        Remove FAQ
                      </button>
                    </article>
                  ))}
                  <button
                    type="button"
                    disabled={draft.faqs.length >= 50}
                    className={adminButton}
                    onClick={() =>
                      setDraft((previous) => ({
                        ...previous,
                        faqs: [
                          ...previous.faqs,
                          { id: crypto.randomUUID(), question: "", answer: "" },
                        ],
                      }))
                    }
                  >
                    Add FAQ
                  </button>
                </section>
              ) : null}
            </fieldset>
            <div className="sticky bottom-3 z-10 rounded-xl border border-background/20 bg-ink/95 backdrop-blur-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-background/65">
                {uploads
                  ? "Upload in progress. Please wait before publishing."
                  : dirty
                    ? "Unpublished changes"
                    : "Published content is up to date"}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={disabled || !dirty}
                  className={`${adminButton} bg-accent text-ink`}
                  onClick={() => void save()}
                >
                  Save &amp; Publish
                </button>
                <button
                  type="button"
                  disabled={disabled || !dirty}
                  className={adminButton}
                  onClick={() => void discard()}
                >
                  Discard changes
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  className={adminButton}
                  onClick={() => {
                    if (
                      !dirty ||
                      window.confirm(
                        "Reload published content and discard your edits?",
                      )
                    )
                      void load();
                  }}
                >
                  Reload published
                </button>
              </div>
            </div>
          </>
        )}
      </Container>
    </main>
  );
}
