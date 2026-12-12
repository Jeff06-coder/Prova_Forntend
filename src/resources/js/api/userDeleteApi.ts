import clientApi from "./_clientApi";

// Exclui a própria conta (DELETE /me): o usuário vem do cookie, nunca de um id na URL
export async function userDeleteApi(): Promise<void> {
  const { data } = await clientApi.delete("/me");

  return data;
}
