import type { MiEvent } from "@mievents/shared";
import type { ReactNode } from "react";
import { categoryLabel, formatDateRange, formatPrice, formatTime } from "../format.js";
import { PixelHeart } from "./PixelIcons.js";

export function EventCard({
  event,
  selected,
  onSelect,
  onToggleSaved,
  actions,
}: {
  event: MiEvent;
  selected: boolean;
  onSelect: (e: MiEvent) => void;
  onToggleSaved: (e: MiEvent) => void;
  actions?: ReactNode;
}) {
  return (
    <article className={`card ${selected ? "card-selected" : ""} ${event.saved ? "card-saved" : ""}`}>
      <button className="card-main" onClick={() => onSelect(event)} type="button">
        <div className="card-top">
          <span className={`badge badge-${event.category}`}>{categoryLabel(event.category)}</span>
          {formatPrice(event) && (
            <span className={`badge badge-price badge-${event.priceBand ?? "sconosciuto"}`}>{formatPrice(event)}</span>
          )}
          <span className="card-date">
            {formatDateRange(event)}
            {formatTime(event) ? ` · ${formatTime(event)}` : ""}
          </span>
        </div>
        <h3 className="card-title">{event.title}</h3>
        <p className="card-place">
          {event.venue ? `${event.venue} — ` : ""}
          {event.city}
          {event.lat == null ? " (posizione non disponibile)" : ""}
        </p>
        {event.description && <p className="card-desc">{event.description}</p>}
      </button>
      <div className="card-actions">
        <button
          type="button"
          className={`btn-save ${event.saved ? "btn-saved" : ""}`}
          aria-pressed={event.saved} aria-label={event.saved ? "Rimuovi dai salvati" : "Salva evento"} title={event.saved ? "Salvato — tocca per rimuovere" : "Salva"}
          onClick={() => onToggleSaved(event)}
        >
          {event.saved ? (
            <img src="/logo-512.png" alt="" className="save-heart" />
          ) : (
            <PixelHeart />
          )}
        </button>
        {event.programUrl && (
          <a className="btn-link" href={event.programUrl} target="_blank" rel="noreferrer">
            PROGRAMMA ↗
          </a>
        )}
        {event.website && (
          <a className="btn-link" href={event.website} target="_blank" rel="noreferrer">
            SITO ↗
          </a>
        )}
      </div>
      {actions}
    </article>
  );
}
