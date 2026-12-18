import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../store/usePlayerStore';
import { webAudioFx } from '../lib/webAudioFx';

export function AudioEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const currentStation = usePlayerStore((s) => s.currentStation);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const streetAmbienceVolume = usePlayerStore((s) => s.streetAmbienceVolume);
  const sleepMinutes = usePlayerStore((s) => s.sleepMinutes);
  const sleepRemainingSec = usePlayerStore((s) => s.sleepRemainingSec);

  const setBuffering = usePlayerStore((s) => s.setBuffering);
  const setPlayingState = usePlayerStore((s) => s.setPlayingState);
  const handleStreamError = usePlayerStore((s) => s.handleStreamError);
  const resetConsecutiveErrors = usePlayerStore((s) => s.resetConsecutiveErrors);
  const tickSleepTimer = usePlayerStore((s) => s.tickSleepTimer);

  const clearBufferingTimer = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    if (!sleepMinutes || !isPlaying) return;
    const id = window.setInterval(() => {
      tickSleepTimer();
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepMinutes, isPlaying, tickSleepTimer]);

  const sleepFadeFactor =
    sleepMinutes && sleepRemainingSec > 0 && sleepRemainingSec <= 15
      ? sleepRemainingSec / 15
      : 1;

  useEffect(() => {
    const audio = audioRef.current;
    const baseVolume = isMuted ? 0 : volume;
    const effective = Math.max(0, Math.min(1, baseVolume * sleepFadeFactor));
    if (audio) {
      audio.volume = effective;
    }
    webAudioFx.setMasterScale(isMuted ? 0 : sleepFadeFactor);
  }, [volume, isMuted, sleepFadeFactor]);

  useEffect(() => {
    webAudioFx.setStreetAmbience(isMuted ? 0 : streetAmbienceVolume);
  }, [streetAmbienceVolume, isMuted]);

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
          handleStreamError('Station stream timed out — tuning to the next broadcast.');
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
        resetConsecutiveErrors();
      }}
      onPlaying={() => {
        clearBufferingTimer();
        setBuffering(false);
        resetConsecutiveErrors();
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