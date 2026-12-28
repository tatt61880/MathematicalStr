(function () {
  'use strict';

  const { styles, convert, toPlainText } = window.MathematicalStr;
  const input = document.getElementById('input-text');
  const fullwidth = document.getElementById('convert-fullwidth');
  const plainButton = document.getElementById('plain-button');
  const clearButton = document.getElementById('clear-button');
  const exampleButton = document.getElementById('example-button');
  const status = document.getElementById('status');
  const results = document.getElementById('result');
  const cards = [];
  let copyRequest = 0;
  let clearCopyFeedback = null;

  for (const style of styles) {
    const card = document.createElement('section');
    card.className = 'result-card';
    const heading = document.createElement('h3');
    heading.id = `heading-${style.id}`;
    heading.textContent = style.label;
    card.setAttribute('aria-labelledby', heading.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-button';
    button.textContent = 'コピー';
    button.setAttribute('aria-label', `${style.label}をコピー`);
    const output = document.createElement('p');
    output.id = `result-${style.id}`;
    output.className = 'result-text';
    output.dir = 'auto';
    output.tabIndex = 0;
    output.setAttribute('aria-labelledby', heading.id);
    button.setAttribute('aria-controls', output.id);
    const header = document.createElement('div');
    header.className = 'result-header';
    header.append(heading, button);
    const notice = document.createElement('p');
    notice.setAttribute('role', 'status');
    card.append(header, output, notice);
    results.append(card);
    const item = { style, card, heading, output, button, notice, text: '' };
    button.addEventListener('click', () => copyResult(item));
    cards.push(item);
  }

  function resetCopy() {
    copyRequest += 1;
    status.textContent = '';
    clearCopyFeedback?.();
    clearCopyFeedback = null;
  }

  function updateResults(resetScroll = false) {
    resetCopy();
    const text = input.value;
    // WebKitでは非表示にした後に戻すと、再表示時に元の位置が残る。
    if (resetScroll) {
      for (const item of cards) item.output.scrollTo(0, 0);
    }
    for (const item of cards) {
      item.text = convert(text, item.style.id, fullwidth.checked);
      item.output.textContent = item.text;
      item.button.disabled = text.length === 0;
    }
    plainButton.disabled = toPlainText(text) === text;
    clearButton.disabled = text.length === 0;
    results.hidden = text.length === 0;
    document.getElementById('empty-message').hidden = !results.hidden;

    // どの書体でも変わらないときは、コピーできる欄を1つ残す。
    const unchanged = text.length > 0 && cards.every((item) => item.text === text);
    const first = cards[0];
    for (const item of cards) item.card.hidden = unchanged && item !== first;
    first.heading.textContent = unchanged ? '入力と同じ文字列' : first.style.label;
    first.button.setAttribute('aria-label', `${first.heading.textContent}をコピー`);
    const message = document.getElementById('unchanged-message');
    message.hidden = !unchanged;
    if (!unchanged) return;
    if (!fullwidth.checked && convert(text, 'bold', true) !== text) {
      message.textContent = '全角の英数字を変換するには「全角英数字も変換」をオンにしてください。';
    } else if (!plainButton.disabled) {
      message.textContent = '別の書体に変換するには「標準の英数字に戻す」を押してください。';
    } else {
      message.textContent = '半角の英数字を入力すると、書体ごとの変換結果が表示されます。';
    }
  }

  function legacyCopy(text) {
    const active = document.activeElement;
    const selection = window.getSelection();
    const ranges = [];
    for (let i = 0; i < selection.rangeCount; i += 1) {
      ranges.push(selection.getRangeAt(i).cloneRange());
    }
    const field = document.createElement('textarea');
    field.className = 'clipboard-field';
    field.value = text;
    field.readOnly = true;
    field.setAttribute('aria-label', 'コピーする文字列');
    document.body.append(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      field.setSelectionRange(0, field.value.length);
      if (!document.execCommand('copy')) throw new Error('Copy unavailable');
    } finally {
      field.remove();
      active?.focus({ preventScroll: true });
      selection.removeAllRanges();
      for (const range of ranges) selection.addRange(range);
    }
  }

  async function copyResult(item) {
    resetCopy();
    const request = copyRequest;
    const text = item.text;
    try {
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
        await navigator.clipboard.writeText(text);
      } catch {
        if (request !== copyRequest) return;
        legacyCopy(text);
      }
      if (request !== copyRequest) return;
      const label = item.heading.textContent;
      item.button.textContent = '完了';
      item.button.setAttribute('aria-label', `${label}のコピー完了`);
      item.notice.className = 'visually-hidden';
      item.notice.textContent = `${label}をコピーしました。`;
      const timer = setTimeout(resetCopy, 3000);
      clearCopyFeedback = () => {
        clearTimeout(timer);
        item.button.textContent = 'コピー';
        item.button.setAttribute('aria-label', `${label}をコピー`);
        item.notice.textContent = '';
      };
    } catch {
      if (request !== copyRequest) return;
      // 段落の範囲選択では末尾の改行が欠けるため、手動コピー時だけ入力欄に置き換える。
      const field = document.createElement('textarea');
      field.id = item.output.id;
      field.className = 'result-text';
      field.dir = 'auto';
      field.readOnly = true;
      field.setAttribute('aria-labelledby', item.heading.id);
      field.style.height = `${item.output.offsetHeight}px`;
      field.defaultValue = text;
      item.output.replaceWith(field);
      item.notice.className = 'copy-error';
      item.notice.textContent = 'コピーできませんでした。選択された変換結果を手動でコピーしてください。';
      clearCopyFeedback = () => {
        field.replaceWith(item.output);
        item.notice.textContent = '';
      };
      field.focus({ preventScroll: true });
      field.select();
      field.setSelectionRange(0, text.length);
    }
  }

  const undoButton = document.getElementById('undo-button');
  let previousInput = null;

  function replaceInput(text, message = '') {
    if (text !== input.value) {
      previousInput = input.value;
      undoButton.hidden = false;
      input.value = text;
      updateResults(true);
      status.textContent = message;
    }
    input.focus({ preventScroll: true });
  }

  function finishEdit(resetScroll) {
    previousInput = null;
    undoButton.hidden = true;
    updateResults(resetScroll);
  }

  function undoReplacement() {
    if (previousInput === null) return;
    input.value = previousInput;
    finishEdit(true);
    input.focus({ preventScroll: true });
  }

  // ボタンで置き換えた直後の1回だけ、入力欄の取り消し操作でも元の文字列を復元する。
  undoButton.addEventListener('click', undoReplacement);
  input.addEventListener('keydown', (event) => {
    if (previousInput === null || event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return;
    event.preventDefault();
    undoReplacement();
  });
  let replacesAll = false;
  input.addEventListener('beforeinput', (event) => {
    if (previousInput !== null && event.inputType === 'historyUndo' && event.cancelable && !event.defaultPrevented) {
      event.preventDefault();
      undoReplacement();
      return;
    }
    replacesAll = input.selectionStart === 0 && input.selectionEnd === input.value.length;
  });
  input.addEventListener('input', (event) => {
    if (previousInput !== null && event.inputType === 'historyUndo') undoReplacement();
    else finishEdit(replacesAll || event.inputType === 'historyUndo' || event.inputType === 'historyRedo');
    replacesAll = false;
  });
  fullwidth.addEventListener('change', () => updateResults());
  plainButton.addEventListener('click', () => replaceInput(toPlainText(input.value), '標準の英数字に戻しました。'));
  clearButton.addEventListener('click', () => replaceInput('', '入力をクリアしました。'));
  exampleButton.addEventListener('click', () => replaceInput('Hello 123\nABC xyz'));
  // Browsers may restore form values when returning to the page.
  window.addEventListener('pageshow', () => updateResults());
  updateResults();
})();
