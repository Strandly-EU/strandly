import { useState, useEffect } from 'react';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const LIBRARIES = 'places';

let script: HTMLScriptElement | null = null;
let loading = false;
let subscribers: ((status: { loaded: boolean; error: boolean }) => void)[] = [];

const useGoogleMaps = () => {
  const [status, setStatus] = useState({
    loaded: script !== null && !loading,
    error: false,
  });

  useEffect(() => {
    const onScriptLoad = () => {
      loading = false;
      subscribers.forEach(s => s({ loaded: true, error: false }));
      subscribers = [];
    };

    const onScriptError = () => {
      loading = false;
      if (script) script.remove();
      script = null;
      subscribers.forEach(s => s({ loaded: false, error: true }));
      subscribers = [];
    };

    if (!script && !loading) {
      loading = true;
      script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=${LIBRARIES}`;
      script.async = true;
      script.defer = true;
      script.addEventListener('load', onScriptLoad);
      script.addEventListener('error', onScriptError);
      document.body.appendChild(script);
    } else if (script && !loading) {
      setStatus({ loaded: true, error: false });
    }

    const subscriber = (newStatus: { loaded: boolean; error: boolean }) => {
      setStatus(newStatus);
    };
    subscribers.push(subscriber);

    return () => {
      subscribers = subscribers.filter(s => s !== subscriber);
    };
  }, []);

  return status;
};

export default useGoogleMaps;
