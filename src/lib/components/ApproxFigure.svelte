<!-- @component
  About how much yarn: "≈ 180 g", with a small ≈ (like the arrow beside a day
  count) in place of the word, which screen readers still hear ("about 180 g").
-->
<script lang="ts">
  import { EqualApproximatelyIcon } from '@lucide/svelte';

  interface Props {
    /** e.g. "180 g" (formatNeededFigure) */
    figure: string;
  }

  let { figure }: Props = $props();
</script>

<span class="whitespace-nowrap"
  ><span class="sr-only">about </span><EqualApproximatelyIcon
    class="inline size-3 align-middle"
    aria-hidden="true"
  />&nbsp;{figure}</span
>
