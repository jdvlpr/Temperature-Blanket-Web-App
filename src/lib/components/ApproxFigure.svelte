<!-- @component
  About how much yarn: "≈ 180 g", with a small ≈ (like the arrow beside a day
  count) in place of the word, which screen readers still hear ("about 180 g").
-->
<script lang="ts">
  import { EqualApproximatelyIcon } from '@lucide/svelte';

  interface Props {
    /** e.g. "180 g" (formatNeededFigure) */
    figure: string;
    /** The ≈ icon's size: small beside small text; em-based beside a big figure */
    iconClass?: string;
  }

  let { figure, iconClass = 'size-3' }: Props = $props();
</script>

<span class="whitespace-nowrap"
  ><span class="sr-only">about </span><EqualApproximatelyIcon
    class="inline {iconClass} align-middle"
    aria-hidden="true"
  />&nbsp;{figure}</span
>
