import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();

function resolveFilePath(candidate) {
  const extensions = ["", ".ts", ".tsx", ".mjs", ".js"];
  for (const ext of extensions) {
    const withExt = `${candidate}${ext}`;
    if (existsSync(withExt) && statSync(withExt).isFile()) {
      return pathToFileURL(withExt).href;
    }
  }
  for (const indexName of ["index.ts", "index.tsx", "index.js"]) {
    const indexPath = path.join(candidate, indexName);
    if (existsSync(indexPath) && statSync(indexPath).isFile()) {
      return pathToFileURL(indexPath).href;
    }
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.resolve(rootDir, specifier.slice(2));
      const resolved = resolveFilePath(target);
      if (resolved) {
        return { shortCircuit: true, url: resolved };
      }
    }

    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      context.parentURL?.startsWith("file:")
    ) {
      const parentDir = path.dirname(new URL(context.parentURL).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
      const target = path.resolve(parentDir, specifier);
      const resolved = resolveFilePath(target);
      if (resolved) {
        return { shortCircuit: true, url: resolved };
      }
    }

    return nextResolve(specifier, context);
  },
});
