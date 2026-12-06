"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus = "idle" | "requesting" | "ready" | "denied" | "no-camera" | "insecure" | "busy" | "error";

export interface CameraState {
  status: CameraStatus;
  devices: MediaDeviceInfo[];
  deviceId: string | null;
  /** true for front/selfie cameras — preview and capture are mirrored */
  mirrored: boolean;
  /** the live stream (for sending to the partner in a live shoot) */
  stream: MediaStream | null;
}

/**
 * Webcam access with friendly failure states and camera switching.
 * Attach `videoRef` to a <video playsInline muted autoPlay>.
 */
export function useCamera(autoStart = true) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CameraState>({
    status: "idle",
    devices: [],
    deviceId: null,
    mirrored: true,
    stream: null,
  });

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(
    async (deviceId?: string) => {
      if (typeof window === "undefined") return;
      if (!window.isSecureContext) return setState((s) => ({ ...s, status: "insecure" }));
      if (!navigator.mediaDevices?.getUserMedia) return setState((s) => ({ ...s, status: "no-camera" }));

      setState((s) => ({ ...s, status: "requesting" }));
      stop();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: deviceId
            ? { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1440 } }
            : { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1440 } },
        });
        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        const settings = track?.getSettings() ?? {};
        const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setState({
          status: "ready",
          devices,
          deviceId: settings.deviceId ?? deviceId ?? null,
          mirrored: settings.facingMode !== "environment",
          stream,
        });
      } catch (e) {
        const name = (e as DOMException)?.name;
        const status: CameraStatus =
          name === "NotAllowedError" || name === "SecurityError"
            ? "denied"
            : name === "NotFoundError" || name === "OverconstrainedError"
              ? "no-camera"
              : name === "NotReadableError" || name === "AbortError"
                ? "busy"
                : "error";
        setState((s) => ({ ...s, status }));
      }
    },
    [stop],
  );

  const switchCamera = useCallback(() => {
    const { devices, deviceId } = state;
    if (devices.length < 2) return;
    const i = devices.findIndex((d) => d.deviceId === deviceId);
    void start(devices[(i + 1) % devices.length].deviceId);
  }, [state, start]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (autoStart) void start();
    return stop;
  }, [autoStart, start, stop]);

  // re-attach stream if the <video> element remounts (e.g. after a review screen)
  const setVideoRef = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    if (el && streamRef.current && el.srcObject !== streamRef.current) {
      el.srcObject = streamRef.current;
      void el.play().catch(() => {});
    }
  }, []);

  return { ...state, videoRef, setVideoRef, start, stop, switchCamera };
}
