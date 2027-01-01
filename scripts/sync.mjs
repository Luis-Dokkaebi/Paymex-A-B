// Copia shared/ a cada app para que cada proyecto de Vercel sea autocontenido.
// `--check` no escribe: falla si alguna copia difiere de la fuente.
import { cpSync, readFileSync, readdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "shared");
const apps = ["paymex-a", "paymex-b", "paymex-c"];
const walk = (d) =>
  existsSync(d)
    ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))
    : [];

let bad = 0;
for (const app of apps) {
  const dst = join(root, "apps", app, "src", "shared");
  if (process.argv.includes("--check")) {
    const a = walk(src).map((f) => relative(src, f)).sort();
    const b = walk(dst).map((f) => relative(dst, f)).sort();
    const diff = a.filter((f) => !b.includes(f) || !readFileSync(join(src, f)).equals(readFileSync(join(dst, f))));
    const extra = b.filter((f) => !a.includes(f));
    if (diff.length || extra.length) {
      bad++;
      console.error(`${app}: copia desactualizada →`, [...diff, ...extra].join(", "), "· corre npm run sync");
    }
  } else {
    rmSync(dst, { recursive: true, force: true });
    cpSync(src, dst, { recursive: true });
    console.log("sincronizado", app);
  }
}
process.exit(bad ? 1 : 0);
