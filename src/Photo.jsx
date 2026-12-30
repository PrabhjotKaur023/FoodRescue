import React, { useEffect, useState, useRef } from "react";

async function prepare(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw Error("Choose a JPG, PNG or WebP up to 5 MB.");
  const image = await createImageBitmap(file).catch(() => {
    throw Error("Cannot read that image. Try another photo.");
  });
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 960 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}

export function PhotoPicker({ photos, setPhotos, run, item }) {
  const input = useRef(null);
  return (
    <div className="photoBox">
      <input ref={input} type="file" multiple hidden style={{display:"none"}}
        accept="image/jpeg,image/png,image/webp"
        onChange={e => {
          const files = Array.from(e.target.files);
          e.target.value = "";
          run(async () => {
            if (photos.length + files.length > 4) throw Error("Choose up to four photos in total.");
            const next = [...photos];
            for (const file of files) next.push(await prepare(file));
            setPhotos(next);
          });
        }} />
      <div className="photoGrid">
        {photos.map((photo, i) => (
          <div key={i}>
            {typeof photo === "number"
              ? <ImageAt item={item} index={photo} />
              : <img className="foodPhoto" src={photo} alt={"Food preview " + (i+1)} />}
            <button type="button" className="light" aria-label={"Remove photo " + (i+1)}
              onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
      </div>
      {photos.length < 4 && <button type="button" className="light"
        onClick={() => input.current.click()}>+ Add photos ({photos.length}/4)</button>}
      <p>Up to 4 photos · JPG, PNG or WebP · 5 MB each</p>
    </div>
  );
}

export function FoodPhoto({ item }) {
  const [position, select] = useState(0);
  if (!item.hasPhoto) return null;
  const count = item.photoCount || 1;
  const index = position % count;
  return (
    <div>
      <ImageAt key={index} item={item} index={index} />
      {count > 1 && <div className="row">
        <button type="button" className="light" aria-label="Previous photo"
          onClick={() => select((index + count - 1) % count)}>←</button>
        <span aria-live="polite">{index + 1} / {count}</span>
        <button type="button" className="light" aria-label="Next photo"
          onClick={() => select((index + 1) % count)}>→</button>
      </div>}
    </div>
  );
}

function ImageAt({ item, index }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!item.hasPhoto) return;
    const controller = new AbortController();
    let src;
    fetch("/api/donations/" + item._id + "/photo?index=" + index, {
      signal: controller.signal,
      headers: { "X-Session": sessionStorage.session || "" },
    })
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (!blob || controller.signal.aborted) return;
        src = URL.createObjectURL(blob);
        setUrl(src);
      })
      .catch(() => {});
    return () => {
      controller.abort();
      if (src) URL.revokeObjectURL(src);
    };
  }, [item._id, item.hasPhoto, item.photoVersion, index]);
  const photo = window.rescueDemo ? item.photo : url;
  return photo ? (
    <img className="foodPhoto" alt={item.title} src={photo} />
  ) : null;
}
