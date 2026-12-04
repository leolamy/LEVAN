// Shared by /contact and /products/c-bar. Progressive enhancement: without this script the form
// posts normally and the function answers with a page.
const form = document.querySelector<HTMLFormElement>("#quote")!;
const button = form.querySelector<HTMLButtonElement>("[type=submit]")!;
const label = button.textContent;
const sent = document.querySelector<HTMLElement>("#sent")!;
const failed = document.querySelector<HTMLElement>("#failed")!;
const failedText = document.querySelector<HTMLElement>("#failed-text")!;
const sending = document.querySelector<HTMLElement>("#sending")!;

function busy(on: boolean) {
  button.disabled = on;
  button.textContent = on ? "Sending…" : label;
  form.setAttribute("aria-busy", String(on));
  sending.textContent = on ? "Sending your request." : "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  failed.hidden = true;
  const body = new URLSearchParams();
  for (const [key, value] of new FormData(form)) body.append(key, String(value));
  busy(true);
  let error = "Your request could not be sent. Check your connection.";
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { accept: "application/json" },
      body,
      signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json();
    if (response.ok && result.ok) {
      form.reset();
      form.hidden = true;
      sent.hidden = false;
      sent.focus();
      error = "";
    } else if (result.error) {
      error = result.error;
    }
  } catch {
    // network error, timeout or a non-JSON answer: keep the default message
  }
  busy(false);
  if (error) {
    failedText.textContent = error;
    failed.hidden = false;
    failed.focus();
  }
});

document.querySelector("#again")!.addEventListener("click", () => {
  sent.hidden = true;
  form.hidden = false;
  form.querySelector("input")!.focus();
});
