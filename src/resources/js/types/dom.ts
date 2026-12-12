/**
 * Elementos <li> guardam userId direto como propriedade
 * customizada (em vez de data-attribute). Esse tipo só existe
 * para o TypeScript aceitar esse padrão sem usar "any".
 */
export interface UserListItemElement extends HTMLLIElement {
  userId: number;
}
