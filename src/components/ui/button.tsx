import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

/*
 * Chunky buttons: a darker bottom edge (a hard shadow in each variant's
 * --edge color) that the face presses down into on tap. The press is
 * instant, not animated, so only transform changes and reduced motion
 * needs no special case. Hovers darken, never lighten, so text contrast
 * only goes up.
 */
const buttonStyles = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-2 border-transparent font-extrabold whitespace-nowrap shadow-[0_4px_0_var(--edge)] outline-hidden select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:translate-y-1 active:shadow-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground [--edge:var(--color-ube-press)] hover:brightness-95",
        secondary:
          "border-border bg-card text-ink [--edge:var(--color-border)] hover:bg-paper",
        outline:
          "border-border bg-transparent text-ink [--edge:var(--color-border)] hover:bg-ube-tint",
        ghost:
          "text-ink shadow-none hover:bg-ube-tint active:translate-y-0 active:shadow-none",
        // Deletes and other destructive actions: neutral ink, never red,
        // and always followed by a confirmation step.
        destructive:
          "border-ink bg-card text-ink [--edge:var(--color-ink)] hover:bg-paper",
        // "Go to a vet now". White on gumamela only passes contrast as large
        // bold text, so the size is fixed in compoundVariants below.
        emergency:
          "bg-gumamela text-white [--edge:var(--color-gumamela-edge)] hover:brightness-95",
        link: "text-primary underline-offset-4 shadow-none hover:underline active:translate-y-0",
      },
      size: {
        default: "h-12 px-5 text-base",
        xs: "h-8 rounded-xl px-3 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-10 rounded-xl px-4 text-sm [&_svg:not([class*='size-'])]:size-4",
        lg: "h-14 px-6 text-lg",
        icon: "size-12",
        "icon-xs": "size-8 rounded-xl [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-10 rounded-xl [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-14",
      },
    },
    compoundVariants: [
      { variant: "emergency", class: "min-h-14 text-xl" },
      { variant: "link", class: "h-auto px-0" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonStyleProps = Parameters<typeof buttonStyles>[0];

/**
 * The button classes, merged so a variant's classes win over the base
 * and size ones (the emergency size, a secondary border). Use it to make
 * a `<Link>` look like a button.
 *
 * @param props - The variant, size and any extra classes.
 * @returns The class string.
 */
function buttonVariants(props?: ButtonStyleProps): string {
  return cn(buttonStyles(props));
}

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonStyles>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  );
}

export { Button, buttonVariants };
