// The pipes of the templates as plain functions (Vue 3 has no filters: pipe.01 to pipe.04).
import DOMPurify from 'dompurify';
import type { Errors } from '../api/types';

// DatePipe 'longDate' in the en-US locale: "November 1, 2020" (pipe.01)
export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

// DatePipe 'yyyy' (pipe.02)
export const year = (ms: number) => String(new Date(ms).getFullYear());

// shared/pipes/default-image.pipe.ts (pipe.03)
export const defaultImage = (image: string | null | undefined) => image || '/assets/default-avatar.svg';

// shared/pipes/markdown.pipe.ts: marked, loaded on first use as the pipe does, then sanitised before v-html (pipe.04).
export async function markdown(content: string): Promise<string> {
  const { marked } = await import('marked');
  return DOMPurify.sanitize(await marked.parse(content));
}

// ListErrorsComponent's input setter: "<key> <value>" per key, in the order of the API's object (an array prints joined by commas).
export const errorLines = (e: Errors | null | undefined) =>
  e ? Object.keys(e.errors || {}).map((key) => `${key} ${e.errors[key]}`) : [];
