import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../store/usePlayerStore';

export function AudioEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const currentStation = usePlayerStore((s) => s.currentStation);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);

  const setBuffering = usePlayerStore((s) => s.setBuffering);
  const setPlayingState = usePlayerStore((s) => s.setPlayingState);
  const handleStreamError = usePlayerStore((s) => s.handleStreamError);

  const clearBufferingTimer = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    clearBufferingTimer();

    if (!currentStation) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      return;
    }

    audio.src = currentStation.streamUrl;
    audio.load();

    if (isPlaying) {
      setBuffering(true);
      timeoutRef.current = window.setTimeout(() => {
        if (usePlayerStore.getState().isBuffering && usePlayerStore.getState().isPlaying) {
          handleStreamError('Station stream timed out. Select another station.');
        }
      }, 10500);

      audio.play().catch((err) => {
        if (err && err.name === 'AbortError') return;
        if (err && err.name === 'NotAllowedError') {
          setPlayingState(false);
          setBuffering(false);
          clearBufferingTimer();
          return;
        }
        handleStreamError();
      });
    }

    return () => {
      clearBufferingTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStation?.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentStation) return;

    if (isPlaying) {
      if (audio.paused) {
        setBuffering(true);
        audio.play().catch((err) => {
          if (err && err.name === 'AbortError') return;
          if (err && err.name === 'NotAllowedError') {
            setPlayingState(false);
            setBuffering(false);
            return;
          }
          handleStreamError();
        });
      }
    } else {
      clearBufferingTimer();
      setBuffering(false);
      if (!audio.paused) {
        audio.pause();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  return (
    <audio
      ref={audioRef}
      preload="none"
      onCanPlay={() => {
        clearBufferingTimer();
        setBuffering(false);
      }}
      onPlaying={() => {
        clearBufferingTimer();
        setBuffering(false);
      }}
      onWaiting={() => {
        if (usePlayerStore.getState().isPlaying) {
          setBuffering(true);
        }
      }}
      onError={() => {
        clearBufferingTimer();
        if (usePlayerStore.getState().isPlaying) {
          handleStreamError();
        }
      }}
    />
  );
}