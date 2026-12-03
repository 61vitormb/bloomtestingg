import { renderToStaticMarkup } from "react-dom/server";
import { Bloomie } from "@/components/bloom/Bloomie";

/** SVG estático do Bloomie "hello" (mascote) para favicon e ícones do app. */
export function faviconSvg(): string {
  const markup = renderToStaticMarkup(<Bloomie character="hello" size={100} blink={false} />);
  return markup
    .replace(/ class="[^"]*"/g, "")
    .replace(/ style="[^"]*"/g, "")
    .replace(/ data-bloomie="[^"]*"/g, "")
    .replace(/ aria-hidden="true"/g, "")
    .replace(/ (width|height)="100"/g, "");
}
