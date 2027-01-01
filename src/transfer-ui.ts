import { encode, decode, summary, type Progress } from "./transfer";
export function setupTransfer(
  current: () => Progress,
  apply: (data: Progress) => void,
  busy: () => boolean,
) {
  const dialog = document.querySelector("dialog")!;
  const get = (id: string) => document.getElementById(id)!;
  const panel = get("transfer");
  const input = get("incoming") as HTMLTextAreaElement;
  const output = get("outgoing") as HTMLTextAreaElement;
  const status = get("transferStatus");
  const confirm = get("apply");
  let pending: Progress | undefined;
  function clear() {
    pending = undefined;
    confirm.hidden = true;
    status.textContent = "";
  }
  input.oninput = clear;
  get("openTransfer").onclick = () => {
    if (busy()) return;
    clear();
    input.value = "";
    output.value = "";
    try {
      output.value = encode(current());
    } catch {
      status.textContent = "現在の記録からコードを作成できません。";
    }
    panel.hidden = false;
    dialog.querySelector("h2")!.textContent = "記録の引き継ぎ";
    dialog.querySelector("p")!.hidden = true;
    get("next").hidden = true;
    get("close").textContent = "キャンセル";
    dialog.showModal();
  };
  dialog.addEventListener("close", () => {
    if (panel.hidden) return;
    panel.hidden = true;
    dialog.querySelector("p")!.hidden = false;
    get("close").textContent = "閉じる";
    clear();
  });
  get("copy").onclick = async () => {
    if (!output.value) return;
    output.focus();
    output.select();
    try {
      await navigator.clipboard.writeText(output.value);
      if (!pending)
        status.textContent = "コピーしました。移行先で貼り付けてください。";
    } catch {
      if (!pending)
        status.textContent = "選択したコードを手動でコピーしてください。";
    }
  };
  get("previewCode").onclick = () => {
    clear();
    try {
      pending = decode(input.value);
      status.textContent =
        "現在\n" +
        summary(current()) +
        "\n\n取り込み後\n" +
        summary(pending) +
        "\n\nこの端末の記録をすべて置き換えます。元に戻すには現在のコードが必要です。";
      confirm.hidden = false;
    } catch {
      status.textContent =
        "コードを確認できません。対応する PT1 コードの全文を貼り付けてください。";
    }
  };
  confirm.onclick = () => {
    if (!pending) return;
    try {
      apply(pending);
    } catch {
      clear();
      status.textContent = "保存できませんでした。元の記録は変更していません。";
      return;
    }
    location.reload();
  };
}
