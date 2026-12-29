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

export function PhotoPicker({ photo, setPhoto, run }) {
  const input = useRef(null);
  return (
    <div className="photoBox">
      <input
        ref={input}
        type="file"
        hidden
        style={{ display: "none" }}
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = "";
          if (file) run(async () => setPhoto(await prepare(file)));
        }}
      />
      {photo && (
        <img
          className="foodPhoto"
          src={photo}
          alt="Selected donation preview"
        />
      )}
      <button
        className="light"
        type="button"
        onClick={() => input.current.click()}
      >
        <svg
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M3 6h4l2-3h6l2 3h4v14H3Z" />
          <circle cx="12" cy="13" r="4" />
        </svg>
        {photo ? "Replace photo" : "Add food photo (optional)"}
      </button>
      {photo ? (
        <button type="button" className="light" onClick={() => setPhoto("")}>
          Remove
        </button>
      ) : (
        <p>JPG, PNG or WebP · Up to 5 MB</p>
      )}
    </div>
  );
}

export function FoodPhoto({ item }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!item.hasPhoto) return;
    const controller = new AbortController();
    let src;
    fetch("/api/donations/" + item._id + "/photo", {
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
  }, [item._id, item.hasPhoto]);
  const photo = window.rescueDemo ? item.photo : url;
  return photo ? (
    <img className="foodPhoto" alt={item.title} src={photo} />
  ) : null;
}
