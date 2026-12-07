export function linkErrorDescription(input: HTMLInputElement, showError: boolean): void {
  const errorId = input.dataset['error'];
  if (!errorId) return;

  const ids = (input.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (showError) {
    ids.push(errorId);
  }

  if (ids.length > 0) {
    input.setAttribute('aria-describedby', ids.join(' '));
  } else {
    input.removeAttribute('aria-describedby');
  }
}

export function syncControlValidity(input: HTMLInputElement): boolean {
  const isValid = input.validity.valid;
  input.classList.toggle('user-invalid-fallback', !isValid);
  input.classList.toggle('user-valid-fallback', isValid);
  input.setAttribute('aria-invalid', isValid ? 'false' : 'true');
  linkErrorDescription(input, !isValid);
  return isValid;
}

export function clearControlValidity(input: HTMLInputElement): void {
  input.classList.remove('user-invalid-fallback', 'user-valid-fallback');
  input.setAttribute('aria-invalid', 'false');
  linkErrorDescription(input, false);
}
