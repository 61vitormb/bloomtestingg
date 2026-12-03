import type { Locator, Page } from "@playwright/test";

const PRIMARY = ["Ciclo", "Calendário", "Análise"];

/**
 * Navega pelo menu real: barra lateral no desktop/tablet (≥ 768px) e, no celular,
 * barra inferior (Ciclo, Calendário, Análise) + menu "Mais" para as demais áreas.
 * Espera a URL de destino: o servidor de desenvolvimento compila cada rota na
 * primeira visita e, com vários workers em paralelo, isso pode passar de 10 s.
 */
export async function navigate(page: Page, label: string) {
  const nav = page.getByRole("navigation", { name: "Navegação principal" });
  const wide = (page.viewportSize()?.width ?? 1280) >= 768;
  let link: Locator;
  if (wide || PRIMARY.includes(label)) {
    link = nav.getByRole("link", { name: label, exact: true });
  } else {
    await nav.getByRole("button", { name: "Mais", exact: true }).click();
    link = page.getByRole("dialog").getByRole("link", { name: label, exact: true });
  }
  const href = await link.getAttribute("href");
  await link.click();
  if (href) {
    await page.waitForURL((url) => url.pathname === href, { timeout: 30_000 });
  }
}
