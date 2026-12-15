/** As mesmas regras do UserService: validar antes de enviar poupa uma ida à API */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const UF_PATTERN = /^[A-Za-z]{2}$/
export const MIN_PASSWORD_LENGTH = 6

export const isValidEmail = (email: string): boolean => EMAIL_PATTERN.test(email.trim())

/** UF é opcional: vazio vale, preenchido precisa ter 2 letras */
export const isValidUf = (state: string): boolean => state.trim() === "" || UF_PATTERN.test(state.trim())
