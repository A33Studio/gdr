// Bun restarts the preview when imported sources or content change.
import "./build";
import { preview } from "./preview";

const server = await preview(Number(process.env.PORT ?? 3000));
console.log("GDR development preview at " + server.url);
