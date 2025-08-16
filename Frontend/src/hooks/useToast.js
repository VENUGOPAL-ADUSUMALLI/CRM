import { useCallback } from 'react';

export const useToast = () => {
  const toast = useCallback(({ title, description, type = 'default', duration = 5000 }) => {
    // Dispatch a custom event that the Toaster component will listen to
    window.dispatchEvent(new CustomEvent('show-toast', {
      detail: { title, description, type, duration }
    }));
  }, []);

  return { toast };
};
