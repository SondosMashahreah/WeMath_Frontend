import { useEffect, useState } from 'react';
import { cmsRequest } from './api.js';
export function useCmsData(path, revision = 0, delay = 250) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  useEffect(() => {
    const controller = new AbortController();
    const load = () => cmsRequest(path, { signal: controller.signal }).then(data => { if (!controller.signal.aborted) setState({ data, error: '', loading: false, path, revision }); })
      .catch(error => { if (!controller.signal.aborted) setState({ data: null, error: error.message, loading: false, path, revision }); });
    // Keep URL and input updates immediate. Delay only nonempty search requests.
    const query = delay && new URLSearchParams(path.split('?')[1]).get('q');
    const timer = query ? setTimeout(load, delay) : undefined;
    if (!query) load();
    return () => { clearTimeout(timer); controller.abort(); };
  }, [path, revision, delay]);
  return state.path === path && state.revision === revision ? state : { data: null, error: '', loading: true };
}
