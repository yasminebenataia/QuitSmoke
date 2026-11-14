import { useEffect, useState } from "react";
import "./BackgroundSlider.css";

export default function BackgroundSlider({ images, blur = false, interval = 6000 }) {
  const [current, setCurrent] = useState(0);

  // Précharge toutes les images dès le montage du composant
  useEffect(() => {
    images.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [images]);

  // Défilement uniquement s'il y a plusieurs images
  useEffect(() => {
    if (images.length < 2) return;
    const t = setInterval(() => setCurrent((c) => (c + 1) % images.length), interval);
    return () => clearInterval(t);
  }, [images, interval]);

  return (
    <div className={`bg-slider ${blur ? "is-blur" : ""}`}>
      {images.map((src, i) => (
        <div
          key={src}
          className={`bg-slide ${i === current ? "active" : ""}`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
      <div className="bg-overlay" />
    </div>
  );
}