export function passwordRules(value: string) {
  return [
    { label: '12 caracteres como mínimo', met: Array.from(value).length >= 12 },
    { label: 'Una mayúscula', met: /\p{Lu}/u.test(value) },
    { label: 'Una minúscula', met: /\p{Ll}/u.test(value) },
    { label: 'Un número', met: /[0-9]/.test(value) },
    { label: 'Un símbolo, como !, @ o #', met: /[\p{P}\p{S}]/u.test(value) },
  ];
}

export function validPassword(value: string) {
  return passwordRules(value).every((rule) => rule.met);
}
