import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import nextEnv from "@next/env";

export async function loadEnvironment(envFile) {
  if (envFile) {
    Object.assign(process.env, parseEnv(await readFile(envFile, "utf8")));
  } else {
    nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
  }
}

export function envFileArgument() {
  const index = process.argv.indexOf("--env-file");
  if (index < 0) return undefined;
  if (!process.argv[index + 1]) throw new Error("Supply a path after --env-file.");
  return process.argv[index + 1];
}
