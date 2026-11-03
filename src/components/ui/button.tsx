import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

/*
 * Chunky, toy-like buttons in Fredoka. The filled ones stand on a solid
 * bottom edge (a hard shadow in each variant's --edge color) and press
 * down 2px into it on tap; the edge shrinks by the same 2px, so the
 * bottom stays put. The press eases in 80ms and only moves transform.
 * Outlined and plain buttons have no edge, so they shrink a touch
 * instead. Hovers darken, never lighten, so text contrast only goes up.
 */
const buttonStyles = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 border-2 font-heading font-semibold whitespace-nowrap outline-hidden transition-transform duration-80 ease-out-strong select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive reduce-motion:transition-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground [--edge:var(--color-ube-press)] hover:brightness-95",
        secondary:
          "border-line bg-card text-ink hover:bg-ube-tint active:scale-[0.98]",
        outline:
          "border-line bg-transparent text-ink hover:bg-ube-tint active:scale-[0.98]",
        ghost:
          "border-transparent text-ink hover:bg-ube-tint active:scale-[0.98]",
        // Deletes and other destructive actions: neutral ink, never red,
        // and always followed by a confirmation step.
        destructive:
          "border-ink bg-card text-ink [--edge:var(--color-ink)] hover:bg-paper",
        // "Go to a vet now". White on gumamela only passes contrast as
        // large text, so compoundVariants below fixes the size at 24px.
        emergency:
          "border-transparent bg-gumamela text-white [--edge:var(--color-gumamela-edge)] hover:brightness-95",
        link: "border-transparent text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 rounded-2xl px-5 text-[17px]",
        xs: "h-8 rounded-xl px-3 text-sm [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-10 rounded-xl px-4 text-[15px] [&_svg:not([class*='size-'])]:size-4",
        lg: "h-14 rounded-button-lg px-6 text-lg",
        icon: "size-12 rounded-2xl",
        "icon-xs": "size-8 rounded-xl [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-10 rounded-xl [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-14 rounded-button-lg",
      },
    },
    compoundVariants: [
      {
        // A disabled button can't be pressed, so it loses its edge.
        variant: ["default", "destructive", "emergency"],
        class:
          "shadow-[0_4px_0_var(--edge)] active:translate-y-0.5 active:shadow-[0_2px_0_var(--edge)] disabled:shadow-none",
      },
      { variant: "emergency", class: "min-h-14 text-2xl" },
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
