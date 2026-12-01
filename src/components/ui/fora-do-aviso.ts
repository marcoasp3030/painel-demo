/**
 * Janela aberta (painel lateral ou diálogo) trava os cliques fora dela. Os avisos ficam fora, então
 * clicar em "Desfazer" ou no X de um aviso não pode contar como clique fora e fechar a janela.
 */
export function ignorarCliqueNoAviso<
  E extends { target: EventTarget | null; preventDefault(): void },
>(e: E, depois?: (e: E) => void) {
  if ((e.target as Element | null)?.closest?.("[data-sonner-toaster]")) e.preventDefault();
  depois?.(e);
}
