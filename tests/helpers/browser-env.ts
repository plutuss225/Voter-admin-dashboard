interface CookieEntry {
  raw: string;
  value: string;
}

/**
 * Installs lightweight mock window/document/localStorage globals for Node tests.
 */
export function installMockBrowserEnv() {
  const cookieJar = new Map<string, CookieEntry>();
  const eventTarget = new EventTarget();
  const storageMap = new Map<string, string>();

  const mockDocument = {
    get cookie(): string {
      return Array.from(cookieJar.entries())
        .map(([name, entry]) => `${name}=${entry.value}`)
        .join("; ");
    },
    set cookie(assignment: string) {
      const parts = assignment.split(";").map((part) => part.trim());
      const [nameValue] = parts;
      if (!nameValue) return;
      const eqIdx = nameValue.indexOf("=");
      if (eqIdx === -1) return;
      const name = nameValue.slice(0, eqIdx);
      const value = nameValue.slice(eqIdx + 1);
      const isExpired = parts.some((p) => /^Max-Age=0$/i.test(p));
      if (isExpired) {
        cookieJar.delete(name);
      } else {
        cookieJar.set(name, { raw: assignment, value });
      }
    },
    addEventListener: eventTarget.addEventListener.bind(eventTarget),
    removeEventListener: eventTarget.removeEventListener.bind(eventTarget),
  };

  const mockWindow = {
    location: { protocol: "http:" },
    localStorage: {
      getItem: (key: string) => storageMap.get(key) ?? null,
      setItem: (key: string, val: string) => {
        storageMap.set(key, val);
      },
      removeItem: (key: string) => {
        storageMap.delete(key);
      },
    },
    addEventListener: eventTarget.addEventListener.bind(eventTarget),
    removeEventListener: eventTarget.removeEventListener.bind(eventTarget),
    dispatchEvent: eventTarget.dispatchEvent.bind(eventTarget),
  };

  Object.defineProperty(globalThis, "document", {
    value: mockDocument,
    configurable: true,
    writable: true,
  });

  Object.defineProperty(globalThis, "window", {
    value: mockWindow,
    configurable: true,
    writable: true,
  });

  return {
    cookieJar,
    storageMap,
    reset() {
      cookieJar.clear();
      storageMap.clear();
    },
  };
}
