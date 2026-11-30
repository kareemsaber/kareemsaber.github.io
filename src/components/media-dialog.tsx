"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Maximize2, Play, X } from "lucide-react";

type Media =
  | { kind: "image"; title: string; source: string; detail: string }
  | { kind: "video"; variant: "preview" | "demo" | "attachment"; title: string; source: string; poster?: string; duration?: string; transcript?: string; credit?: string };

export function MediaDialog(media: Media) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(false);

  function open() {
    setActive(true);
    dialog.current?.showModal();
  }

  const titleId = `media-${media.source.split("/").pop()?.replace(".", "-")}`;
  return (
    <>
      {media.kind === "image" ? (
        <button className="frame-button" type="button" onClick={open} aria-label={`Open ${media.title} full screen`}>
          <span className="frame-image">
            <Image src={media.source} alt="" fill sizes="(max-width: 700px) 100vw, 34vw" />
            <Maximize2 size={19} aria-hidden="true" />
          </span>
          <span className="frame-label">{media.title}</span>
        </button>
      ) : media.variant !== "demo" ? (
        media.variant === "attachment" ? (
          <button className="preview-button" type="button" onClick={open}><Play size={15} fill="currentColor" aria-hidden="true" /> {media.title}</button>
        ) : (
        <button className="preview-button" type="button" onClick={open} aria-label={`Preview ${media.duration} · ${media.title}`}>
          <Play size={15} fill="currentColor" aria-hidden="true" /> Preview <span>{media.duration}</span>
        </button>
        )
      ) : (
        <button className="demo-trigger" type="button" onClick={open}>
          {media.poster && <Image src={media.poster} alt="" fill sizes="(max-width: 900px) 100vw, 1020px" />}
          <span className="play-disc"><Play size={20} fill="currentColor" aria-hidden="true" /> Play demonstration</span>
          <span className="demo-duration" aria-hidden="true">{media.duration}</span>
        </button>
      )}
      <dialog ref={dialog} className="media-dialog" aria-labelledby={titleId} onClose={() => setActive(false)} onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
        <div className="dialog-body">
            <div className="dialog-header">
              <h2 id={titleId}>{media.title}</h2>
              <button type="button" aria-label="Close media" onClick={() => dialog.current?.close()} autoFocus><X size={23} aria-hidden="true" /></button>
            </div>
            {active && (media.kind === "video" ? (
              <>
                <video src={media.source} poster={media.poster} controls playsInline preload="metadata" aria-label={media.title} />
                {media.transcript && <p>{media.transcript}</p>}
                {media.credit ? <p>{media.credit}</p> : null}
              </>
            ) : (
              <>
                <Image src={media.source} alt={media.title} width={1600} height={1000} />
                <p>{media.detail}</p>
              </>
            ))}
        </div>
      </dialog>
    </>
  );
}
