'use client';

import { useEffect } from 'react';

export default function SiteRuntime() {
  useEffect(() => {
    // These document-scoped controllers are shared by the landing page and its dialogs.
    import('../lib/runtime.js');
  }, []);

  return null;
}
