/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-expressions */
import {
  useState,
  useRef,
  useEffect,
  type ChangeEvent,
  type TouchEvent,
  type MouseEvent,
  type WheelEvent,
} from "react";
import Webcam from "react-webcam";
import "./App.css";

interface Position {
  x: number;
  y: number;
}

export default function App() {
  const [image, setImage] = useState<string | ArrayBuffer | null>(null);
  const [opacity, setOpacity] = useState<number>(0.5);
  const [scale, setScale] = useState<number>(1);
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<Position>({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const lastTouchDistance = useRef<number>(0);

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const toggleFullscreen = (): void => {
    const container = containerRef.current;
    if (!document.fullscreenElement) {
      if (container) {
        (container.requestFullscreen as any)?.() ||
          (container as any).webkitRequestFullscreen?.() ||
          (container as any).msRequestFullscreen?.();
        setIsFullscreen(true);
      }
    } else {
      (document.exitFullscreen as any)?.() ||
        (document as any).webkitExitFullscreen?.() ||
        (document as any).msExitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLImageElement>): void => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - position.x,
        y: e.touches[0].clientY - position.y,
      });
    } else if (e.touches.length === 2) {
      const distance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      lastTouchDistance.current = distance;
    }
  };

  const handleTouchMove = (e: TouchEvent<HTMLImageElement>): void => {
    if (e.touches.length === 1 && isDragging) {
      e.preventDefault();
      setPosition({
        x: e.touches[0].clientX - dragStart.x,
        y: e.touches[0].clientY - dragStart.y,
      });
    } else if (e.touches.length === 2) {
      e.preventDefault();
      const distance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );

      if (lastTouchDistance.current > 0) {
        const delta = distance / lastTouchDistance.current;
        setScale((prev) => Math.max(0.5, Math.min(5, prev * delta)));
      }

      lastTouchDistance.current = distance;
    }
  };

  const handleTouchEnd = (): void => {
    setIsDragging(false);
    lastTouchDistance.current = 0;
  };

  const handleMouseDown = (e: MouseEvent<HTMLImageElement>): void => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  const handleMouseMove = (e: MouseEvent<HTMLImageElement>): void => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }
  };

  const handleMouseUp = (): void => {
    setIsDragging(false);
  };

  const handleWheel = (e: WheelEvent<HTMLImageElement>): void => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setScale((prev) => Math.max(0.5, Math.min(5, prev * delta)));
  };

  const resetTransform = (): void => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
    setRotation(0);
  };

  useEffect(() => {
    const handleFullscreenChange = (): void => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  const videoConstraints = {
    facingMode: { exact: "environment" },
  };

  return (
    <div
      ref={containerRef}
      className={`flex flex-col ${
        isFullscreen ? "h-screen" : "min-h-screen"
      } bg-gray-100 ${isFullscreen ? "p-0" : "p-4"}`}
    >
      {!isFullscreen && (
        <>
          <h1 className="text-2xl font-bold mb-4 text-center">TRACER</h1>

          <div className="mb-4 text-center">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0
                            file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700
                            hover:file:bg-blue-100"
            />
          </div>
        </>
      )}

      <div
        className={`relative ${
          isFullscreen
            ? "w-full h-full"
            : "w-full max-w-4xl mx-auto aspect-video rounded-lg overflow-hidden shadow-lg"
        } flex-1`}
      >
        <Webcam
          className="w-full h-full object-cover"
          videoConstraints={videoConstraints}
          screenshotFormat="image/jpeg"
        />

        {image && (
          <img
            ref={imageRef}
            src={image as string}
            alt="Overlay"
            className="absolute top-1/2 left-1/2 max-w-full max-h-full cursor-move select-none"
            style={{
              opacity,
              transform: `translate(-50%, -50%) translate(${position.x}px, ${position.y}px) scale(${scale}) rotate(${rotation}deg)`,
              touchAction: "none",
            }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            draggable={false}
          />
        )}

        <button
          onClick={toggleFullscreen}
          className="absolute top-4 right-4 bg-white/80 hover:bg-white p-2 rounded-lg shadow-lg z-10"
          data-testid="fullscreen-toggle-btn"
        >
          {isFullscreen ? (
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          ) : (
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
              />
            </svg>
          )}
        </button>
      </div>

      {image && (
        <div
          className={`${
            isFullscreen
              ? "absolute bottom-0 left-0 right-0 bg-black/70 text-white"
              : "bg-white"
          } p-4 space-y-3`}
        >
          <div className="flex flex-col items-center">
            <label
              className={`${
                isFullscreen ? "text-white" : "text-gray-700"
              } font-medium mb-1 text-sm`}
            >
              Opacity: {Math.round(opacity * 100)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={opacity}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setOpacity(parseFloat(e.target.value))
              }
              className="w-full max-w-xs accent-blue-600"
            />
          </div>

          {/* Rotation Slider */}
          <div className="flex flex-col items-center">
            <label
              className={`${
                isFullscreen ? "text-white" : "text-gray-700"
              } font-medium mb-1 text-sm`}
            >
              Rotasi: {rotation}°
            </label>
            <input
              type="range"
              min="0"
              max="360"
              step="1"
              value={rotation}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setRotation(parseInt(e.target.value))
              }
              className="w-full max-w-xs accent-blue-600"
            />
          </div>

          {/* Scale Info & Reset */}
          <div className="flex items-center justify-center gap-4">
            <span
              className={`${
                isFullscreen ? "text-white" : "text-gray-700"
              } text-sm`}
            >
              Zoom: {(scale * 100).toFixed(0)}%
            </span>
            <button
              onClick={resetTransform}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              data-testid="reset-btn"
            >
              Reset Posisi
            </button>
          </div>
        </div>
      )}

      {/* Instructions - hidden in fullscreen */}
      {!isFullscreen && (
        <p className="text-gray-500 text-sm mt-4 text-center max-w-2xl mx-auto">
          Upload dan atur gambarnya
        </p>
      )}
    </div>
  );
}
