export const flows = [
  async (page, click, see) => {
    await see("retained");
    await page.getByRole("switch").click();
    await click("Publish changes");
    await see("Restore smart-search");
    await click("Restore smart-search · 35%");
    await see("Restore smart-search · Off");
  },
];
