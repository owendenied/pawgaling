import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

/*
 * Chunky, toy-like buttons in Fredoka. Every pressable variant stands on
 * a solid bottom edge (the `edge` utility in globals.css, coloured by the
 * variant's --edge) and sinks the whole depth into it on tap, so its
 * bottom never moves. Hover lifts 1px on mouse pointers only; colours
 * never change on hover, so contrast can't drop. A disabled button lies
 * flat: a `line` face, a muted label and no edge, never a 50% wash.
 */
const buttonStyles = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center gap-2 border-2 font-heading font-semibold whitespace-nowrap outline-hidden select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        // The one main action on a screen.
        default:
          "edge border-transparent bg-ube text-white [--edge:var(--color-ube-edge)]",
        // Every other action: tonal, so the screen's one ube button stays
        // the loudest thing on it. Ube-ink on ube-tint is 7.8:1. It still
        // stands on a (shallow, tinted) edge and sinks on tap.
        secondary:
          "edge border-transparent bg-ube-tint text-ube-ink [--depth:3px] [--edge:var(--color-ube-tint-edge)]",
        // The white button with a line border (the landing page's second
        // action), for a second action over a picture or on white where a
        // tint would read as disabled.
        outline:
          "edge border-line bg-snow text-ube-ink [--edge:var(--color-line-edge)]",
        // Confirming something is done: "Mark as given", "Yes, all better".
        // Ink on calamansi (6.2:1); white would fail.
        success:
          "edge border-transparent bg-calamansi text-ink [--edge:var(--color-calamansi-edge)]",
        // Icon buttons and toolbars: the one flat button.
        ghost: "border-transparent text-ink hover:bg-cloud active:bg-line",
        // Deletes and other destructive actions: neutral ink, never red,
        // and always followed by a confirmation step.
        destructive:
          "edge border-ink bg-snow text-ink [--edge:var(--color-ink)]",
        // "Go to a vet now". White on gumamela only passes contrast as
        // large text, so compoundVariants below fixes the size at 24px.
        emergency:
          "edge border-transparent bg-gumamela text-white [--edge:var(--color-gumamela-edge)]",
        link: "border-transparent text-ube underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 rounded-2xl px-5 text-[17px]",
        xs: "h-8 rounded-xl px-3 text-sm depth-1 [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-10 rounded-xl px-4 text-[15px] [--depth:3px] [&_svg:not([class*='size-'])]:size-4",
        lg: "h-14 rounded-button-lg px-6 text-lg [--depth:5px]",
        icon: "size-12 rounded-2xl",
        "icon-xs":
          "size-8 rounded-xl depth-1 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm":
          "size-10 rounded-xl [--depth:3px] [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-14 rounded-button-lg [--depth:5px]",
      },
    },
    compoundVariants: [
      {
        // Disabled lies flat and reads as "not yet", not as broken.
        variant: ["default", "secondary", "outline", "success", "destructive"],
        class:
          "disabled:border-line disabled:bg-line disabled:text-muted disabled:[--edge:transparent] aria-disabled:border-line aria-disabled:bg-line aria-disabled:text-muted aria-disabled:[--edge:transparent]",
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
