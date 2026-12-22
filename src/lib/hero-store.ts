import "server-only";
import { readContent } from "./content-store";
export async function readHero() {
  return (await readContent()).hero;
}
