/**
 * [E2E-17..20] Personagens e telas de bem-estar: humor por personagem,
 * respiração guiada (com relógio controlado), sono e rotina de autocuidado.
 */
import { ANA, expect, signIn, test, todayISO } from "./support/fixtures";
import { navigate } from "./support/nav";

test("[E2E-17] escolher um Bloomie registra o humor na nuvem e muda o personagem da Home", async ({
  page,
  cloud,
}) => {
  await signIn(page, cloud, ANA);
  await navigate(page, "Humor");
  await expect(page.getByRole("heading", { name: "Como você está?" })).toBeVisible();

  await page.getByRole("button", { name: /^Feliz/ }).click();
  await expect(page.getByRole("img", { name: "Você escolheu: Feliz" })).toBeVisible();
  await expect(page.getByText("Registrado: Feliz")).toBeVisible();
  expect(cloud.backend.tables.mood_logs[0]).toMatchObject({
    log_date: todayISO(),
    moods: ["happy"],
  });

  await page.getByRole("button", { name: /^Amorosa/ }).click();
  await expect(page.getByText("Registrado: Feliz, Amorosa")).toBeVisible();

  await navigate(page, "Ciclo");
  await expect(page.getByRole("img", { name: "Personagem do momento: Feliz" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Feliz", exact: true })).toBeVisible();

  await navigate(page, "Humor");
  await page.getByRole("button", { name: /^Feliz/ }).click();
  await page.getByRole("button", { name: /^Amorosa/ }).click();
  await expect(page.getByText("Humor de hoje removido")).toBeVisible();
  expect(cloud.backend.tables.mood_logs).toHaveLength(0);
});

test("[E2E-18] respiração guiada: etapas, personagem que enche e esvazia, sessão concluída", async ({
  page,
  cloud,
}) => {
  test.setTimeout(120_000); // primeiro teste da suíte: inclui a compilação inicial da rota
  await page.clock.install();
  await signIn(page, cloud, ANA);
  await navigate(page, "Respirar");
  await expect(page.getByTestId("breath-counter")).toHaveText("3:00");

  await page.getByRole("button", { name: "Começar", exact: true }).click();
  await page.clock.runFor(2_500);
  await expect(page.getByText("Inspire", { exact: true })).toBeVisible({ timeout: 20_000 });
  const scaleNow = async () =>
    Number(await page.getByTestId("breath-bloomie").getAttribute("data-scale"));
  const during = await scaleNow();
  await page.clock.runFor(2_200); // ~4,7 s: quase cheio
  await expect.poll(scaleNow).toBeGreaterThan(during);
  await page.clock.runFor(800); // 5,5 s: começa a expirar
  await expect(page.getByText("Expire", { exact: true })).toBeVisible({ timeout: 20_000 });

  await page.getByRole("button", { name: "Pausar" }).click();
  const paused = await page.getByTestId("breath-counter").textContent();
  await page.clock.runFor(5_000);
  await expect(page.getByTestId("breath-counter")).toHaveText(paused!);

  await page.getByRole("button", { name: "Continuar" }).click();
  // salto único no relógio: o próximo quadro calcula o tempo decorrido por performance.now()
  await page.clock.fastForward(180_000);
  await page.clock.runFor(200);
  await expect(page.getByText("Sessão concluída")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("1 sessão")).toBeVisible();
});

test("[E2E-19] sono: registrar a noite preserva os outros dados do dia", async ({
  page,
  cloud,
}) => {
  const ana = await signIn(page, cloud, ANA);
  cloud.backend.upsert(
    "daily_logs",
    ana.id,
    [
      {
        user_id: ana.id,
        log_date: todayISO(),
        flow_intensity: "light",
        symptoms: ["cramps"],
        notes: "dia ok",
      },
    ],
    ["user_id", "log_date"],
  );
  await navigate(page, "Sono");
  await expect(page.getByRole("heading", { name: "Como foi sua noite?" })).toBeVisible();
  await page.getByRole("radio", { name: "Qualidade: Boa" }).click();
  for (let i = 0; i < 3; i += 1) await page.getByRole("button", { name: "Mais meia hora" }).click();
  await expect(page.locator("output").filter({ hasText: "8h 30min" })).toBeVisible();
  await page.getByRole("button", { name: "Salvar noite" }).click();
  await expect(page.getByText("Noite registrada. Bons sonhos!")).toBeVisible();
  const row = cloud.backend.tables.daily_logs[0]!;
  expect(row).toMatchObject({ flow_intensity: "light", notes: "dia ok" });
  expect(row["symptoms"]).toEqual(["cramps", "m:sleep_quality:4", "m:sleep_hours:8.5"]);
  await expect(page.getByText("1 noite registrada")).toBeVisible();
});

test("[E2E-20] rotina de autocuidado: marcações persistem e itens automáticos seguem os registros", async ({
  page,
  cloud,
}) => {
  await signIn(page, cloud, ANA);
  const water = page.getByRole("checkbox", { name: /Beber água/ });
  await water.click();
  await expect(water).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("1 de 5 hoje")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset["hydrated"] === "true");
  await expect(page.getByRole("checkbox", { name: /Beber água/ })).toHaveAttribute(
    "aria-checked",
    "true",
  );

  // registrar humor marca "Registrar como estou" automaticamente
  await navigate(page, "Humor");
  await page.getByRole("button", { name: /^Tranquila/ }).click();
  await expect(page.getByText("Registrado: Tranquila")).toBeVisible();
  await navigate(page, "Ciclo");
  const log = page.getByRole("checkbox", { name: /Registrar como estou/ });
  await expect(log).toHaveAttribute("aria-checked", "true");
  await expect(log).toBeDisabled();
  await expect(page.getByText("2 de 5 hoje")).toBeVisible();
});
