import { AppShell } from "@/components/app-shell";

/**
 * The reading frame around /read (the app's Home) and every chapter. No Suspense boundary here (until Dec 2 the shell
 * streamed inside one): a chapter address that isn't in the library must answer with a real 404 status, and a status
 * can only be set before the first byte is sent, which a boundary at this level would send at once
 * (docs/seo-plan.md plan #2; node_modules/next/dist/docs/01-app/03-api-reference/04-functions/not-found.md).
 * Chapter pages are rendered per request (dynamic), where the shell's useSearchParams needs no boundary; /read is
 * rendered per request too for that reason (src/app/read/(app)/page.tsx).
 *
 * In the route group "(app)" (no part of the address) since Dec 3: the works' and books' own pages, /read/<work> and
 * /read/<work>/<book> (src/app/read/(landing)/), are plain server pages without the app around them. The two groups
 * never answer the same address (one, two and three segments after /read).
 */
export default function ReadLayout({ children }: LayoutProps<"/read">) {
  return <AppShell>{children}</AppShell>;
}
