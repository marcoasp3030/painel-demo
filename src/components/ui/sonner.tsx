import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      // Com uma janela aberta o resto da tela não recebe clique; os avisos precisam receber.
      className="toaster group pointer-events-auto"
      containerAriaLabel="Avisos"
      toastOptions={{
        closeButtonAriaLabel: "Fechar aviso",
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          // Fechar no canto direito e maior que o padrão: é onde se procura o X.
          closeButton:
            "!left-auto !right-0 !size-6 !translate-x-[35%] !-translate-y-[35%] !border-border !bg-background !text-foreground hover:!bg-muted",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
